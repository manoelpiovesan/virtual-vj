// Virtual VJ launcher: one program with the app inside.
// It serves the app on this computer, relays the phone remote over Wi-Fi, and opens Edge or Chrome in app mode.
// Closing the app window stops it.
package main

import (
	"crypto/rand"
	"crypto/subtle"
	"embed"
	"encoding/base64"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"
)

// index.html, css/ and js/ are copied here before the build (see .github/workflows/build-windows.yml)
//
//go:embed all:assets
var assets embed.FS

var version = "dev"

/* ---------- relay: two roles, "app" (the control panel) and "phone". A message sent to a role reaches all its streams ---------- */

type hub struct {
	mu   sync.Mutex
	subs map[string]map[chan string]struct{}
}

func newHub() *hub {
	return &hub{subs: map[string]map[chan string]struct{}{"app": {}, "phone": {}}}
}

func (h *hub) add(role string) chan string {
	ch := make(chan string, 200)
	h.mu.Lock()
	h.subs[role][ch] = struct{}{}
	h.mu.Unlock()
	h.peers()
	return ch
}

func (h *hub) remove(role string, ch chan string) {
	h.mu.Lock()
	delete(h.subs[role], ch)
	h.mu.Unlock()
	h.peers()
}

func (h *hub) send(role, msg string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	for ch := range h.subs[role] {
		select {
		case ch <- msg:
		default: // a stuck client must not block the others
		}
	}
}

func (h *hub) count(role string) int {
	h.mu.Lock()
	defer h.mu.Unlock()
	return len(h.subs[role])
}

// tells the app how many phones are connected (it then sends the full state again)
func (h *hub) peers() {
	h.send("app", fmt.Sprintf(`{"t":"peers","n":%d}`, h.count("phone")))
}

/* ---------- http ---------- */

type server struct {
	hub   *hub
	token string
	port  int
}

func (s *server) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/", s.static)
	mux.HandleFunc("/remote/info", s.info)
	mux.HandleFunc("/remote/stream", s.stream)
	mux.HandleFunc("/remote/send", s.send)
	return mux
}

// the only files of the app: nothing else is served
var appFiles = map[string]struct{ file, ctype string }{
	"/":              {"index.html", "text/html; charset=utf-8"},
	"/index.html":    {"index.html", "text/html; charset=utf-8"},
	"/css/app.css":   {"css/app.css", "text/css; charset=utf-8"},
	"/js/effects.js": {"js/effects.js", "text/javascript; charset=utf-8"},
	// recorte de pessoa (MediaPipe)
	"/mediapipe/vision_bundle.mjs":                 {"mediapipe/vision_bundle.mjs", "text/javascript; charset=utf-8"},
	"/mediapipe/vision_wasm_internal.js":           {"mediapipe/vision_wasm_internal.js", "text/javascript; charset=utf-8"},
	"/mediapipe/vision_wasm_internal.wasm":         {"mediapipe/vision_wasm_internal.wasm", "application/wasm"},
	"/mediapipe/selfie_segmenter_landscape.tflite": {"mediapipe/selfie_segmenter_landscape.tflite", "application/octet-stream"},
	"/js/isf.js":   {"js/isf.js", "text/javascript; charset=utf-8"},
	"/js/areas.js": {"js/areas.js", "text/javascript; charset=utf-8"},
}

func (s *server) static(w http.ResponseWriter, r *http.Request) {
	f, ok := appFiles[r.URL.Path]
	if !ok {
		http.NotFound(w, r)
		return
	}
	b, err := assets.ReadFile("assets/" + f.file)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", f.ctype)
	w.Header().Set("Cache-Control", "no-store")
	w.Write(b)
}

// only this computer may read the token (the phone gets it from the QR code)
func ownConn(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return false
	}
	if ip := net.ParseIP(host); ip != nil && ip.IsLoopback() {
		return true
	}
	if la, ok := r.Context().Value(http.LocalAddrContextKey).(net.Addr); ok {
		lh, _, err := net.SplitHostPort(la.String())
		return err == nil && lh == host
	}
	return false
}

