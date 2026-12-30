"""The list of trusted devices and people in Settings, names, sharing with one tap, and what is left of 0.2.90."""
import sys
from common import *

ONLINE = "(name) => trustedPairs().some((p) => pairName(p) === name && pairStatus(p) === 'online')"
TOAST = "(x) => document.getElementById('toast').textContent.includes(x)"


def know(a, an, b, bn):
    """Both trusted each other earlier, without having swapped addresses."""
    for g, name in ((a, bn), (b, an)):
        g.evaluate("([key, name]) => { savePairs([...trustedPairs(), { id: secureToken(), key, name, at: Date.now(), admit: true }]); startNearby(); }", [(an + bn).encode().hex().ljust(48, 'a')[:48], name])


def row(g, name):
    return g.locator('#trusted-list .person-row', has_text=name)


def trusted(*pages):
    for g in pages:
        g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('trusted')")


def main():
    a = make('a.bin', 3_000_001)
    with Lab() as lab:
        ok = lab.check
        h, m = lab.page('Computer'), lab.page('Phone')
        ok('not on the home screen', h.is_hidden('#trusted-list') and h.is_hidden('#trusted-empty') and h.locator('#screen-home .card:visible').count() == 2)
        trusted(h)
        ok('empty at first, and says what to do', h.is_visible('#trusted-empty') and 'Show QR code' in h.inner_text('#trusted-empty'))
        ok('nothing about people is left', not any(x in h.inner_text('body') for x in ('Invite', 'Your profile', 'Group', 'clipboard card')) and h.evaluate("['call-bar', 'person-overlay', 'home-me', 'clip-card', 'dm-actions', 'video-stage'].every((x) => !$(x))"))

        # the switch when someone joins
        h = lab.host([a], name='Computer')
        lab.join(h, m, accept=False)
        h.wait_for_selector('#join-request-overlay.open', timeout=20000)
        ok('the switch is there and off', h.is_visible('#join-trust') and not h.is_checked('#join-trust-check'))
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/trusted1.png')
        h.locator('#join-trust .switch').click()
        h.click('#btn-join-accept')
        m.wait_for_selector('#trust-offer:not([hidden])', timeout=15000)
        ok('the other side is asked: ' + m.inner_text('#trust-offer-text'), m.inner_text('#trust-offer-text') == 'Computer trusts this device. Trust it too?')
        m.locator('#trust-offer .btn.filled').click()
        h.wait_for_function(TOAST, arg='Phone is now trusted', timeout=10000)
        ok('both trust each other', all(g.evaluate('trustedPairs().length === 1 && trustedPairs()[0].admit') for g in (h, m)))
        m.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')
        for g, n in ((h, 'Phone'), (m, 'Computer')):
            g.wait_for_function(ONLINE, arg=n, timeout=45000)
        h.wait_for_timeout(4000)
        h.wait_for_function(ONLINE, arg='Phone', timeout=45000)
        trusted(h, m)
        ok('a device, online with a green dot', row(h, 'Phone').locator('.is-online .face.is-device').count() == 1)

        # a name makes it a person
        row(h, 'Phone').locator('.person-open').click()
        h.wait_for_timeout(500)
        ok('its card', h.inner_text('#device-title') == 'Phone' and h.input_value('#device-name') == '' and h.get_attribute('#device-name', 'placeholder') == 'Phone')
        h.fill('#device-name', 'Mum')
        h.press('#device-name', 'Enter')
        h.wait_for_function("$('device-title').textContent === 'Mum'")
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/trusted2.png')
        h.keyboard.press('Tab')
        h.keyboard.press('Escape')
        ok('Escape closes it', h.is_hidden('#device-overlay'))
        r = row(h, 'Mum')
        ok('now a trusted person, with the device below', r.locator('.face').get_attribute('data-text') == 'M' and r.locator('.is-device').count() == 0 and r.locator('.settings-desc').inner_text().startswith('Phone \u00b7 Online'))
        ok('only here: she still sees Computer', m.evaluate('trustedPairs()[0].name') == 'Computer' and 'Mum' not in m.inner_text('body'))
        h.evaluate("savePairs([...trustedPairs(), { id: 'z', key: 'cd'.repeat(24), name: 'Aunt PC', device: 'Aunt PC', plat: 'Windows', at: 1, admit: true }])")
        ok('people come first', [x.split('\n')[0] for x in h.locator('#trusted-list .person-main').all_inner_texts()] == ['Mum', 'Aunt PC'])
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/trusted3.png', full_page=True)
        row(h, 'Aunt PC').locator('.person-share').click()
        ok('offline: says so', 'Aunt PC is offline' in h.inner_text('#ask-text') and h.evaluate('currentScreen()') == 'settings')
        h.click('#btn-ask-no')

        # share with one tap: straight to her, nobody else sees it
        row(h, 'Mum').locator('.person-share').click()
        ok('Share opens the file list for her', h.inner_text('#share-bar-text') == 'Sharing with Mum' and h.is_hidden('#nearby'))
        h.set_input_files('#file-input', [a])
        m.wait_for_function('state.rx.files.length === 1', timeout=25000)
        ok('files go straight to her, no code or PIN', h.evaluate('state.live && state.devices.size === 1 && !state.activeJoinRequest') and h.is_hidden('#live-join'))
        ok('she has a mark in the room', h.locator('.live-device-pill .trust-mark').get_attribute('title') == 'Trusted person' and h.inner_text('.live-device-pill').strip() == 'Mum')
        h.click('#room-bar')
        h.click('#btn-show-code')
        x = lab.page('Visitor')
        lab.join(h, x)
        ok('a visitor does not see her file', x.evaluate('state.rx.files.length') == 0)
        m.evaluate('Main.onClickPickUpAll()')
        ok('it arrives whole', sha(a) in downloads(m, 1))
        m.evaluate('Main.onClickChat()')
        m.fill('#chat-input', 'Got it')
        m.click('#btn-chat-send')
        h.wait_for_function('state.chat.length === 1')
        h.evaluate('Main.onClickChat()')
        ok('room chat uses the name given here', h.inner_text('.chat-head b').strip() == 'Mum')
        x.evaluate('Main.onClickHome()')
        m.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickBack(); Main.onClickStop(); Main.onClickHome()')
        ok('afterwards everything is as before', h.evaluate('state.share === null'))

        # from the Drop files screen, and the check
        h.evaluate('Main.onClickDrop()')
        h.wait_for_function("document.querySelectorAll('.nearby-device').length === 1", timeout=45000)
        ok('on the Drop files screen by name', h.inner_text('.nearby-device').strip().endswith('Mum'))
        h.evaluate('Main.onClickHome(); openCheck()')
        h.wait_for_function('checking.done', timeout=40000)
        ok('the check knows both', sorted(h.locator('.check-row[data-id^=p] b').all_inner_texts()) == ['Aunt PC', 'Mum'])
        h.evaluate('closeCheck()')

        # without the name it is a device again
        trusted(h)
        h.evaluate("openDevice(trustedPairs()[0].id); $('device-name').value = ''; nameDevice(''); closeDevice()")
        ok('without a name it is a device again', row(h, 'Phone').locator('.is-device').count() == 1)
        row(h, 'Phone').locator('.file-x').click()
        ok('removing asks first', h.inner_text('#ask-title') == 'Remove Phone?')
        h.click('#btn-ask-yes')
        ok('  removed', h.evaluate('trustedPairs().length') == 1)
        m.wait_for_function("pairStatus(trustedPairs()[0]) !== 'online'", timeout=20000)
        ok('  and cannot connect any more', True)

        # what 0.2.90 left behind
        o = lab.page('Old')
        o.evaluate("""() => { const p = (id, more) => ({ id, key: id.repeat(48).slice(0, 48), at: 1, admit: true, ...more });
          localStorage.setItem('dropnet-people', JSON.stringify([{ id: 'm', name: 'Mum', face: null }, { id: 'j', name: 'Jo' }, { id: 'l', name: 'Laptop' }]));
          localStorage.setItem('dropnet-trusted', JSON.stringify([p('1', { person: 'm', name: 'Maria', device: 'Pixel', face: { k: 'emoji', v: 'x' } }), p('2', { person: 'j', name: 'Jo', device: 'iPad' }), p('3', { person: 'j', name: 'Jo', device: 'iPhone' }),
            p('4', { person: 'l', name: 'Laptop' }), p('5', { person: 'me', name: 'Anthony', device: 'My PC' })]));
          for (const k of ['chats', 'groups', 'met', 'invites', 'vouch', 'notices']) localStorage.setItem('dropnet-' + k, '[]'); }""")
        o2 = lab.page('', o.context)
        ok('everyone trusted in 0.2.90 is still there', o2.evaluate('trustedPairs().map(pairName)') == ['Mum', 'Jo (iPad)', 'Jo (iPhone)', 'Laptop', 'My PC'])
        ok('  as people and devices', o2.evaluate('trustedPairs().map(isPerson)') == [True, True, True, False, False])
        ok('  the rest is gone', o2.evaluate("Object.keys(localStorage).filter((k) => /people|groups|chats|met|invites|vouch|notices/.test(k)).length === 0 && trustedPairs().every((p) => !p.person && !p.face)"))
        for g in (h, m, o2):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
