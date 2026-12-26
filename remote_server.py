#!/usr/bin/env python3
"""Virtual VJ phone remote: serves the app on your Wi-Fi and relays commands from the phone.

Run it, open http://localhost:8765/ on this computer, click "Remote" and scan the QR code with your phone.
Uses only the Python standard library. Usage: python3 remote_server.py [port]
"""
import http.server
import json
import os
import queue
import secrets
import socket
import sys
import threading
import urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get('VVJ_PORT', 8765))
TOKEN = os.environ.get('VVJ_TOKEN') or secrets.token_urlsafe(6)   # the phone needs it; it changes on every start
MAX_BODY = 4 * 1024 * 1024                                          # a scene list with thumbnails is a few hundred KB
TYPES = {'.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg'}


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))   # no packet is sent: this only picks the network card the system would use
        return s.getsockname()[0]
    except OSError:
        return '127.0.0.1'
    finally:
        s.close()


class Hub:
    """Two roles: 'app' (the control panel) and 'phone'. A message sent to a role reaches all its streams."""

    def __init__(self):
        self.lock = threading.RLock()
        self.subs = {'app': [], 'phone': []}

    def add(self, role):
        q = queue.Queue(maxsize=200)
        with self.lock:
            self.subs[role].append(q)
        self.peers()
        return q

    def remove(self, role, q):
        with self.lock:
            if q in self.subs[role]:
                self.subs[role].remove(q)
        self.peers()

    def send(self, role, text):
        with self.lock:
            for q in self.subs[role]:
                try:
                    q.put_nowait(text)
                except queue.Full:
                    pass   # a stuck client must not block the others

    def peers(self):   # tells the app how many phones are connected (it then sends the full state again)
        with self.lock:
            self.send('app', json.dumps({'t': 'peers', 'n': len(self.subs['phone'])}))


HUB = Hub()
LAN = lan_ip()


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = 'VirtualVJ'

    def log_message(self, fmt, *args):
        pass   # quiet: the stream keeps connections open all night

    def reply(self, code, body=b'', ctype='text/plain; charset=utf-8'):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def own_connection(self):   # only this computer may read the token (the phone gets it from the QR code)
        return self.client_address[0] in ('127.0.0.1', '::1') or self.client_address[0] == self.connection.getsockname()[0]

    def authorized(self, query):
        return secrets.compare_digest(query.get('token', [''])[0], TOKEN)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)
        if url.path in ('/', '/index.html'):
            return self.file(os.path.join(ROOT, 'index.html'))
        if url.path in ('/css/app.css', '/js/effects.js', '/js/isf.js', '/js/areas.js', '/mediapipe/vision_bundle.mjs', '/mediapipe/vision_wasm_internal.js',
                        '/mediapipe/vision_wasm_internal.wasm', '/mediapipe/selfie_segmenter_landscape.tflite'):
            return self.file(os.path.join(ROOT, *url.path.split('/')))
        if url.path.startswith('/docs/'):
            name = os.path.basename(url.path)
            return self.file(os.path.join(ROOT, 'docs', name))
        if url.path == '/remote/info':
            if not self.own_connection():
                return self.reply(403, b'forbidden')
            # the address is read on every call: it changes if you join another Wi-Fi (or your phone hotspot) after starting
            body = json.dumps({'token': TOKEN, 'url': 'http://%s:%d/#remote=%s' % (lan_ip(), PORT, TOKEN)}).encode()
            return self.reply(200, body, 'application/json')
        if url.path == '/remote/stream':
            role = query.get('role', [''])[0]
            if role not in ('app', 'phone') or not self.authorized(query):
                return self.reply(403, b'forbidden')
            return self.stream(role)
        self.reply(404, b'not found')

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)
        to = query.get('to', [''])[0]
        if url.path != '/remote/send' or to not in ('app', 'phone') or not self.authorized(query):
            return self.reply(403, b'forbidden')
        size = int(self.headers.get('Content-Length') or 0)
        if size <= 0 or size > MAX_BODY:
            return self.reply(413, b'bad size')
        raw = self.rfile.read(size)
        try:
            json.loads(raw)
        except ValueError:
            return self.reply(400, b'bad json')
        HUB.send(to, raw.decode('utf-8'))
        self.reply(204)

    def file(self, path):
        try:
            with open(path, 'rb') as f:
                body = f.read()
        except OSError:
            return self.reply(404, b'not found')
        self.reply(200, body, TYPES.get(os.path.splitext(path)[1].lower(), 'application/octet-stream'))

    def stream(self, role):   # Server-Sent Events: one open response that keeps receiving messages
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        self.end_headers()
        q = HUB.add(role)
        try:
            self.wfile.write(b'retry: 1500\n\n')
            self.wfile.flush()
            while True:
                try:
                    msg = q.get(timeout=10)
                    self.wfile.write(('data: ' + msg.replace('\n', ' ') + '\n\n').encode('utf-8'))
                except queue.Empty:
                    self.wfile.write(b': ping\n\n')   # keeps routers and phones from dropping an idle connection
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            HUB.remove(role, q)


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == '__main__':
    try:
        httpd = Server(('0.0.0.0', PORT), Handler)
    except OSError as e:
        sys.exit('Could not start on port %d (%s). Try another one: python3 remote_server.py 8800' % (PORT, e))
    print('Virtual VJ is running.')
    print('  This computer:  http://localhost:%d/' % PORT)
    print('  Phone remote:   click "Remote" in the app and scan the QR code')
    print('                  (or open http://%s:%d/#remote=%s on the phone)' % (LAN, PORT, TOKEN))
    print('Keep this window open. Press Ctrl+C to stop.')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
