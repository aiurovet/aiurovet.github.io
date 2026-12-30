"""Total progress, Undo, the check of what arrived, and the shortcuts of the app icon."""
import json

from common import *

SLOW = """const S = File.prototype.slice; Blob.prototype.slice = function (...a) {
  const b = S.apply(this, a); const o = b.arrayBuffer.bind(b);
  b.arrayBuffer = () => new Promise((r) => setTimeout(() => r(o()), 15)); return b; }; 0"""
GOOD = "[...state.rx.saves.values()].filter((s) => s.check === 'good').length"


def main():
    with Lab() as lab:
        ok = lab.check
        files = [make('part %d.bin' % i, (3 + i % 3) * MB) for i in range(6)]
        h = lab.host(files, name='PC')
        h.evaluate(SLOW)
        r = lab.page('Phone')
        lab.join(h, r)

        # total
        r.evaluate('Main.onSaveFile(state.rx.files[0].uid)')
        r.wait_for_function('state.rx.active')
        ok('one file needs no total', r.is_hidden('#rx-total'))
        r.evaluate('Main.onClickPickUpAll()')
        r.wait_for_function('state.rx.saves.size === 2', timeout=30000)
        r.wait_for_function("$('rx-total').innerText.startsWith('2 of 6 files')", timeout=3000)
        ok('several files have one', True)
        h.wait_for_function("(document.querySelector('.live-device-card .total-text') || {}).textContent?.includes('of 6 files')", timeout=5000)
        ok('  on the sending device too', True)
        r.evaluate('cancelRxFile(state.rx.queue[state.rx.queue.length - 1].uid)')
        ok('  cancelled files do not count', 'of 5 files' in r.inner_text('#rx-total'))
        r.wait_for_function('state.rx.saves.size === 5', timeout=60000)
        r.wait_for_timeout(200)
        ok('  it ends full', r.inner_text('#rx-total .total-text').strip() == '5 of 5 files' and r.evaluate("document.querySelector('#rx-total .progress-fill').style.width") == '100%')
        r.wait_for_timeout(3500)
        ok('  and goes', r.is_hidden('#rx-total') and h.locator('.live-device-card .total').count() == 0)

        # what arrived
        r.wait_for_function(GOOD + ' === 5', timeout=20000)
        h.wait_for_function("document.querySelectorAll('#drop-file-list .file-good').length === 5", timeout=5000)
        ok('ticks on both devices', r.locator('.file-good:visible').count() == 5 and 'Phone' in h.locator('.file-good').first.inner_text())
        r.set_input_files('#file-input', files[1:3])
        h.wait_for_function('state.guestFiles.length === 2')
        q = lab.page('Tablet')
        lab.join(h, q)
        h.evaluate('Main.onSaveFile(state.guestFiles[0].uid)')
        q.wait_for_function('state.rx.files.some((f) => f.from)')
        q.evaluate('Main.onSaveFile(state.rx.files.find((f) => f.from).uid)')
        h.wait_for_function(GOOD + ' === 1', timeout=20000)
        q.wait_for_function(GOOD + ' === 1', timeout=20000)
        r.wait_for_function("state.offers[0].goodFor && state.offers[0].goodFor.size === 2", timeout=5000)
        ok('files from guests: ' + r.evaluate('[...state.offers[0].goodFor].sort().join()'), r.evaluate('[...state.offers[0].goodFor].sort().join()') == 'PC,Tablet')
        h.evaluate("state.files[1].life = 'once'; onHostFilesChanged()")
        q.wait_for_function('state.rx.files.some((f) => f.once)')
        q.evaluate('Main.onSaveFile(state.rx.files.find((f) => f.once).uid)')
        q.wait_for_function(GOOD + ' === 2', timeout=20000)
        ok('files that go after one pick-up', True)
        q.evaluate("window.keep = storeChunk; storeChunk = (act, b) => { const c = b.slice(0); new Uint8Array(c)[5] ^= 1; keep(act, c); }; 0")
        u = q.evaluate('state.rx.files.find((f) => !f.from && !state.rx.saves.has(f.uid)).uid')
        q.evaluate('(u) => Main.onSaveFile(u)', u)
        q.wait_for_selector('#ask-overlay:not([hidden])', timeout=20000)
        ok('a damaged copy is noticed', 'not the same as the original' in q.inner_text('#ask-overlay') and not q.evaluate('(u) => state.rx.saves.has(u)', u))
        q.evaluate('storeChunk = keep; 0')
        q.wait_for_timeout(400)
        q.locator('#ask-overlay .btn.filled').click()
        q.wait_for_function(GOOD + ' === 3', timeout=20000)
        ok('  and good the next time', True)

        # undo
        names = 'state.files.map((f) => f.name).join()'
        before = h.evaluate(names)
        uids = h.evaluate('state.files.map((f) => f.uid)')
        for u in uids[1:3]:
            h.evaluate('(u) => Main.onRemoveFile(u)', u)
        r.wait_for_function('state.rx.files.filter((f) => !f.own && !f.gone).length === %d' % (len(uids) - 2), timeout=5000)
        ok('removed for everyone', '2 items removed' in h.inner_text('#undo-bar'))
        h.click('#btn-undo-remove')
        r.wait_for_function('state.rx.files.filter((f) => !f.own && !f.gone).length === %d' % len(uids), timeout=5000)
        ok('  and put back in place', h.evaluate(names) == before and h.is_hidden('#undo-bar'))
        r.evaluate('Main.onRemoveOffer(state.offers[1].uid)')
        h.wait_for_function('state.guestFiles.length === 1')
        r.click('#btn-undo-remove')
        h.wait_for_function('state.guestFiles.length === 2')
        ok('  guests too', True)
        h.evaluate('(u) => Main.onRemoveFile(u)', uids[0])
        h.mouse.move(5, 5)
        h.wait_for_timeout(8500)
        ok('  only for a few seconds', h.is_hidden('#undo-bar'))
        r.evaluate('Main.onRemoveOffer(state.offers[1].uid)')
        r.evaluate('Main.onClickLeave()')
        ok('  not after leaving', r.is_hidden('#undo-bar') and r.evaluate('removed.length') == 0)

        # shortcuts of the app icon
        with open(os.path.join(APP, 'manifest.json')) as f:
            made = json.load(f)['shortcuts']
        for x, screen in zip(made, ('drop', 'pick', 'settings')):
            g = lab.page('', query='?' + x['url'].split('?')[1], settle=700)
            there = os.path.exists(os.path.join(APP, x['icons'][0]['src'].split('?')[0]))
            ok('shortcut: ' + x['name'], g.evaluate('currentScreen()') == screen and g.is_hidden('#intro') and '?' not in g.url and there)
        for name, seen in (('scan', "currentScreen() === 'pick' && !$('scan-overlay').hidden"), ('camera', "currentScreen() === 'drop' && !$('camera-overlay').hidden"),
                           ('trusted', "!$('settings-trusted').hidden"), ('history', "!$('settings-history').hidden"), ('nonsense', "currentScreen() === 'home'")):
            g = lab.page('', query='?go=' + name, settle=900)
            ok('  ' + name, g.evaluate(seen) and '?' not in g.url)

        # what is in that menu
        phone = lab.context(sw='allow', user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36')
        lab.page('', phone, settle=3000).close()
        g = lab.page('', phone)
        menu = "fetch('manifest.json?v=' + VERSION).then((r) => r.json()).then((m) => m.shortcuts.map((s) => s.url.split('=')[1]).join())"
        ok('the usual menu', g.evaluate(menu) == 'drop,pick,settings')
        g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('iconmenu')")
        unfold(g)
        row = g.locator('.icon-menu-row', has_text='Scan QR code')
        row.locator('.switch').click()
        ok('  a phone shows three', 'Not shown' in row.inner_text() and g.is_visible('#icon-menu-phone'))
        for _ in range(3):
            row.locator('button').click()
        g.locator('.icon-menu-row', has_text='Settings').locator('.switch').click()
        g.wait_for_timeout(300)
        ok('  chosen on this device', g.evaluate(menu) == 'scan,drop,pick' and row.locator('button').is_disabled())
        g.reload()
        g.wait_for_timeout(2000)
        seen = json.loads(phone.new_cdp_session(g).send('Page.getAppManifest')['data'])
        ok('  also the next time, as the browser sees it', [x['name'] for x in seen['shortcuts']] == ['Scan QR code', 'Drop files', 'Pick up files'] and len(seen['icons']) == 3)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