func (s *server) authorized(r *http.Request) bool {
	return subtle.ConstantTimeCompare([]byte(r.URL.Query().Get("token")), []byte(s.token)) == 1
}

func (s *server) info(w http.ResponseWriter, r *http.Request) {
	if !ownConn(r) {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	// the address is read on every call: it changes if you join another Wi-Fi (or your phone hotspot) after starting
	json.NewEncoder(w).Encode(map[string]string{
		"token": s.token,
		"url":   fmt.Sprintf("http://%s:%d/#remote=%s", lanIP(), s.port, s.token),
	})
}

// Server-Sent Events: one open response that keeps receiving messages
func (s *server) stream(w http.ResponseWriter, r *http.Request) {
	role := r.URL.Query().Get("role")
	if (role != "app" && role != "phone") || !s.authorized(r) {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	fl, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "streaming not supported", http.StatusInternalServerError)
		return
	}
	h := w.Header()
	h.Set("Content-Type", "text/event-stream")
	h.Set("Cache-Control", "no-store")
	h.Set("Connection", "keep-alive")
	w.WriteHeader(http.StatusOK)
	fmt.Fprint(w, "retry: 1500\n\n")
	fl.Flush()
	ch := s.hub.add(role)
	defer s.hub.remove(role, ch)
	tick := time.NewTicker(10 * time.Second)
	defer tick.Stop()
	for {
		select {
		case m := <-ch:
			fmt.Fprintf(w, "data: %s\n\n", strings.ReplaceAll(m, "\n", " "))
		case <-tick.C:
			fmt.Fprint(w, ": ping\n\n") // keeps routers and phones from dropping an idle connection
		case <-r.Context().Done():
			return
		}
		fl.Flush()
	}
}

func (s *server) send(w http.ResponseWriter, r *http.Request) {
	to := r.URL.Query().Get("to")
	if r.Method != http.MethodPost || (to != "app" && to != "phone") || !s.authorized(r) {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4<<20)) // a scene list with thumbnails is a few hundred KB
	if err != nil || len(body) == 0 {
		http.Error(w, "bad size", http.StatusRequestEntityTooLarge)
		return
	}
	if !json.Valid(body) {
		http.Error(w, "bad json", http.StatusBadRequest)
		return
	}
	s.hub.send(to, string(body))
	w.WriteHeader(http.StatusNoContent)
}

func lanIP() string {
	c, err := net.Dial("udp", "10.255.255.255:1") // no packet is sent: this only picks the network card the system would use
	if err != nil {
		return "127.0.0.1"
	}
	defer c.Close()
	if a, ok := c.LocalAddr().(*net.UDPAddr); ok {
		return a.IP.String()
	}
	return "127.0.0.1"
}

func newToken() string {
	b := make([]byte, 6)
	rand.Read(b)
	return base64.RawURLEncoding.EncodeToString(b)
}

/* ---------- browser ---------- */

func findBrowser() string {
	var c []string
	switch runtime.GOOS {
	case "windows":
		for _, base := range []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("LocalAppData")} {
			if base != "" {
				c = append(c, filepath.Join(base, `Google\Chrome\Application\chrome.exe`))
			}
		}
		for _, base := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles")} {
			if base != "" {
				c = append(c, filepath.Join(base, `Microsoft\Edge\Application\msedge.exe`))
			}
		}
	case "darwin":
		c = []string{"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"}
	}
	for _, p := range c {
		if st, err := os.Stat(p); err == nil && !st.IsDir() {
			return p
		}
	}
	for _, n := range []string{"google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "microsoft-edge-stable"} {
		if p, err := exec.LookPath(n); err == nil {
			return p
		}
	}
	return ""
}

// same flags as "Iniciar Virtual VJ.bat": own profile, camera and microphone allowed without asking, and no throttling of background windows
func launch(browser, url, profile string) (*exec.Cmd, error) {
	cmd := exec.Command(browser,
		"--user-data-dir="+profile, "--app="+url,
		"--auto-accept-camera-and-microphone-capture", "--autoplay-policy=no-user-gesture-required",
		"--disable-features=CalculateNativeWinOcclusion", "--disable-renderer-backgrounding",
		"--disable-background-timer-throttling", "--disable-background-mode",
		"--no-first-run", "--no-default-browser-check", "--window-size=1280,820")
	return cmd, cmd.Start()
}

