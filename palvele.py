# © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
"""Avaa pelin omalla koneella: python3 palvele.py [portti]  ->  http://localhost:8139/"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Palvelin(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2'}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(Path(__file__).resolve().parent), **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    portti = int(sys.argv[1]) if len(sys.argv) > 1 else 8139
    with ThreadingHTTPServer(('127.0.0.1', portti), Palvelin) as palvelin:
        print(f'Turun raitiotie  http://localhost:{portti}/', flush=True)
        palvelin.serve_forever()
