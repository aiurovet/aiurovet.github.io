"""Backup to a file, and restore."""
import json, sys
from common import *

TOAST = "(x) => document.getElementById('toast').textContent.includes(x)"


def save(g):
    g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
    unfold(g)
    g.click('#btn-backup')
    with g.expect_download() as d:
        g.click('#btn-backup-yes')
    path = os.path.join(WORK, 'backup-' + str(time.time()))
    d.value.save_as(path)
    return path, d.value.suggested_filename


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Computer')
        h.evaluate("""() => { Object.assign(state.settings, { theme: 'dark', accent: 'blue', wallpaper: 'ocean', autoJoin: false }); state.settings.shortcuts.drop = 'X'; saveSettings(); applySettings();
          savePairs([{ id: 'p', key: 'ab'.repeat(24), name: 'Phone', label: 'Mum', at: 1, admit: true, inbox: 'dropnet-in-x' }]); addHistory('out', 'photo.jpg', 1234, 'Bob'); }""")
        path, name = save(h)
        ok('file has a clear name: ' + name, name.startswith('DropNet backup 20') and name.endswith('.json'))
        raw = open(path, encoding='utf8').read()
        data = json.loads(raw)
        ok('settings and history only', sorted(data['parts']) == ['history', 'settings'])
        ok('no trusted devices, keys or addresses', not any(x in raw for x in ('ab' * 24, 'dropnet-in-', 'Mum', 'deviceName', h.evaluate('myInbox()'))))
        unfold(h)
        h.click('#btn-backup')
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/backup1.png')
        while h.locator('#backup-parts input:checked').count():
            h.locator('#backup-parts input:checked').first.click()
        ok('nothing chosen, nothing to save', h.is_disabled('#btn-backup-yes'))
        h.keyboard.press('Escape')

        t = lab.page('Tablet')
        t.evaluate("addHistory('in', 'old.txt', 5, 'x'); Main.onClickSettings(); Main.onClickSettingsTab('general')")
        t.set_input_files('#backup-input', path)
        t.wait_for_selector('#backup-overlay.open')
        ok('says where it is from', t.inner_text('#backup-title') == 'Restore from Computer' and t.is_visible('#backup-how'))
        t.click('#btn-backup-yes')
        t.wait_for_function(TOAST, arg='Restored')
        ok('settings are back', t.evaluate("state.settings.theme === 'dark' && state.settings.wallpaper === 'ocean' && state.settings.shortcuts.drop === 'X' && state.settings.autoJoin === false"))
        ok('but not the name of the device', t.evaluate('state.settings.deviceName') == 'Tablet')
        ok('history is added', t.evaluate('readHistory().length') == 2)
        t.set_input_files('#backup-input', path)
        t.click('#backup-replace')
        t.click('#btn-backup-yes')
        t.wait_for_function('readHistory().length === 1')
        ok('Replace: only what the file has', t.evaluate("readHistory()[0].name") == 'photo.jpg')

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
        # one from 0.2.90, with people in it, and one with harmful contents
        bad(json.dumps({**data, 'version': '0.2.90', 'ticket': 'ab' * 24, 'parts': {**data['parts'], 'people': [{'id': 'a', 'name': 'Kim'}], 'groups': [], 'chats': [], 'profile': {'name': 'A'}}}))
        t.wait_for_selector('#backup-overlay.open')
        ok('a file of 0.2.90 still works', t.locator('#backup-parts input').count() == 2)
        t.evaluate('closeBackup()')
        evil = t.evaluate("""(b) => cleanBackup({ ...b, from: { a: 1 }, parts: { settings: { theme: '"><img onerror=1>', findable: 'yes', evil: 1, accent: 'red', deviceName: 'Hacked' }, wallpaper: 'data:image/png;base64,AA") , url(http://x', history: [{ name: 'x', at: 'y' }] } })""", data)
        ok('harmful contents are dropped', evil['parts']['settings'] == {'accent': 'red'} and 'wallpaper' not in evil['parts'] and evil['parts']['history'] == [])
        for g in (h, t):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