// where the browser keeps your scenes and settings. --portable keeps them next to the program, like the old .bat did
func profileDir(portable bool) string {
	if portable {
		exe, _ := os.Executable()
		return filepath.Join(filepath.Dir(exe), "perfil")
	}
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		b, err := os.UserConfigDir()
		if err != nil {
			b = os.TempDir()
		}
		base = b
	}
	return filepath.Join(base, "Virtual VJ", "profile")
}

// true when another Virtual VJ already answers on this port
func alreadyRunning(port int) bool {
	c := http.Client{Timeout: time.Second}
	resp, err := c.Get(fmt.Sprintf("http://127.0.0.1:%d/remote/info", port))
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	var v map[string]string
	return resp.StatusCode == http.StatusOK && json.NewDecoder(resp.Body).Decode(&v) == nil && v["token"] != ""
}

func envInt(name string, def int) int {
	if v, err := strconv.Atoi(os.Getenv(name)); err == nil {
		return v
	}
	return def
}

func main() {
	port := flag.Int("port", envInt("VVJ_PORT", 8765), "port to serve on (the saved scenes belong to this port: keep it the same)")
	portable := flag.Bool("portable", false, "keep scenes and settings in a 'perfil' folder next to the program")
	noBrowser := flag.Bool("no-browser", false, "only run the server, do not open a window")
	showVersion := flag.Bool("version", false, "print the version and exit")
	flag.Parse()
	if *showVersion {
		fmt.Println(version)
		return
	}
	token := os.Getenv("VVJ_TOKEN")
	if token == "" {
		token = newToken()
	}
	s := &server{hub: newHub(), token: token, port: *port}
	url := fmt.Sprintf("http://localhost:%d/", *port)
	browser := findBrowser()
	profile := profileDir(*portable)

	ln, err := net.Listen("tcp", fmt.Sprintf("0.0.0.0:%d", *port))
	if err != nil {
		if !*noBrowser && browser != "" && alreadyRunning(*port) { // a second click: open another window on the running one
			os.MkdirAll(profile, 0o755)
			launch(browser, url, profile)
			return
		}
		showError("Virtual VJ", fmt.Sprintf("Could not start on port %d (%v).\n\nIs Virtual VJ already open? Close it, or start with --port 8800.", *port, err))
		return
	}
	srv := &http.Server{Handler: s.routes(), ReadHeaderTimeout: 10 * time.Second}
	go srv.Serve(ln)
	if *noBrowser {
		fmt.Printf("Virtual VJ %s on %s\n", version, url)
		select {}
	}
	if browser == "" {
		showError("Virtual VJ", "Microsoft Edge or Google Chrome was not found.\n\nInstall one of them and open Virtual VJ again.")
		return
	}
	if err := os.MkdirAll(profile, 0o755); err != nil {
		showError("Virtual VJ", fmt.Sprintf("Could not create the folder for your settings:\n%s\n\n%v", profile, err))
		return
	}
	cmd, err := launch(browser, url, profile)
	if err != nil {
		showError("Virtual VJ", fmt.Sprintf("Could not open the browser:\n%s\n\n%v", browser, err))
		return
	}
	started := time.Now()
	done := make(chan struct{})
	go func() { cmd.Wait(); close(done) }()
	// leave when the window closes. Some browsers hand the window to another process and exit at once: then we leave
	// when the app page has been gone for a minute (its stream to this server is what tells us).
	tick := time.NewTicker(5 * time.Second)
	defer tick.Stop()
	seen, gone := false, time.Time{}
	for {
		select {
		case <-done:
			if time.Since(started) > 3*time.Second {
				return
			}
			done = nil // nil channel: never ready again
		case <-tick.C:
			switch {
			case s.hub.count("app") > 0:
				seen, gone = true, time.Time{}
			case seen && gone.IsZero():
				gone = time.Now()
			case seen && time.Since(gone) > time.Minute:
				return
			case !seen && time.Since(started) > 2*time.Minute: // the window never loaded the app
				return
			}
		}
	}
}
