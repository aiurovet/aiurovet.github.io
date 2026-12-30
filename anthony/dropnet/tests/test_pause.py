"""Pausing and going on, renaming before sending, and the big QR code."""
import sys
from common import *


def main():
    big, small, pic = make('big.bin', 90_000_003), make('small.bin', 200_001), make('IMG_1.jpg', 50_001)
    with Lab() as lab:
        ok = lab.check
        h = lab.host([big, small], name='Computer')
        r = lab.page('Phone')
        lab.join(h, r)
        u, su = uid(r, 'big.bin'), uid(r, 'small.bin')
        got = '(u) => (state.rx.active && state.rx.active.uid === u) ? state.rx.active.received : 0'
        moving = '([u, n]) => state.rx.active && state.rx.active.uid === u && state.rx.active.received > n'
        slow = "document.hidden; const S = File.prototype.slice; Blob.prototype.slice = function (...a) { const b = S.apply(this, a); if (this.size < 5e7) return b; const o = b.arrayBuffer.bind(b); b.arrayBuffer = () => new Promise((r) => setTimeout(() => r(o()), 12)); return b; }; 0"
        h.evaluate(slow)

        # on the receiving side
        r.evaluate('Main.onClickPickUpAll()')
        r.wait_for_function(moving, arg=[u, 9_000_000], timeout=30000)
        r.locator('[data-uid="%d"] [data-part=pause]' % u).click()
        r.wait_for_function('(u) => state.rx.held.has(u)', arg=u, timeout=10000)
        at = r.evaluate('(u) => state.rx.held.get(u).received', u)
        ok('paused at %d MB' % (at // 1_000_000), at > 9_000_000 and 'Paused' in r.inner_text('[data-uid="%d"]' % u))
        ok('the next file goes on meanwhile', sha(small) in downloads(r, 1, 15))
        h.wait_for_selector('.live-device-held')
        ok('the sender sees it: ' + h.inner_text('.live-device-held span'), 'big.bin' in h.inner_text('.live-device-held') and 'Paused' in h.inner_text('.live-device-held'))
        r.wait_for_timeout(2600)
        ok('nothing more arrives', r.evaluate('(u) => state.rx.held.get(u).received', u) == at and h.evaluate('state.sendStatus.size') == 0)
        r.screenshot(path=WORK + '/pause1.png', full_page=True)
        h.screenshot(path=WORK + '/pause2.png', full_page=True)
        r.evaluate("window.starts = []; const o = onRxData; onRxData = (m) => { if (m && m.t === 'file-start') window.starts.push(m.offset); o(m); }; 0")
        r.locator('[data-uid="%d"] [data-part=pause]' % u).click()
        r.wait_for_function(moving, arg=[u, at + 5_000_000], timeout=30000)
        ok('goes on from the same spot', r.evaluate('window.starts') == [at] and h.locator('.live-device-held').count() == 0)

        # on the sending side
        h.wait_for_selector('.live-device-pause')
        h.locator('.live-device-pause').click()
        h.wait_for_selector('.live-device-held', timeout=10000)
        ok('paused by the sender', r.evaluate('(u) => state.rx.held.has(u) && !state.rx.active', u))
        r.wait_for_timeout(500)

        # the phone closes DropNet and comes back
        ctx, held = r.context, r.evaluate('(u) => state.rx.held.get(u).received', u)
        r.close()
        h.wait_for_timeout(1500)
        r = lab.page('', ctx)
        h.wait_for_function('!!state.activeJoinRequest', timeout=30000)
        h.wait_for_timeout(400)
        h.evaluate('Main.onAcceptJoin()')
        r.wait_for_function('state.rx.files.length === 2', timeout=20000)
        ok('still paused after DropNet was closed', r.evaluate('(u) => state.rx.held.has(u) && !state.rx.active && !state.rx.queue.length', u) and r.evaluate('(u) => state.rx.held.get(u).received', u) == held)
        h.wait_for_selector('.live-device-held', timeout=10000)
        # renamed in between, and resumed by the sender
        h.evaluate("(n) => { state.files.find((f) => f.name === n).name = 'Film.bin'; onSharesChanged(); }", 'big.bin')
        r.wait_for_function("state.rx.files.some((f) => f.name === 'Film.bin')")
        h.locator('.live-device-held button').click()
        d = downloads(r, 1, 60)
        ok('the sender lets it go on, and it arrives whole', d == [sha(big)] and r.dl[0].suggested_filename == 'Film.bin')
        ok('  nothing is left behind', r.evaluate('state.rx.held.size === 0 && !state.rx.active') and h.locator('.live-device-held').count() == 0)

        # paused, then not wanted; and the connection lost while paused
        q = lab.page('Tablet')
        lab.join(h, q)
        q.evaluate('(u) => Main.onSaveFile(u)', u)
        q.wait_for_function(moving, arg=[u, 9_000_000], timeout=30000)
        q.evaluate('(u) => pauseRxFile(u)', u)
        q.wait_for_function('(u) => state.rx.held.has(u)', arg=u)
        q.evaluate('state.rx.conn.close()')
        q.wait_for_function('state.rx.conn && state.rx.conn.open && !state.rx.reconnecting', timeout=40000)
        ok('a lost connection does not start it again', q.evaluate('(u) => state.rx.held.has(u) && !state.rx.active && !state.rx.queue.length', u))
        q.locator('[data-uid="%d"] .file-x' % u).click()
        ok('cancelled while paused', q.evaluate('state.rx.held.size') == 0 and q.locator('[data-uid="%d"] .file-btn' % u).inner_text() == 'Pick up file')
        h.wait_for_function("!document.querySelector('.live-device-held')", timeout=5000)
        q.wait_for_timeout(1000)
        ok('  and cleaned up', q.evaluate("(async () => { const r = await navigator.storage.getDirectory(); let n = 0; for await (const k of r.keys()) n++; return n; })()") == 0)
        q.evaluate('Main.onClickHome()')

        # rename
        h.set_input_files('#file-input', [pic])
        row = h.locator('#drop-file-list .file-row', has_text='IMG_1.jpg')
        row.locator('.file-more').click()
        box = h.locator('#sheet-options input >> nth=0')
        ok('the name without its ending', box.input_value() == 'IMG_1')
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/pause3.png', full_page=True)
        box.fill('Beach / day: 1')
        box.press('Enter')
        h.click('#btn-sheet-close')
        r.wait_for_function("state.rx.files.some((f) => f.name === 'Beach day 1.jpg')", timeout=5000)
        ok('renamed for everyone, safely', h.locator('#drop-file-list .file-name', has_text='Beach day 1.jpg').count() == 1)
        n = len(r.dl)
        r.evaluate('(u) => Main.onSaveFile(u)', uid(r, 'Beach day 1.jpg'))
        ok('it arrives under that name', sha(pic) in downloads(r, n + 1) and r.dl[-1].suggested_filename == 'Beach day 1.jpg')
        names = h.evaluate("[['a.jpg', 'x.JPG'], ['', 'x.jpg'], ['...', 'x.jpg'], ['b.png', 'x.jpg'], ['notes', 'README'], ['c\\u202egpj.exe', 'x.jpg']].map(([a, b]) => cleanName(a, b))")
        ok('odd names: %s' % names, names == ['a.JPG', 'x.jpg', 'x.jpg', 'b.png.jpg', 'notes', 'c gpj.exe.jpg'])
        r.set_input_files('#file-input', [pic])
        r.wait_for_function('state.offers.length === 1')
        r.locator('#rx-file-list .file-more').click()
        r.locator('#sheet-options input >> nth=0').fill('Mine')
        r.locator('#sheet-options input >> nth=0').press('Enter')
        r.click('#btn-sheet-close')
        h.wait_for_function("state.guestFiles.some((f) => f.name === 'Mine.jpg')", timeout=5000)
        ok('guests can rename theirs too', True)

        # the big QR code
        h.click('#room-bar')
        h.evaluate('state.qrOpen = true; refreshQr()')
        h.locator('#live-qr').click()
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/pause4.png')
        read = h.evaluate("""async () => { await loadScript('ux/scripts/vendor/jsqr.min.js'); const c = $('qr-big'); const i = c.getContext('2d').getImageData(0, 0, c.width, c.height); return jsQR(i.data, i.width, i.height).data === shareUrl(); }""")
        b = h.locator('#qr-big').bounding_box()
        ok('the QR code fills the screen and can be read', read and b['width'] > 370 and h.inner_text('#qr-big-text') == h.evaluate('state.code'))
        h.keyboard.press('Escape')
        ok('  Escape closes it', h.is_hidden('#qr-overlay') and h.evaluate("currentScreen()") == 'drop')
        h.locator('#live-qr').click()
        z = lab.page('New one')
        lab.join(h, z, accept=False)
        h.wait_for_selector('#join-request-overlay.open', timeout=20000)
        ok('  it makes room when someone wants to join', h.is_hidden('#qr-overlay'))
        z.evaluate("openPairing(); 0")
        z.wait_for_selector('#pairing-overlay.open')
        z.evaluate("document.querySelector('#pairing-overlay .qr-button').click()")
        ok('  also for trusting', z.is_visible('#qr-overlay'))
        z.keyboard.press('Escape')
        ok('  Escape goes back one step', z.is_hidden('#qr-overlay') and z.is_visible('#pairing-overlay'))
        for g in (h, r, z):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
