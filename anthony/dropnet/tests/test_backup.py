"""Backup to a file, restore, and sync between own devices."""
import json, sys
from common import *
from test_home import know, row, ONLINE, TOAST


def save(g, *off):
    g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
    g.click('#btn-backup')
    for x in off:
        g.locator('#backup-parts input[value=%s]' % x).click()
    with g.expect_download() as d:
        g.click('#btn-backup-yes')
    path = os.path.join(WORK, 'backup-%d.json' % len(g.context.pages) + str(time.time()))
    d.value.save_as(path)
    return path, d.value.suggested_filename


def main():
    with Lab() as lab:
        ok = lab.check
        h, m = lab.page('Computer'), lab.page('Phone')
        for g, n in ((h, 'Anthony'), (m, 'Mum')):
            g.evaluate('(n) => Main.onChangeProfileName(n)', n)
        know(h, 'Anthony', m, 'Mum')
        h.wait_for_function(ONLINE, arg='Mum', timeout=45000)
        h.wait_for_function('trustedPairs()[0].inbox', timeout=20000)
        h.evaluate("""() => { Object.assign(state.settings, { theme: 'dark', accent: 'blue', wallpaper: 'ocean', autoJoin: false }); state.settings.shortcuts.drop = 'X'; saveSettings(); applySettings();
          changePerson(readPeople()[0].id, { pin: true, face: { k: 'emoji', v: '🌻' } }); const k = addPerson('Kim');
          writeList(GROUPS_KEY, [{ id: 'g1', name: 'Family', people: [readPeople()[0].id, k.id] }]);
          addHistory('out', 'photo.jpg', 1234, 'Mum'); pushDm(readPeople()[0].id, { id: 'c1', text: 'secret chat', at: Date.now(), mine: true, sent: true }); }""")
        path, name = save(h)
        ok('file has a clear name: ' + name, name.startswith('DropNet backup 20') and name.endswith('.json'))
        raw = open(path, encoding='utf8').read()
        data = json.loads(raw)
        ok('chats are left out unless chosen', 'chats' not in data['parts'] and 'secret chat' not in raw)
        ok('no keys, addresses or device name setting', not any(x in raw for x in h.evaluate('[...trustedPairs().flatMap((p) => [p.key, p.inbox]), myInbox()]')) and 'deviceName' not in raw)
        h.click('#btn-backup')
        h.locator('#backup-parts input[value=chats]').click()
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/backup1.png')
        while h.locator('#backup-parts input:checked').count():
            h.locator('#backup-parts input:checked').first.click()
        ok('nothing chosen, nothing to save', h.is_disabled('#btn-backup-yes'))
        h.keyboard.press('Escape')
        full, _ = save(h, 'chats')
        ok('chats when chosen', 'secret chat' in open(full, encoding='utf8').read())

        # a new device: Mum is already known here under another number
        t = lab.page('Tablet')
        t.evaluate("addPerson('mum'); addPerson('Only here'); Main.onClickSettings(); Main.onClickSettingsTab('general')")
        t.set_input_files('#backup-input', full)
        t.wait_for_selector('#backup-overlay.open')
        ok('says where it is from', t.inner_text('#backup-title') == 'Restore from Computer' and t.is_visible('#backup-how'))
        t.wait_for_timeout(500)
        t.screenshot(path=WORK + '/backup2.png')
        t.locator('#backup-parts input[value=history]').click()
        t.click('#btn-backup-yes')
        t.wait_for_selector('#ask-overlay.open')
        ok('settings are back', t.evaluate("state.settings.theme === 'dark' && state.settings.wallpaper === 'ocean' && state.settings.shortcuts.drop === 'X' && state.settings.autoJoin === false && document.documentElement.dataset.scheme === 'dark'"))
        ok('profile too, but not the device name', t.evaluate("state.settings.profileName === 'Anthony' && myDevice() === 'Tablet'"))
        ok('people are added, the same one only once', t.evaluate("readPeople().map((p) => p.name).sort().join()") == 'Kim,Only here,mum' and t.evaluate("readPeople().find((p) => p.name === 'mum').pin"))
        ok('groups find their people', t.evaluate("readGroups()[0].people.every((id) => personOf(id)) && readGroups()[0].people.length") == 2)
        ok('chat belongs to her', t.evaluate("dmLog(readPeople().find((p) => p.name === 'mum').id).map((x) => x.text).join()") == 'secret chat')
        ok('what was not chosen stays out', t.evaluate('readHistory().length') == 0)
        ok('nobody is trusted yet', t.evaluate('trustedPairs().length') == 0)
        ok('asks about trusted people', t.inner_text('#ask-title') == 'Carry over your trusted people too?')
        t.click('#btn-ask-no')
        t.wait_for_timeout(1500)
        ok('No means no', t.evaluate('trustedPairs().length === 0 && readInvites().length === 0') and h.is_hidden('#sync-overlay'))

        # yes: refused, then approved
        def ask(g):
            g.set_input_files('#backup-input', full)
            g.click('#btn-backup-yes')
            g.wait_for_selector('#ask-overlay.open')
            g.click('#btn-ask-yes')
            h.wait_for_selector('#sync-pin:not([hidden])', timeout=45000)
            g.wait_for_selector('#sync-pin:not([hidden])', timeout=45000)
        ask(t)
        ok('both show the same PIN: ' + h.inner_text('#sync-pin'), h.inner_text('#sync-pin') == t.inner_text('#sync-pin') and len(h.inner_text('#sync-pin')) == 7)
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/backup3.png')
        t.screenshot(path=WORK + '/backup4.png')
        h.click('#btn-sync-no')
        t.wait_for_function(TOAST, arg='did not approve', timeout=10000)
        ok('refused: nothing is carried over', t.evaluate('trustedPairs().length') == 0 and h.evaluate('trustedPairs().length') == 1 and t.is_hidden('#sync-overlay'))
        ask(t)
        h.click('#btn-sync-yes')
        t.wait_for_timeout(1500)
        ok('approving there is not enough', t.evaluate('trustedPairs().length') == 0 and h.evaluate('trustedPairs().length') == 1)
        t.click('#btn-sync-yes')
        t.wait_for_function("trustedPairs().some((p) => p.person === 'me')", timeout=15000)
        t.wait_for_function("trustedPairs().some((p) => p.person !== 'me')", timeout=30000)
        ok('people come along, joined to the restored ones', t.evaluate("readPeople().length === 3 && personOf(trustedPairs().find((p) => p.person !== 'me').person).name") == 'mum')
        t.wait_for_function(ONLINE, arg='mum', timeout=60000)
        ok('the new device reaches her', True)
        ok('with keys of its own', not set(t.evaluate('trustedPairs().map((p) => p.key)')) & {h.evaluate("trustedPairs().find((p) => p.person !== 'me').key")})
        ok('the ticket can be used for one more device', h.evaluate('readInvites().filter((x) => x.ticket).length') == 1)

        # a thief with the file alone
        x = lab.page('Thief')
        x.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
        ask(x)
        x.click('#btn-sync-yes')
        x.wait_for_timeout(1000)
        ok('the file alone gives nothing', x.evaluate('trustedPairs().length') == 0)
        h.click('#btn-sync-no')
        x.wait_for_function(TOAST, arg='did not approve', timeout=10000)

        # straight to my other device
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
        h.wait_for_selector('.sync-to', timeout=45000)
        h.evaluate("Main.onClickSetting('theme', 'light')")
        h.locator('.sync-to').click()
        for v in ('people', 'history'):
            h.locator('#backup-parts input[value=%s]' % v).click()
        h.click('#btn-backup-yes')
        t.wait_for_selector('#ask-overlay.open', timeout=15000)
        ok('Sync asks on the other device', t.inner_text('#ask-title') == 'Computer wants to sync with this device')
        t.click('#btn-ask-yes')
        t.click('#btn-backup-yes')
        t.wait_for_function("state.settings.theme === 'light'")
        t.wait_for_timeout(800)
        ok('  and takes it over, without more questions', t.is_hidden('#ask-overlay'))
        m.evaluate("""(b) => bestLink(trustedPairs()[0].id).conn.send({ t: 'sync', backup: b })""", data)
        h.wait_for_timeout(1500)
        ok('someone else cannot sync to me', h.is_hidden('#ask-overlay'))

        # replace
        t.evaluate("addHistory('in', 'old.txt', 5, 'x')")
        t.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
        t.set_input_files('#backup-input', full)
        t.click('#backup-replace')
        t.click('#btn-backup-yes')
        t.wait_for_function('readHistory().length === 1')
        ok('Replace: only what the file has', t.evaluate("readHistory()[0].name") == 'photo.jpg' and t.evaluate("readPeople().map((p) => p.name).sort().join()") == 'Kim,Mum')
        ok('  connected people stay connected', t.evaluate("trustedPairs().filter((p) => personOf(p.person)).length") == 2)
        if t.is_visible('#ask-overlay'):
            t.click('#btn-ask-no')

        # files that are not right
        def bad(content):
            p = os.path.join(WORK, 'bad.json')
            with open(p, 'w', encoding='utf8') as f:
                f.write(content)
            t.set_input_files('#backup-input', p)
        bad('hello')
        t.wait_for_function(TOAST, arg='not a DropNet backup')
        bad(json.dumps({**data, 'format': 99}))
        t.wait_for_function(TOAST, arg='newer version')
        ok('other files are refused', t.is_hidden('#backup-overlay'))
        evil = t.evaluate("""(b) => cleanBackup({ ...b, from: { a: 1 }, ticket: 'x', parts: { settings: { theme: '"><img onerror=1>', findable: 'yes', evil: 1, accent: 'red', deviceName: 'Hacked' }, wallpaper: 'data:image/png;base64,AA") , url(http://x', people: [{ id: 'me', name: 'x' }, { id: '<b>', name: 'y' }, null, { id: 'ok', name: 'Fine', face: { k: 'photo', data: 'javascript:1' } }], history: [{ name: 5 }, 7], chats: 'no' } })""", data)
        ok('harmful contents are dropped', evil['parts']['settings'] == {'accent': 'red'} and 'wallpaper' not in evil['parts'] and [p['name'] for p in evil['parts']['people']] == ['Fine'] and evil['parts']['people'][0]['face'] is None and evil['parts']['history'] == [] and evil['ticket'] == '')
        for g in (h, t):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
