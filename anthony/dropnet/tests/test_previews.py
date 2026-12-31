import os, subprocess, sys
from common import *


def main():
    os.makedirs(WORK, exist_ok=True)
    pic, clip, odd = (os.path.join(WORK, x) for x in ('beach.png', 'clip.webm', 'fake.svg'))
    a = make('a.bin', 3_000_001)
    open(odd, 'w').write('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect width="9" height="9"/></svg>')
    with Lab() as lab:
        ok = lab.check
        # draw the test picture and film in the browser itself
        g = lab.page()
        for path, js in ((pic, """async () => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1000; const x = c.getContext('2d');
              const s = x.createLinearGradient(0, 0, 0, 1000); s.addColorStop(0, '#5bb8f0'); s.addColorStop(.55, '#cdeefb'); s.addColorStop(.56, '#1f7fb0'); s.addColorStop(.75, '#5cc3c9'); s.addColorStop(.76, '#f1dca7'); s.addColorStop(1, '#e3c27a');
              x.fillStyle = s; x.fillRect(0, 0, 1600, 1000); x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(1250, 210, 100, 0, 7); x.fill();
              const b = await new Promise((r) => c.toBlob(r)); return [...new Uint8Array(await b.arrayBuffer())]; }"""),
                         (clip, """async () => { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'); const st = c.captureStream(20);
              const m = new MediaRecorder(st, { mimeType: 'video/webm' }); const p = []; m.ondataavailable = (e) => p.push(e.data); m.start(); let n = 0;
              const t = setInterval(() => { x.fillStyle = `hsl(${n * 8},80%,50%)`; x.fillRect(0, 0, 320, 180); n++; }, 40); await new Promise((r) => setTimeout(r, 2500)); clearInterval(t);
              await new Promise((r) => { m.onstop = r; m.stop(); }); return [...new Uint8Array(await new Blob(p).arrayBuffer())]; }""")):
            with open(path, 'wb') as f:
                f.write(bytes(g.evaluate(js)))
        h = lab.host([pic, clip, odd, a], name='Computer')
        h.wait_for_function('state.files.filter((f) => f.thumb).length === 2', timeout=20000)
        ok('picture and film get previews', h.locator('#drop-file-list .has-thumb').count() == 2)
        ok('they are small', h.evaluate('Math.max(...state.files.map((f) => (f.thumb || "").length))') < 40000)
        h.evaluate('''async () => { const [p, c] = state.files; const plain = async (n, f) => new File([await f.file.arrayBuffer()], n);
          const e = [await plain('x.png', p), new File(['broken'], 'broken.jpg'), await plain('x.webm', c)].map((file, i) => ({ uid: 900 + i, name: file.name, file }));
          state.files.push(...e); makeThumbs(e); }''')
        h.wait_for_function("!!state.files.find((f) => f.name === 'x.png').thumb && !!state.files.find((f) => f.name === 'x.webm').thumb", timeout=25000)
        ok('works without a file type, and past a broken file', True)
        h.evaluate('state.files.splice(4); renderDropList()')
        r, q = lab.page('Phone'), lab.page('Tablet')
        lab.join(h, r)
        lab.join(h, q)
        r.wait_for_function("document.querySelectorAll('#rx-file-list .has-thumb').length === 2", timeout=10000)
        ok('the other device sees them before picking up', len(r.dl) == 0)
        r.wait_for_timeout(5000)
        r.screenshot(path=WORK + '/prev1.png')
        r.locator('#rx-file-list .has-thumb').first.click()
        r.wait_for_timeout(500)
        ok('tap for a larger look', r.is_visible('#preview-overlay img') and r.is_visible('#preview-note'))
        r.screenshot(path=WORK + '/prev2.png')
        r.keyboard.press('Escape')
        ok('Escape closes it and keeps the room', r.is_hidden('#preview-overlay') and r.evaluate("currentScreen() === 'browse'"))
        r.evaluate('Main.onClickPickUpAll()')
        downloads(r, 4)
        r.locator('#rx-file-list .has-thumb').first.click()
        r.wait_for_function("(document.querySelector('#preview-body img') || {}).naturalWidth === 1600", timeout=5000)
        ok('after pick-up it opens in full', r.is_hidden('#preview-note'))
        r.evaluate('closePreview()')
        r.locator('#rx-file-list .file-name', has_text='clip.webm').click()
        ok('film plays inside DropNet', r.is_visible('#preview-body video'))
        r.evaluate('closePreview()')
        r.evaluate("openPreview(state.rx.files.find((f) => f.name === 'fake.svg'))")
        r.wait_for_timeout(1200)
        ok('an SVG opens only as a picture without scripts', r.evaluate("$('preview-overlay').hidden && (!toolOpen() || (tool.on.state().written(100).search(/<script|onload|onerror/i) < 0 && !$('tool').querySelector('.tl-view svg')))"))
        r.evaluate("toolOpen() && closeTool()")
        r.evaluate("onRxData({ t: 'thumb', uid: state.rx.files[3].uid, data: 'javascript:alert(1)' })")
        ok('odd preview data is refused', r.evaluate('state.rx.thumbs.size') == 2)
        # a guest's picture, private to one other guest
        r.set_input_files('#file-input', pic)
        q.wait_for_function("document.querySelectorAll('#rx-file-list .has-thumb').length === 3", timeout=10000)
        h.wait_for_function("document.querySelectorAll('#guest-file-list .has-thumb').length === 1", timeout=10000)
        ok("guests' pictures get previews too", True)
        q.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.from === 'Phone').uid)")
        downloads(q, 1)
        q.wait_for_timeout(300)
        # history
        hist = lambda x: x.evaluate("readHistory().map((e) => [e.dir, e.name, e.who].join(' '))")
        ok('history of the sender', sorted(hist(h)) == sorted(f'out {n} Phone' for n in ('a.bin', 'beach.png', 'clip.webm', 'fake.svg')))
        ok('history of the receiver', len([x for x in hist(r) if x.startswith('in ') and x.endswith(' Computer')]) == 4 and 'out beach.png Tablet' in hist(r))
        ok('history knows who shared', hist(q) == ['in beach.png Phone'])
        r.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('history')")
        r.wait_for_timeout(700)
        r.screenshot(path=WORK + '/prev3.png')
        r.click('#btn-clear-history')
        ok('can be cleared', r.is_visible('#history-empty') and not hist(r))
        r.evaluate("Main.onChangeKeepHistory(false); addHistory('in', 'x', 1, 'y')")
        ok('can be switched off', not hist(r))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
