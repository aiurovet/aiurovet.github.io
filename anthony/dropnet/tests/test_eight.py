"""News of an update, several recipients, notes, Wi-Fi, the last room, progress in the title and the summary."""
import json

from common import *

UID = "(n) => [...state.files, ...state.rx.files].find((f) => f.name === n).uid"
SEEN = "state.rx.files.map((f) => f.name).sort().join()"
HAS = '(n) => state.rx.files.some((f) => f.name === n)'
HAS_NOT = '(n) => !state.rx.files.some((f) => f.name === n)'


def options(g, lst, name):
    row = g.locator(f'{lst} .file-row', has_text=name)
    if row.locator('.file-more').get_attribute('aria-expanded') != 'true':
        row.locator('.file-more').click()
    return row


def news(g, version, notes, wait=1500):
    """Pretends that this version is on the server."""
    g.context.route('**/version.json*', lambda r: r.fulfill(json={'version': version, 'news': notes}))
    g.evaluate('news.at = -Infinity; lookForUpdate()')
    g.wait_for_timeout(wait)


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        ok('nothing new, no bar', h.is_hidden('#update-bar'))
        real = json.load(open(os.path.join(APP, 'version.json')))
        ok('version.json has the notes', real['version'] == h.evaluate('VERSION') == real['news'][0][0] and len(real['news'][0][1]) > 2)
        news(h, '99.1', [['99.1', ['Bold <b>new</b> thing', 5]], ['99.0', ['Older']], ['0.1', ['Ancient']], 'odd'])
        ok('an update is announced', h.is_visible('#update-bar') and '99.1' in h.inner_text('#update-title') and h.is_visible('#btn-update-now'))
        ok('  its list is folded', h.is_hidden('#update-list'))
        h.click('#btn-update-news')
        text = h.inner_text('#update-list')
        ok('  and shows what was missed', 'Bold <b>new</b> thing' in text and 'Older' in text and 'Ancient' not in text)
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make('a.bin', 9000), make('b.bin', 9000)])
        h.wait_for_timeout(1300)
        ok('not while there are files', h.is_hidden('#update-bar'))
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        h.evaluate('Main.onClickSettings()')
        h.wait_for_timeout(1300)
        ok('  nor while a room is open', h.is_hidden('#update-bar'))
        h.evaluate('navHome()')

        # Several recipients
        r, q, z = lab.page('Phone A'), lab.page('Phone B'), lab.page('Phone C')
        for g in (r, q, z):
            lab.join(h, g)
            g.wait_for_function('state.rx.files.length === 2')
        row = options(h, '#drop-file-list', 'a.bin')
        row.locator('.file-to .chip', has_text='Phone A').click()
        q.wait_for_function(HAS_NOT, arg='a.bin')
        row.locator('.file-to .chip', has_text='Phone C').click()
        z.wait_for_function(HAS, arg='a.bin')
        q.wait_for_timeout(300)
        ok('a file for two of three', r.evaluate(SEEN) == z.evaluate(SEEN) == 'a.bin,b.bin' and q.evaluate(SEEN) == 'b.bin')
        ok('  both are named', 'Phone A, Phone C' in row.locator('.file-sub').inner_text())
        ok('  and it says that not all see it', 'Not for everyone' in r.locator('#rx-file-list .file-row', has_text='a.bin').inner_text())
        q.evaluate("(u) => state.rx.conn.send({ t: 'get', uid: u })", h.evaluate(UID, 'a.bin'))
        q.wait_for_timeout(700)
        ok('  asking for it anyway fails', q.evaluate('!state.rx.active'))
        row.locator('.file-to .chip', has_text='Phone A').click()
        r.wait_for_function(HAS_NOT, arg='a.bin')
        row.locator('.file-to .chip', has_text='Phone C').click()
        q.wait_for_timeout(500)
        ok('taking away the last one does not show it to all', q.evaluate(SEEN) == 'b.bin' and z.evaluate(SEEN) == 'a.bin,b.bin')
        q.set_input_files('#file-input', [make('g.bin', 7000)])
        z.wait_for_function(HAS, arg='g.bin')
        mine = options(q, '#rx-file-list', 'g.bin')
        mine.locator('.file-to .chip', has_text='Phone A').click()
        z.wait_for_function(HAS_NOT, arg='g.bin')
        mine.locator('.file-to .chip', has_text='PC').click()
        h.wait_for_function(HAS, arg='g.bin')
        ok('a guest can choose several too', r.evaluate(HAS, 'g.bin') and not z.evaluate(HAS, 'g.bin'))

        # Notes
        note = options(h, '#drop-file-list', 'b.bin').get_by_placeholder('Add a short note')
        note.fill('Print this one <i>please</i>')
        note.press('Enter')
        r.wait_for_selector('#rx-file-list .file-note', timeout=5000)
        ok('a note is under the name', r.inner_text('#rx-file-list .file-note') == 'Print this one <i>please</i>' and h.locator('#drop-file-list .file-note').count() == 1)
        note = options(q, '#rx-file-list', 'g.bin').get_by_placeholder('Add a short note')
        note.fill('From B')
        note.press('Enter')
        h.wait_for_selector('#guest-file-list .file-note', timeout=5000)
        ok('  from a guest too', h.inner_text('#guest-file-list .file-note') == 'From B' and r.locator('.file-note').count() == 2)

        # Wi-Fi
        from_more(h, '#btn-wifi')
        h.wait_for_timeout(400)
        ok('Wi-Fi: nothing without a name', h.is_disabled('#btn-wifi-qr') and h.is_hidden('#wifi-qr-box'))
        h.fill('#wifi-name', 'Caf\u00e9; "1"')
        h.fill('#wifi-password', 'pa:ss,wo\\rd')
        ok('  the password is hidden', h.get_attribute('#wifi-password', 'type') == 'password' and h.is_hidden('#wifi-qr-box'))
        h.click('#btn-wifi-qr')
        read = h.evaluate("""async () => {
          await new Promise((r) => { const s = document.createElement('script'); s.src = 'ux/scripts/vendor/jsqr.min.js'; s.onload = r; document.head.append(s); });
          const c = $('wifi-qr'); const i = c.getContext('2d').getImageData(0, 0, c.width, c.height); return new TextDecoder().decode(new Uint8Array(jsQR(i.data, i.width, i.height).binaryData)); }""")
        ok('  a camera reads it', read == 'WIFI:T:WPA;S:Caf\u00e9\\; \\"1\\";P:pa\\:ss\\,wo\\\\rd;;')
        h.click('#wifi-overlay .btn.outlined')
        ok('  not remembered unless asked', h.evaluate("!JSON.stringify(localStorage).includes('Caf') && $('wifi-password').value === '' && $('wifi-qr').width === 1"))
        from_more(h, '#btn-wifi')
        h.fill('#wifi-name', 'Home')
        h.fill('#wifi-password', 'secret99')
        h.check('#wifi-keep')
        h.keyboard.press('Escape')
        from_more(h, '#btn-wifi')
        ok('  remembered when asked', h.input_value('#wifi-password') == 'secret99' and h.is_hidden('#wifi-qr-box'))
        h.uncheck('#wifi-keep')
        h.click('#wifi-overlay .btn.outlined')
        ok('  and forgotten', h.evaluate("!localStorage.getItem('dropnet-wifi')"))

        # The last room. a.bin is only for Phone C, so it must not come back.
        h.evaluate("state.texts.push({ uid: ++state.uidSeq, text: 'Hello' }); onHostFilesChanged()")
        h.wait_for_timeout(900)
        code = h.evaluate('state.code')
        n = lab.page(ctx=h.context)
        h.close()
        n.evaluate('showScreen("home")')
        n.wait_for_selector('#last-room:not([hidden])', timeout=8000)
        ok('the last room is offered', 'Files: 2' in n.inner_text('#last-room-text'))
        n.click('.last-room-open')
        n.wait_for_function('state.live', timeout=15000)
        ok('  open again, with a new code', n.evaluate('state.code') != code)
        ok('  without what was only for someone', n.evaluate("state.files.map((f) => f.name + '|' + f.note + '|' + f.to).join()") == 'b.bin|Print this one <i>please</i>|' and n.evaluate("state.texts[0].text") == 'Hello')
        ok('  and says so', 'Files to add again: 1' in n.inner_text('#toast'))
        r2 = lab.page('Phone D')
        lab.join(n, r2)
        r2.wait_for_function('state.rx.files.length === 1')
        r2.evaluate("Main.onSaveFile(state.rx.files[0].uid)")
        ok('  its files can be picked up', downloads(r2, 1) == [sha(make('b.bin', 9000))])
        n.evaluate('Main.onChangeRememberRoom(false)')
        n.wait_for_timeout(500)
        ok('switched off: nothing stays', n.evaluate("roomDb('readonly', (f, m) => f.count())") == 0)
        n.evaluate('Main.onClickStop(); Main.onClickHome()')

        # Title and summary
        big = [make('t%02d.bin' % i, 3 * MB) for i in range(12)]
        s = lab.host(big, name='Sender')
        g = lab.page('Getter')
        lab.join(s, g)
        g.wait_for_function('state.rx.files.length === 12')
        for x in (s, g):
            x.evaluate("window.__t = new Set(); setInterval(() => { refreshTitle(); __t.add(document.title); }, 20)")
        g.evaluate('Main.onClickPickUpAll()')
        g.wait_for_selector('#done-card:not([hidden])', timeout=60000)
        shown = [x.evaluate("[...__t].filter((v) => /^\\d+% \u00b7 DropNet$/.test(v)).length") for x in (s, g)]
        ok('progress in the title, on both sides', min(shown) > 2)
        ok('the summary', 'Files: 12' in g.inner_text('#done-files') and '36' in g.inner_text('#done-files') and '/s' in g.inner_text('#done-speed'))
        g.wait_for_timeout(1500)
        s.wait_for_timeout(1500)
        ok('  and the title is back', '%' not in g.title() + s.title())
        g.locator('#done-card .file-x').click()
        ok('  it can be closed', g.is_hidden('#done-card'))

        # After an update
        u = lab.page('Old')
        u.evaluate("localStorage.setItem('dropnet-version', '0.6'); news.kind = ''; noteUpdated()")
        u.wait_for_timeout(1500)
        u.click('#btn-update-news')
        ok('updated: says so once', u.evaluate('VERSION') in u.inner_text('#update-title') and u.is_hidden('#btn-update-now') and '0.7' in u.inner_text('#update-list') and u.evaluate("localStorage.getItem('dropnet-version') === VERSION"))
        u.locator('#update-bar .file-x').click()
        news(u, '99.2', [['99.2', ['x']]])
        u.locator('#update-bar .file-x').click()
        u.evaluate('news.at = -Infinity; lookForUpdate()')
        u.wait_for_timeout(1500)
        ok('closed: not again for that version', u.is_hidden('#update-bar'))
        news(u, '99.3', [['99.3', ['y']]])
        ok('  but for the next one', u.is_visible('#update-bar'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
