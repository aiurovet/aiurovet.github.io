"""Shared set-up: local servers, test files and browser windows."""
import hashlib, os, random, shutil, subprocess, sys, tempfile, time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get('DROPNET_APP', os.path.dirname(HERE))
URL = 'http://127.0.0.1:8123/index.html'
WORK = os.path.join(tempfile.gettempdir(), 'dropnet-tests')
MB = 1024 * 1024

# Sends PeerJS to the local room service instead of the public one.
LOCAL_PEER = """document.addEventListener('DOMContentLoaded', () => {
  const P = window.Peer;
  window.Peer = class extends P {
    constructor(id, o) {
      if (typeof id === 'object') { o = id; id = undefined; }
      super(id, { ...o, host: '127.0.0.1', port: 9000, path: '/', secure: false });
    }
  };
}, { capture: true });"""
# Collects notifications in __n instead of showing them.
NOTES = """window.__n = []; window.Notification = class {
  constructor(t, o) { __n.push([t, o.body]); }
  static permission = 'granted';
  static requestPermission() { return Promise.resolve('granted'); }
};"""


def make(name, size):
    os.makedirs(WORK, exist_ok=True)
    path = os.path.join(WORK, name)
    if not os.path.exists(path) or os.path.getsize(path) != size:
        rnd = random.Random(name)
        with open(path, 'wb') as f:
            left = size
            while left:
                n = min(left, MB)
                f.write(rnd.randbytes(n))
                left -= n
    return path


def sha(path):
    with open(path, 'rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


class Lab:
    """Starts the servers and a browser; use as `with Lab() as lab`."""

    def __enter__(self):
        self.failed, self.errors = 0, []
        peer = os.environ.get('PEERJS_BIN') or os.path.join(HERE, 'node_modules', '.bin', 'peerjs')
        quiet = dict(stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.procs = [
            subprocess.Popen([shutil.which(peer) or peer, '--port', '9000', '--path', '/', '--host', '127.0.0.1'], **quiet),
            subprocess.Popen([sys.executable, '-m', 'http.server', '8123', '--bind', '127.0.0.1'], cwd=APP, **quiet),
        ]
        time.sleep(2)
        self.pw = sync_playwright().start()
        exe = os.environ.get('CHROME_BIN')
        self.browser = self.pw.chromium.launch(executable_path=exe, args=[
            '--no-proxy-server', '--disable-features=WebRtcHideLocalIpsWithMdns',
            '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        return self

    def __exit__(self, *exc):
        try:
            self.browser.close()
            self.pw.stop()
        finally:
            for p in self.procs:
                p.kill()

    def check(self, name, good):
        print(('PASS ' if good else 'FAIL ') + name, flush=True)
        self.failed += not good

    def context(self, sw='block', **kw):
        ctx = self.browser.new_context(viewport={'width': 400, 'height': 860}, accept_downloads=True, service_workers=sw, **kw)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://127.0.0.1:8123')
        return ctx

    def page(self, name='', ctx=None, query='', settle=2000, newcomer=False, **kw):
        g = (ctx or self.context(**kw)).new_page()
        if not newcomer: # or the tour would cover the page
            g.add_init_script("localStorage.getItem('dropnet-tour') || localStorage.setItem('dropnet-tour', 'seen'); localStorage.setItem('dropnet-version', '99')")
        g.on('pageerror', lambda e: (self.errors.append(str(e)), print('ERROR', name, e, flush=True)))
        g.add_init_script(LOCAL_PEER + NOTES)
        g.add_init_script("addEventListener('load', () => { window.askTwins = window.isHere; window.isHere = async () => false; pile.from = 999; })") # tests add the same files again and again
        g.dl = []
        g.on('download', lambda d: g.dl.append(d))
        g.goto(URL + query)
        g.wait_for_timeout(settle)
        if name:
            g.evaluate('(n) => { state.settings.deviceName = n; saveSettings(); }', name)
        return g

    def host(self, files=(), texts=(), name='Host'):
        h = self.page(name)
        h.evaluate('Main.onClickDrop()')
        if files:
            h.set_input_files('#file-input', list(files))
        for x in texts:
            h.evaluate('(x) => addText(x)', x)
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        return h

    def join(self, h, g, accept=True, show=False):
        g.evaluate('Main.onClickPick()')
        g.fill('#code-input', h.evaluate('state.code'))
        g.click('#btn-join')
        if accept:
            h.wait_for_function('!!state.activeJoinRequest', timeout=20000)
            h.wait_for_timeout(300)
            h.evaluate('Main.onAcceptJoin()')
            g.wait_for_function('!!state.rx.token', timeout=10000)
            g.wait_for_timeout(300)
            for x in () if show else (h, g): # the show of joining would lie over the page
                x.evaluate('endArrival()')


def add_each_other(h, g):
    """g is asking to join h's room; h lets it in with the trust switch on, and g agrees."""
    h.wait_for_function('!!state.activeJoinRequest', timeout=20000)
    h.wait_for_timeout(400)
    h.evaluate("$('join-trust-check').checked = true; Main.onAcceptJoin()")
    g.wait_for_selector('#trust-offer:not([hidden])', timeout=15000)
    g.wait_for_timeout(300)
    g.locator('#trust-offer .btn.filled').click()
    g.wait_for_timeout(300)


def options(g, lst, name):
    """Opens the panel with the options of a file."""
    if g.is_visible('#file-sheet'):
        if g.inner_text('#sheet-name') == name:
            return g.locator('#file-sheet')
        g.evaluate('closeSheet()')
    g.locator(f'{lst} .file-row', has_text=name).locator('.file-more').click()
    return g.locator('#file-sheet')


def from_more(g, button):
    """Opens the menu of the bar and presses something in it."""
    g.click('#btn-dock-more')
    g.wait_for_timeout(420)
    g.click(button)


def unfold(g):
    """Opens every group in Settings."""
    g.evaluate("document.querySelectorAll('.settings-group').forEach((x) => { x.open = true; })")


def hide(g, on):
    g.evaluate("(v) => Object.defineProperty(document, 'hidden', { value: v, configurable: true })", bool(on))


def downloads(g, n, seconds=60):
    for _ in range(seconds * 5):
        if len(g.dl) >= n:
            break
        g.wait_for_timeout(200)
    return [sha(d.path()) for d in g.dl]


def uid(g, name):
    return g.evaluate('(n) => state.rx.files.find((f) => f.name === n).uid', name)


def finish(lab):
    lab.check('no page errors', not lab.errors)
    return 1 if lab.failed else 0
