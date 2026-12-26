package main

import (
	"bufio"
	"context"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func newTestServer(t *testing.T) *httptest.Server {
	t.Helper()
	s := &server{hub: newHub(), token: "tok123", port: 8765}
	ts := httptest.NewServer(s.routes())
	t.Cleanup(ts.Close)
	return ts
}

func do(t *testing.T, method, url, body string) int {
	t.Helper()
	req, err := http.NewRequest(method, url, strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	return resp.StatusCode
}

// opens a stream and returns the "data:" payloads it receives
func openStream(t *testing.T, ts *httptest.Server, role string) <-chan string {
	t.Helper()
	ctx, cancel := context.WithCancel(context.Background())
	t.Cleanup(cancel)
	req, _ := http.NewRequestWithContext(ctx, "GET", ts.URL+"/remote/stream?role="+role+"&token=tok123", nil)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != 200 {
		t.Fatalf("stream %s: status %d", role, resp.StatusCode)
	}
	out := make(chan string, 16)
	go func() {
		defer resp.Body.Close()
		sc := bufio.NewScanner(resp.Body)
		for sc.Scan() {
			if l := sc.Text(); strings.HasPrefix(l, "data: ") {
				out <- strings.TrimPrefix(l, "data: ")
			}
		}
	}()
	return out
}

func next(t *testing.T, ch <-chan string) string {
	t.Helper()
	select {
	case m := <-ch:
		return m
	case <-time.After(3 * time.Second):
		t.Fatal("timed out waiting for a message")
		return ""
	}
}

func TestAuthAndValidation(t *testing.T) {
	ts := newTestServer(t)
	send := ts.URL + "/remote/send?to=app&token="
	checks := []struct {
		name        string
		method, url string
		body        string
		want        int
	}{
		{"info from this computer", "GET", ts.URL + "/remote/info", "", 200},
		{"send with a wrong token", "POST", send + "nope", "{}", 403},
		{"send without POST", "GET", send + "tok123", "", 403},
		{"send to an unknown role", "POST", ts.URL + "/remote/send?to=x&token=tok123", "{}", 403},
		{"send invalid json", "POST", send + "tok123", "not json", 400},
		{"send empty body", "POST", send + "tok123", "", 413},
		{"send valid json", "POST", send + "tok123", `{"t":"cmd"}`, 204},
		{"stream with a wrong token", "GET", ts.URL + "/remote/stream?role=app&token=nope", "", 403},
		{"stream with an unknown role", "GET", ts.URL + "/remote/stream?role=x&token=tok123", "", 403},
		{"unknown path", "GET", ts.URL + "/nope", "", 404},
		{"source files are not served", "GET", ts.URL + "/launcher/main.go", "", 404},
	}
	for _, c := range checks {
		if got := do(t, c.method, c.url, c.body); got != c.want {
			t.Errorf("%s: got %d, want %d", c.name, got, c.want)
		}
	}
}

func TestRelay(t *testing.T) {
	ts := newTestServer(t)
	app := openStream(t, ts, "app")
	if m := next(t, app); m != `{"t":"peers","n":0}` {
		t.Fatalf("app first message: %s", m)
	}
	phone := openStream(t, ts, "phone")
	if m := next(t, app); m != `{"t":"peers","n":1}` { // a new phone makes the app send its full state again
		t.Fatalf("app peers message: %s", m)
	}
	if got := do(t, "POST", ts.URL+"/remote/send?to=phone&token=tok123", `{"t":"live","cur":2}`); got != 204 {
		t.Fatalf("send to phone: %d", got)
	}
	if m := next(t, phone); m != `{"t":"live","cur":2}` {
		t.Fatalf("phone got: %s", m)
	}
	if got := do(t, "POST", ts.URL+"/remote/send?to=app&token=tok123", `{"t":"cmd","id":"flash"}`); got != 204 {
		t.Fatalf("send to app: %d", got)
	}
	if m := next(t, app); m != `{"t":"cmd","id":"flash"}` {
		t.Fatalf("app got: %s", m)
	}
}

func TestOwnConn(t *testing.T) {
	mk := func(remote, local string) *http.Request {
		r := httptest.NewRequest("GET", "/remote/info", nil)
		r.RemoteAddr = remote
		la, _ := net.ResolveTCPAddr("tcp", local)
		return r.WithContext(context.WithValue(r.Context(), http.LocalAddrContextKey, net.Addr(la)))
	}
	cases := []struct {
		remote, local string
		want          bool
	}{
		{"127.0.0.1:5000", "192.168.0.10:8765", true},
		{"[::1]:5000", "[::1]:8765", true},
		{"192.168.0.10:5000", "192.168.0.10:8765", true},  // this computer, through its Wi-Fi address
		{"192.168.0.55:5000", "192.168.0.10:8765", false}, // the phone: it must not read the token
	}
	for _, c := range cases {
		if got := ownConn(mk(c.remote, c.local)); got != c.want {
			t.Errorf("ownConn(%s -> %s) = %v, want %v", c.remote, c.local, got, c.want)
		}
	}
}

func TestStaticFiles(t *testing.T) {
	if _, err := assets.ReadFile("assets/index.html"); err != nil {
		t.Skip("assets/index.html is not copied yet (the workflow copies it before the build)")
	}
	ts := newTestServer(t)
	for _, p := range []string{"/", "/index.html", "/css/app.css", "/js/effects.js", "/js/isf.js", "/js/areas.js"} {
		if got := do(t, "GET", ts.URL+p, ""); got != 200 {
			t.Errorf("GET %s = %d", p, got)
		}
	}
	if got := do(t, "GET", ts.URL+"/assets/index.html", ""); got != 404 {
		t.Errorf("GET /assets/index.html = %d, want 404", got)
	}
}

func TestProfileDir(t *testing.T) {
	if p := profileDir(true); !strings.HasSuffix(p, "perfil") {
		t.Errorf("portable profile: %s", p)
	}
	if p := profileDir(false); !strings.Contains(p, "Virtual VJ") {
		t.Errorf("default profile: %s", p)
	}
}
