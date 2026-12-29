"""Profiles, people and groups."""
import sys
from common import *

PIC = """async () => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 900, 600); x.fillStyle = '#fc3'; x.arc(450, 300, 200, 0, 7); x.fill();
  return [...new Uint8Array(await (await new Promise((r) => c.toBlob(r))).arrayBuffer())]; }"""


def trust(lab, h, g, person=None):
    """g joins h's room; both trust each other."""
    g.evaluate('Main.onClickPick()')
    g.fill('#code-input', h.evaluate('state.code'))
    g.click('#btn-join')
    h.wait_for_selector('#join-request-overlay.open', timeout=20000)
    h.wait_for_timeout(400)
    h.locator('#join-trust').click()
    h.wait_for_selector('#join-person-row:not([hidden])')
    if person is not None:
        h.select_option('#join-person', label=person)
    h.click('#btn-join-accept')
    g.wait_for_selector('#trust-offer:not([hidden])', timeout=15000)
    g.wait_for_timeout(300)
    g.locator('#trust-offer .btn.filled').click()
    g.wait_for_timeout(300)


def main():
    a = make('a.bin', 3_000_001)
    pic = os.path.join(WORK, 'face.png')
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Computer')
        with open(pic, 'wb') as f:
            f.write(bytes(h.evaluate(PIC)))
        # own profile
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('people')")
        ok('without a name the device name counts', h.evaluate('myName()') == 'Computer' and h.get_attribute('#profile-name', 'placeholder') == 'Computer')
        h.fill('#profile-name', 'Anthony')
        h.locator('#profile-name').blur()
        h.click('#btn-my-face')
        h.wait_for_timeout(400)
        h.screenshot(path=WORK + '/people-face.png')
        h.set_input_files('#face-input', pic)
        h.wait_for_selector('#face-preview img')
        h.click('#face-overlay .btn.filled')
        ok('photo becomes a small square', h.evaluate("(async () => { const i = new Image(); i.src = state.settings.face.data; await i.decode(); return i.width === 96 && i.height === 96 && state.settings.face.data.length < 16000; })()"))
        ok('  shown in Settings', h.locator('#btn-my-face img').count() == 1)
        h.evaluate('Main.onClickHome(); Main.onClickDrop()')
        h.set_input_files('#file-input', a)
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')

        m = lab.page("Mum's phone")
        m.evaluate("state.settings.profileName = 'Helen'; state.settings.face = { k: 'emoji', v: '🌻' }; saveSettings()")
        m.evaluate('Main.onClickPick()')
        ok('join screen shows the chosen name', m.input_value('#name-input') == 'Helen')
        m.fill('#code-input', h.evaluate('state.code'))
        m.click('#btn-join')
        h.wait_for_selector('#join-request-overlay.open')
        h.wait_for_function("document.querySelector('#join-request-icon .face')")
        ok('the request shows name and picture', h.inner_text('#join-request-name') == 'Helen' and h.is_hidden('#join-person-row'))
        h.locator('#join-trust').click()
        ok('trusting asks whose device it is', h.is_visible('#join-person-row') and h.input_value('#join-person') == 'new')
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/people-join.png')
        h.click('#btn-join-accept')
        m.wait_for_selector('#trust-offer:not([hidden])')
        ok("the sender's name and picture arrive", 'Anthony' in m.inner_text('#trust-offer-text') and m.evaluate("state.faces.get(HOST_ID).k === 'photo'"))
        m.locator('#trust-offer .btn.filled').click()
        ok('both have become a person', h.evaluate('readPeople().map((p) => p.name).join()') == 'Helen' and m.evaluate('readPeople().map((p) => p.name).join()') == 'Anthony')

        # our own name for her, never told to anyone
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('people')")
        box = h.locator('#people-list [data-person] input').first
        box.fill('Mum')
        box.blur()
        t = lab.page('Tablet')
        h.evaluate('Main.onClickBack()')
        t.evaluate("state.settings.face = { k: 'color', hue: 320 }; saveSettings()")
        lab.join(h, t)
        ok('our name is shown here', h.evaluate("[...document.querySelectorAll('.live-device-pill')].map((x) => x.innerText.trim()).join()") == 'Mum,Tablet')
        ok('  others only see her own', t.evaluate('state.rx.people.map((p) => p.name).sort().join()') == 'Anthony,Helen')
        ok('  the trusted one is marked', h.locator('.live-device-pill .trust-mark').count() == 1)
        t.wait_for_function('state.faces.size >= 2', timeout=8000)
        ok("guests get each other's picture", t.evaluate("[...state.faces.values()].map((f) => f && f.k).sort().join()") == 'emoji,photo')
        for g in (h, t, m):
            g.evaluate('Main.onClickChat()')
        m.fill('#chat-input', 'Hello!')
        m.click('#btn-chat-send')
        for g in (h, t):
            g.wait_for_function('state.chat.length === 1')
        h.fill('#chat-input', 'Hi')
        h.click('#btn-chat-send')
        m.wait_for_function('state.chat.length === 2')
        t.wait_for_function('state.chat.length === 2')
        ok('chat: Mum here, Helen there', h.inner_text('.chat-head b').strip() == 'Mum' and t.locator('.chat-head b').first.inner_text().strip() == 'Helen')
        ok('  with pictures', t.locator('.chat-head .face').count() == 2 and t.locator('.chat-head .face img').count() == 1)
        t.wait_for_timeout(4000)
        t.screenshot(path=WORK + '/people-chat.png')
        # a change of name while in the room
        t.evaluate("Main.onChangeProfileName('Kim')")
        m.wait_for_function("state.rx.people.some((p) => p.name === 'Kim')")
        ok('a new name arrives at once', h.evaluate("[...state.devices.values()].join()") == 'Helen,Kim')
        h.evaluate("Main.onClickDrop && showScreen('drop')")
        m.evaluate("showScreen('browse')")
        m.locator('#rx-file-list .file-btn').click()
        downloads(m, 1)
        h.wait_for_function('readHistory().length === 1')
        ok('history uses our name', h.evaluate('readHistory()[0].who') == 'Mum' and m.evaluate('readHistory()[0].who') == 'Anthony')

        # a second device of hers with the same name
        l = lab.page("Mum's laptop")
        l.evaluate("state.settings.profileName = 'Helen'; saveSettings()")
        trust(lab, h, l, 'Mum')
        ok('two devices with one name can be told apart', h.evaluate("[...state.devices.values()].join()") == "Helen,Kim,Helen (Mum's laptop)")
        ok('  here they are Mum with the device', h.evaluate("[...document.querySelectorAll('.live-device-pill')].map((x) => x.innerText.trim()).join()") == "Mum · Mum's phone,Kim,Mum · Mum's laptop")
        # someone else who calls himself Helen does not become Mum
        x = lab.page('Stranger')
        x.evaluate("state.settings.profileName = 'Anthony'; saveSettings()")
        trust(lab, h, x)
        ok('the same name does not make the same person', h.evaluate('readPeople().map((p) => p.name).sort().join()') == 'Anthony,Mum' and h.evaluate("trustedPairs().filter((p) => p.person === readPeople().find((q) => q.name === 'Mum').id).length") == 2)

        # sending to a person with two devices, and to a group
        for g in (m, l, x, t):
            g.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome(); Main.onClickDrop()')
        h.wait_for_function("document.querySelectorAll('.nearby-person').length === 1 && document.querySelectorAll('.nearby-device').length === 1", timeout=45000)
        ok('Send to shows people: ' + h.inner_text('#nearby-list').replace('\n', ' | '), True)
        h.click('.nearby-person')
        ok('  two devices to choose from', h.locator('.nearby-choice').count() == 2 and h.get_attribute('.nearby-person', 'aria-expanded') == 'true')
        h.wait_for_timeout(400)
        h.locator('#nearby').scroll_into_view_if_needed()
        h.screenshot(path=WORK + '/people-send.png')
        h.locator('.nearby-choice', has_text='laptop').click()
        l.wait_for_function('!!state.rx.token', timeout=20000)
        ok('only the chosen one is asked', m.evaluate('!state.rx.token && !nearby.invite'))
        l.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('people')")
        h.click('#btn-add-group')
        h.locator('#group-list input').fill('Family')
        h.locator('#group-list input').blur()
        for i in range(2):
            h.locator('#group-list .chip').nth(i).click()
        ok('group with two people', h.evaluate('readGroups()[0].name === "Family" && readGroups()[0].people.length === 2'))
        h.wait_for_timeout(600)
        h.screenshot(path=WORK + '/people-tab.png', full_page=True)
        h.evaluate('Main.onClickHome(); Main.onClickDrop()')
        h.wait_for_function("document.querySelectorAll('.nearby-group').length === 1 && onlineTrusted().length === 3", timeout=45000)
        h.click('.nearby-group')
        l.wait_for_function('!!state.rx.token', timeout=20000)
        x.wait_for_function('!!state.rx.token', timeout=20000)
        ok('the group gets it, each on one device', m.evaluate('!state.rx.token') and h.evaluate('state.devices.size') == 2)
        # Me
        for g in (l, x):
            g.evaluate('Main.onClickHome()')
        h.evaluate("Main.onClickStop(); Main.onClickHome(); Main.onClickSettings(); Main.onClickSettingsTab('people')")
        h.locator('#trusted-list .trusted-row').nth(2).locator('select').select_option('me')
        ok('a device can be mine', h.evaluate("trustedPairs().filter((p) => p.person === 'me').length === 1") and 'Me' in h.inner_text('#people-list'))
        h.locator('#people-list .person-pin').first.click()
        ok('favorites', h.evaluate('sortedPeople()[0].pin') and h.locator('#people-list .person-pin').first.get_attribute('aria-pressed') == 'true')
        h.evaluate("removePerson(readPeople().find((p) => p.name === 'Mum').id)")
        ok('removing a person keeps the devices', h.evaluate('trustedPairs().length === 3 && trustedPairs().filter((p) => !p.person).length === 2 && readGroups()[0].people.length === 1'))
        ok('odd pictures are refused', h.evaluate("""[{ k: 'photo', data: 'javascript:alert(1)' }, { k: 'emoji', v: '<b>' }, { k: 'color', hue: 'red' }, { k: 'x' }, 'x', { k: 'photo', data: 'data:image/jpeg;base64,' + 'A'.repeat(20000) }].every((f) => cleanFace(f) === null)"""))
        h.evaluate('Main.onClickResetSettings()')
        ok('Reset settings keeps who you are', h.evaluate("state.settings.profileName === 'Anthony' && state.settings.face.k === 'photo'"))
        for g in (h, l, t):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
