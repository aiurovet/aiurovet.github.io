"""Questions before closing, before mobile data and before a full disk, and files opened with DropNet."""
import json

from common import *

CELLULAR = "Object.defineProperty(navigator, 'connection', { value: { type: 'cellular', addEventListener() {} }, configurable: true });"
LAUNCH = """Object.defineProperty(window, 'launchQueue', { configurable: true, value: { setConsumer(f) { window.launch = (url, files) => f({ targetURL: url && new URL(url, location.href).href,
  files: (files || []).map((n) => ({ getFile: async () => new File(['hello'], n, { type: 'text/plain' }) })) }); } } });"""


def main():
    with Lab() as lab:
        ok = lab.check
        files = [make('holiday %d.bin' % i, 30 * MB) for i in range(3)]
        h = lab.host(files, name='PC')
        phone = lab.context()
        phone.add_init_script(CELLULAR)
        r = lab.page('Phone', phone)
        lab.join(h, r)

        # closing
        asked = []
        for g in (h, r):
            g.on('dialog', lambda d: (asked.append(d.type), d.dismiss()))
        r.click('#app-bar-title')
        r.evaluate("window.here = 1; setTimeout(() => location.reload())")
        r.wait_for_timeout(1500)
        ok('nothing going on: closes without a question', not asked and r.evaluate('!window.here'))
        h.wait_for_function('!!state.activeJoinRequest', timeout=30000)
        h.wait_for_timeout(300)
        h.evaluate('Main.onAcceptJoin()')
        h.wait_for_timeout(600)
        h.click('#room-bar')
        h.evaluate("window.here = 1; setTimeout(() => location.reload())")
        h.wait_for_timeout(1000)
        ok('a room is open: asks', asked == ['beforeunload'] and h.evaluate('window.here === 1 && state.live'))
        r.wait_for_function('state.rx.files.length === 3', timeout=20000)

        # mobile data
        r.evaluate('Main.onSaveFile(state.rx.files[0].uid)')
        r.wait_for_function('state.rx.saves.size === 1', timeout=30000)
        ok('30 MB of mobile data: no question', r.is_hidden('#ask-overlay'))
        r.evaluate('Main.onClickPickUpAll()')
        r.wait_for_selector('#ask-overlay.open')
        ok('60 MB: asks', '60.0 MB' in r.inner_text('#ask-text'))
        r.click('#btn-ask-no')
        ok('  no: nothing comes', r.evaluate('!state.rx.queue.length && state.rx.waiting === null && !state.rx.active'))
        r.evaluate('Main.onClickPickUpAll()')
        r.click('#btn-ask-yes')
        r.wait_for_function('state.rx.saves.size === 3', timeout=30000)
        ok('  yes: everything', r.is_hidden('#ask-overlay'))
        r.evaluate('dataAgreed = false')
        r.set_input_files('#file-input', files)
        r.wait_for_selector('#ask-overlay.open')
        r.click('#btn-ask-extra')
        h.wait_for_function('state.guestFiles.length === 3')
        r.evaluate('dataAgreed = false')
        ok('  not again', r.evaluate('state.settings.dataWarning === false && !mustAskData(9e9)'))
        r.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
        unfold(r)
        r.click('#data-row .switch')
        ok('  until it is turned on again', r.evaluate('mustAskData(9e9)'))
        ok('  no such switch where nobody can tell', h.locator('#data-row').count() == 1 or h.evaluate("renderSettings(), !$('data-row')"))

        # space
        q = lab.page('Tablet')
        lab.join(h, q)
        ok('there is room', q.evaluate('freeIfShort(200 * 1048576)') is None and q.evaluate("mayFillDisk({ size: 100, name: 'a' })"))
        q.evaluate("window.fits = fitsOnDisk; fitsOnDisk = async (root, size) => size < 70 * 1048576; 0")
        big = make('film.bin', 90 * MB)
        h.set_input_files('#file-input', [big])
        q.wait_for_function("state.rx.files.some((f) => f.name === 'film.bin')")
        u = uid(q, 'film.bin')
        q.evaluate('(u) => { Main.onSaveFile(u); Main.onSaveFile(state.rx.files[0].uid); }', u)
        q.wait_for_selector('#ask-overlay.open')
        ok('not enough room: ' + q.inner_text('#ask-text'), '180 MB' in q.inner_text('#ask-text') and '7' in q.inner_text('#ask-text').split('about')[-1])
        q.click('#btn-ask-no')
        q.wait_for_function('state.rx.saves.size === 1', timeout=30000)
        ok('  no: the next one still comes', q.evaluate('(u) => !state.rx.saves.has(u)', u))
        q.evaluate('(u) => Main.onSaveFile(u)', u)
        q.click('#btn-ask-yes')
        q.wait_for_function('(u) => state.rx.saves.has(u)', arg=u, timeout=40000)
        ok('  try anyway', sha(big) in downloads(q, 2))
        q.evaluate('(u) => { state.rx.saves.delete(u); Main.onSaveFile(u); }', u)
        q.wait_for_selector('#ask-overlay.open')
        q.evaluate('Main.onClickLeave()')
        q.click('#btn-ask-yes')
        q.wait_for_timeout(500)
        ok('  leaving while it asks', q.evaluate('!state.rx.checking && !state.rx.queue.length'))
        q.evaluate('fitsOnDisk = fits; 0')
        ok('  nothing left behind', q.evaluate("(async () => { for await (const k of (await navigator.storage.getDirectory()).keys()) if (k === 'dropnet-probe') return false; return true; })()"))

        # opened by the computer
        ctx = lab.context()
        ctx.add_init_script(LAUNCH)
        g = lab.page('', ctx, query='?go=drop')
        g.evaluate("launch('index.html?go=drop'.replace('index', '/index'), ['a.txt', 'b.txt'])")
        g.wait_for_function('state.files.length === 2')
        ok('opened with DropNet', g.evaluate("currentScreen() === 'drop' && state.files.map((f) => f.name).join() === 'a.txt,b.txt'"))
        g.evaluate('Main.onClickGoLive()')
        g.wait_for_function('state.live')
        g.evaluate("window.here = 1; Main.onClickSettings(); launch('/index.html?go=drop', ['c.txt'])")
        g.wait_for_function('state.files.length === 3')
        ok('  into the room that is open', g.evaluate("window.here === 1 && state.live && currentScreen() === 'drop'"))
        g.evaluate("launch('/index.html?go=history')")
        g.wait_for_timeout(200)
        ok('  another address does not close it either', g.evaluate("window.here === 1 && state.live && !$('settings-history').hidden"))
        g.evaluate("launch('/index.html?go=pick')")
        g.wait_for_timeout(200)
        ok('  nor does Pick up files', g.evaluate("state.live && currentScreen() === 'drop' && state.role === 'drop'"))
        with open(os.path.join(APP, 'manifest.json')) as f:
            types = json.load(f)['file_handlers'][0]['accept']
        ok('%d kinds of files' % sum(map(len, types.values())), all(e[0] == '.' for x in types.values() for e in x))

        # what the browser makes of it
        for agent, there in ((None, True), ('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36', False)):
            c = lab.context(sw='allow', **({'user_agent': agent} if agent else {}))
            lab.page('', c, settle=3000).close()
            p = lab.page('', c)
            seen = c.new_cdp_session(p).send('Page.getAppManifest')
            ok('manifest %s' % ('on a phone' if agent else 'on a computer'), not seen['errors'] and ('launch_handler' in json.loads(seen['data'])) == there)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
