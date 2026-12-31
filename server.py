import os, json, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer

API_KEY = os.environ.get("GROQ_API_KEY")

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        with open("index.html", "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")
        payload = json.dumps({
            "model": "llama-3.1-8b-instant",
            "messages": [
                {"role": "system", "content": "Tu es l'assistant IA de LEMM. Reponds en francais, simplement."},
                {"role": "user", "content": body.get("message", "")}
            ]
        }).encode()
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=payload,
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {API_KEY}", "User-Agent": "Mozilla/5.0"}
        )
        try:
            with urllib.request.urlopen(req) as r:
                reply = json.loads(r.read())["choices"][0]["message"]["content"]
        except urllib.error.HTTPError as e:
            reply = f"Erreur Groq {e.code}: {e.read().decode()[:300]}"
        except Exception as e:
            reply = f"Erreur detail: {e}"
        data = json.dumps({"reply": reply}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.end_headers()
        self.wfile.write(data)

port = int(os.environ.get("PORT", 10000))
HTTPServer(("0.0.0.0", port), Handler).serve_forever()