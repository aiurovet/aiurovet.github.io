"""Playing files before and after picking them up. Needs ffmpeg to make the test films."""
import hashlib, os, shutil, subprocess, sys, time
from common import *
from moov_last import move

VIDEO = "document.querySelector('#preview-body video')"


def film(name, *extra):
    path = os.path.join(WORK, name)
    if not os.path.exists(path):
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=30:d=60', '-f', 'lavfi', '-i', 'sine=d=60',
                               '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '12M', '-minrate', '12M', '-maxrate', '12M', '-bufsize', '12M',
                               '-x264-params', 'nal-hrd=cbr', '-pix_fmt', 'yuv420p', '-c:a', 'aac', *extra, path])
    return path


def main():
    if not shutil.which('ffmpeg'):
        print('SKIP ffmpeg is not installed')
        return 0
    os.makedirs(WORK, exist_ok=True)
    # Most phones put the index at the end of the film, which makes players jump around the file.
    film2 = film('index first.mov', '-movflags', '+faststart')
    film1, mute, odd = os.path.join(WORK, 'index at end.mp4'), film('mute.mp4', '-an'), film('odd sound.mp4', '-c:a', 'ac3')
    move(film2, film1)
    song, pic = os.path.join(WORK, 'song.mp3'), os.path.join(WORK, 'wide.png')
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=d=30', song])
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=3000x2000', '-frames:v', '1', pic])
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Computer', sw='allow')
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [film1, film2, song, pic])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        r = lab.page('Phone', lab.context(sw='allow', is_mobile=True, has_touch=True))
        r.wait_for_function('!!navigator.serviceWorker.controller', timeout=10000)
        lab.join(h, r)
        r.wait_for_function("document.querySelectorAll('.is-film').length === 2", timeout=20000)

        def tap(g, name, area='#rx-file-list'):
            g.locator(f'{area} .file-name', has_text=name).first.click()

        def playing(g, at=0.5, seconds=20):
            g.wait_for_function(f'(at) => !!{VIDEO} && {VIDEO}.videoWidth === 1280 && {VIDEO}.currentTime > at', arg=at, timeout=seconds * 1000)

        for name in ('index at end.mp4', 'index first.mov'):
            h.evaluate("""() => { window.__sent = 0; for (const c of state.conns.values()) { if (c._w) continue; c._w = 1; const s = c.send.bind(c);
              c.send = (m, ...more) => { if (m && m.t === 'range-data' && m.data) window.__sent += m.data.byteLength; return s(m, ...more); }; } }""")
            r.evaluate("() => { window.__held = 0; new MutationObserver(() => { if (!$('btn-play-now').hidden && !$('preview-ahead').hidden) window.__held++; }).observe($('preview-ahead'), { subtree: true, attributes: true }); }")
            tap(r, name)
            playing(r)
            r.wait_for_timeout(1000)
            ok(f'{name} has sound', r.evaluate(f'!{VIDEO}.muted && {VIDEO}.volume === 1 && {VIDEO}.webkitAudioDecodedByteCount > 0'))
            used = h.evaluate('window.__sent') / MB
            ok(f'{name} plays before pick-up, after {used:.0f} of 87 MB', used < 90 and len(r.dl) == 0)
            r.evaluate(f'{VIDEO}.currentTime = 50')
            playing(r, 50.5)
            ok('  and can skip ahead', r.evaluate(f'Math.round({VIDEO}.duration)') == 60)
            ok('  ' + r.inner_text('#preview-note'), r.inner_text('#preview-note').startswith('Playing from'))
            ok('  no waiting on a fast connection', r.evaluate('window.__held') == 0)
            if name.endswith('mp4'):
                r.screenshot(path=WORK + '/stream1.png')
            r.evaluate('closePreview()')
            h.wait_for_timeout(1500)
            still = h.evaluate('window.__sent')
            h.wait_for_timeout(1500)
            ok('  closing stops the loading', h.evaluate('window.__sent') == still)
        # a strict player: an end that is named must be answered in full, byte for byte
        got = r.evaluate("""async () => { const f = state.rx.files[0]; const out = [];
          for (const [a, b] of [[0, 1], [0, 9999999], [524000, 3000000], [f.size - 5000000, f.size - 1]]) {
            const x = await fetch(streamUrl(f), { headers: { Range: `bytes=${a}-${b}` } }); const d = await x.arrayBuffer();
            const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', d))].map((n) => n.toString(16).padStart(2, '0')).join('');
            out.push([x.status, x.headers.get('content-range'), a, b, h]);
          } forgetBlocks(); return out; }""")
        raw = open(film1, 'rb').read()
        ok('parts are answered in full and exactly', all(x[0] == 206 and x[1] == f'bytes {x[2]}-{x[3]}/{len(raw)}' and x[4] == hashlib.sha256(raw[x[2]:x[3] + 1]).hexdigest() for x in got))
        tap(r, 'song.mp3')
        r.wait_for_function("(document.querySelector('#preview-body audio') || {}).currentTime > 0.5", timeout=10000)
        ok('sound plays too', True)
        r.evaluate('closePreview()')
        tap(r, 'wide.png')
        r.wait_for_function("(document.querySelector('#preview-body img') || {}).naturalWidth === 3000", timeout=10000)
        ok('picture opens in full size', len(r.dl) == 0)
        r.evaluate('closePreview()')
        # while another file is being picked up, and through a short drop
        r.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'index first.mov').uid)")
        tap(r, 'index at end.mp4')
        playing(r)
        ok('plays while another file is picked up', True)
        r.evaluate('state.rx.conn.close()')
        r.wait_for_timeout(500)
        r.evaluate(f'{VIDEO}.currentTime = 40')
        playing(r, 40.5, 40)
        ok('goes on after the connection drops', True)
        # a drop while parts are on their way, then a slow return
        r.evaluate(f'{VIDEO}.currentTime = 5')
        r.wait_for_function('ranges.active > 0 || ranges.waiting.size > 0', timeout=5000)
        r.evaluate('state.rx.conn.close()')
        t = time.time()
        playing(r, 5.5, 25)
        ok(f'goes on after a drop in the middle of loading ({time.time() - t:.0f} s)', True)
        # skipping around quickly
        for x in range(30):
            r.evaluate(f'{VIDEO}.currentTime = {(x * 17) % 55}')
            r.wait_for_timeout(60)
        r.evaluate(f'{VIDEO}.currentTime = 30')
        t = time.time()
        playing(r, 30.5, 25)
        ok(f'goes on after skipping around ({time.time() - t:.0f} s)', True)
        # the player gives up: it starts again by itself, at the same place
        r.evaluate(f"{VIDEO}.src = 'stream/none/0/x'")
        r.wait_for_function(f'!{VIDEO}.error && {VIDEO}.currentTime > 30', timeout=20000)
        ok('starts again by itself where it was', True)
        r.evaluate('closePreview()')
        ok('picked-up file is intact', downloads(r, 1) == [sha(film2)])
        # after picking up
        tap(r, 'index first.mov')
        playing(r)
        ok('plays after pick-up, from this device', r.evaluate(f"{VIDEO}.src.startsWith('blob:')") and r.is_hidden('#preview-note'))
        r.evaluate(f'{VIDEO}.currentTime = 50')
        playing(r, 50.5)
        r.evaluate('closePreview()')
        # a guest's film, watched by the room and by another guest
        q = lab.page('Tablet', sw='allow')
        lab.join(h, q)
        q.set_input_files('#file-input', film1)
        r.wait_for_function('state.rx.files.length === 5')
        r.locator('#rx-file-list .file-row', has_text='from Tablet').locator('.file-name').click()
        playing(r)
        ok("guest's film plays for another guest", True)
        r.evaluate('closePreview()')
        h.wait_for_function('!!navigator.serviceWorker.controller')
        tap(h, 'index at end.mp4', '#guest-file-list')
        playing(h)
        ok("and on the device that opened the room", True)
        h.evaluate('closePreview()')
        # a connection slower than the film (1.2 of the 1.5 MB/s it needs): it loads ahead, then plays without a stop
        h.evaluate("""() => { let free = 0; for (const c of state.conns.values()) { const s = c.send.bind(c); window.__fast = window.__fast || []; window.__fast.push(() => { c.send = s; });
          c.send = (m, ...a) => { if (!m || m.t !== 'range-data' || !m.data) return s(m, ...a);
            free = Math.max(free, Date.now()) + m.data.byteLength / 1200; setTimeout(() => c.open && s(m, ...a), free - Date.now()); }; } }""")
        tap(r, 'index at end.mp4')
        r.wait_for_function("!$('preview-ahead').hidden && !$('btn-play-now').hidden", timeout=20000)
        ok('slow connection: loads ahead first', r.evaluate(f'{VIDEO}.paused') and r.inner_text('#preview-note').startswith('Loading a little first'))
        t = time.time()
        playing(r, 0.8, 25)
        ok(f'  quick start ({time.time() - t:.0f} s), then loads on', time.time() - t < 16 and '% loaded' in r.inner_text('#preview-ahead'))
        r.click('#btn-wait-smooth')
        ok('  can still wait for more', r.evaluate(f'{VIDEO}.paused') and r.is_hidden('#btn-wait-smooth'))
        r.wait_for_selector('#btn-play-now', state='hidden', timeout=60000)
        r.evaluate(f"() => {{ window.__stops = 0; {VIDEO}.addEventListener('waiting', () => window.__stops++); }}")
        playing(r, 20, 40)
        ok('  then plays without a stop', r.evaluate('window.__stops') == 0)
        r.wait_for_function("document.getElementById('toast').textContent === 'Video fully loaded'", timeout=60000)
        ok('  says when all of it is loaded', r.is_hidden('#preview-ahead'))
        r.evaluate('closePreview()')
        r.wait_for_timeout(1000)
        tap(r, 'index at end.mp4')
        r.wait_for_function("!$('preview-ahead').hidden && !$('btn-play-now').hidden", timeout=20000)
        r.click('#btn-play-now')
        playing(r)
        ok('  Play now skips the wait', r.is_hidden('#btn-play-now'))
        r.evaluate('closePreview()')
        h.evaluate('window.__fast.forEach((x) => x())')
        # opened before the service worker serves the page
        r.evaluate("() => { const sw = navigator.serviceWorker; let on = false; Object.defineProperty(sw, 'controller', { configurable: true, get: () => (on ? {} : null) }); setTimeout(() => { on = true; }, 1500); }")
        tap(r, 'index at end.mp4')
        playing(r)
        ok('plays even when tapped too early', True)
        r.evaluate('closePreview(); delete navigator.serviceWorker.controller')
        # films without sound that can be played say so
        for path in (mute, odd):
            n = r.evaluate('state.rx.files.length')
            h.set_input_files('#file-input', path)
            r.wait_for_function('(n) => state.rx.files.length > n', arg=n)
            tap(r, os.path.basename(path))
            r.wait_for_function("document.getElementById('preview-note').textContent.startsWith('This browser found no sound')", timeout=20000)
            ok(f'{os.path.basename(path)}: says there is no sound', True)
            r.evaluate('closePreview()')
        # private files stay private
        h.evaluate("state.files[0].to = [...state.members.values()].find((m) => m.name === 'Tablet').id; onSharesChanged()")
        no = r.evaluate('(u) => askRange(() => state.rx.conn, u, 0, 1000, 1).then(() => "got it", (e) => e.message)', h.evaluate('state.files[0].uid'))
        ok('a file for someone else cannot be streamed', no == 'refused')
        # the sender leaves
        tap(r, 'index first.mov')
        r.evaluate('closePreview()')
        r.locator('#rx-file-list .file-row', has_text='from Tablet').locator('.file-name').click()
        playing(r)
        q.close()
        r.evaluate(f'{VIDEO}.currentTime = 55')
        r.wait_for_function("document.getElementById('preview-note').textContent.startsWith('This cannot be played')", timeout=60000)
        ok('says so when the owner has gone', True)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
