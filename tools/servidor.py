# Servidor local para probar Vuelvo en el ordenador: python3 tools/servidor.py
# Igual que "python3 -m http.server 8000", pero sin caché, para ver siempre la última versión.
import http.server
import os
import socketserver

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))


class SinCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('', 8000), SinCache) as servidor:
    print('Vuelvo en http://localhost:8000')
    servidor.serve_forever()
