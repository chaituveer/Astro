import http.server,os,sys
os.chdir(sys.argv[2] if len(sys.argv)>2 else '/home/claude/v2/app/web')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
H.extensions_map={**H.extensions_map,'.webmanifest':'application/manifest+json','.pack':'application/octet-stream','.webp':'image/webp','.woff2':'font/woff2'}
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8123),H).serve_forever()
