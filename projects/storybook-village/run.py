"""打开这本纸艺立体书：在本机起一个静态服务器并打开浏览器。

    python run.py                 # 只给本机：http://127.0.0.1:8124/
    python run.py 9000            # 换端口
    python run.py 8124 lan        # 同一个 Wi-Fi 下的手机 / 平板也能开（打印局域网地址）

浏览器要求：能读 WebGL 的 Chrome / Edge / Android Chrome；three.js 在 lib/vendor/ 里，不需要联网。
直接双击 index.html 不行（ES module + importmap 需要 http://）。
"""
import http.server, os, socket, socketserver, sys, threading, webbrowser

PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8124
LAN = any(a.lower() in ('lan', '--lan', '-lan') for a in sys.argv[2:])
HOST = '0.0.0.0' if LAN else '127.0.0.1'
ROOT = os.path.dirname(os.path.abspath(__file__))


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == '__main__':
    srv = Server((HOST, PORT), Handler)
    print(f'storybook village -> http://127.0.0.1:{PORT}/')
    if LAN:
        ip = lan_ip()
        if ip:
            print(f'           手机同一个 Wi-Fi 打开: http://{ip}:{PORT}/')
        print('           （0.0.0.0 已监听：局域网可访问，别在公共网络上开）')
    print('Ctrl+C 退出')
    threading.Timer(0.6, lambda: webbrowser.open(f'http://127.0.0.1:{PORT}/')).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
