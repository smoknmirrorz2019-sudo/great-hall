import threading, http.server, socketserver, os, functools, shutil, json, sys, time
ROOT='/tmp/aoserve'
def serve():
    if os.path.exists(ROOT): shutil.rmtree(ROOT)
    os.makedirs(ROOT+'/great-hall')
    shutil.copytree('/workspace/work/atlas-occult/app/dist', ROOT+'/great-hall/atlas-occult')
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(self,*a,**k): super().__init__(*a,directory=ROOT,**k)
        def log_message(self,*a): pass
    socketserver.TCPServer.allow_reuse_address=True
    s=socketserver.ThreadingTCPServer(('127.0.0.1',8765),Q)
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return s
URL='http://127.0.0.1:8765/great-hall/atlas-occult/'

def launch(p):
    import os
    px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    kw={}
    if px:
        from urllib.parse import urlparse
        u=urlparse(px)
        kw['proxy']={'server':f'{u.scheme}://{u.hostname}:{u.port}','bypass':'127.0.0.1,localhost'}
        if u.username: kw['proxy'].update(username=u.username,password=u.password or '')
    return p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],**kw)
