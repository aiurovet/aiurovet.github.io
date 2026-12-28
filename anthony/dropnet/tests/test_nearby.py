import sys
from common import *

ONLINE = "document.querySelectorAll('.nearby-device').length === 1"


def main():
    a, b = make('a.bin', 3_000_001), make('b.bin', 2_500_003)
    with Lab() as lab:
        ok = lab.check
        cc, pc = lab.context(), lab.context()
        h, r = lab.host([a], name='Computer'), lab.page('Phone', pc)
        cc = h.context
        # trust each other once
        lab.join(h, r, accept=False)
        h.wait_for_selector('#join-request-overlay.open')
        h.locator('#join-trust').click()
        h.click('#btn-join-accept')
        r.locator('#trust-offer .btn.filled').click()
        h.wait_for_function('!!trustedPairs()[0].inbox')
        ok('addresses exchanged', r.evaluate('trustedPairs()[0].inbox') == h.evaluate('myInbox()'))
        r.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickHome()')
        # both start again, as on another day
        h.close()
        r.close()
        h, r = lab.page('', cc), lab.page('', pc)
        h.evaluate('Main.onClickDrop()')
        h.wait_for_function(ONLINE, timeout=20000)
        ok('phone appears by name: ' + h.inner_text('.nearby-device'), h.inner_text('.nearby-device').strip() == 'Phone')
        h.click('.nearby-device')
        ok('needs something to send', not h.evaluate('state.live'))
        h.set_input_files('#file-input', [a])
        h.wait_for_timeout(1000)
        h.locator('#nearby').scroll_into_view_if_needed()
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/near1.png')
        h.click('.nearby-device')
        r.wait_for_function('state.rx.files.length === 1', timeout=20000)
        ok('one tap opens the room and brings the phone in', h.evaluate('state.live && !state.activeJoinRequest && state.devices.size === 1'))
        r.evaluate('Main.onClickPickUpAll()')
        ok('file arrives', downloads(r, 1) == [sha(a)])
        h.wait_for_function("document.querySelector('.nearby-device').textContent.includes('In the room')")
        ok('shown as in the room', True)
        # busy phone is asked instead
        r.evaluate('Main.onClickHome(); Main.onClickDrop()')
        r.set_input_files('#file-input', [b])
        r.wait_for_timeout(500)
        h.wait_for_function("!document.querySelector('.nearby-device').disabled", timeout=20000)
        h.click('.nearby-device')
        r.wait_for_selector('#invite-overlay.open')
        r.wait_for_timeout(400)
        r.screenshot(path=WORK + '/near2.png')
        r.click('#invite-overlay .btn.outlined')
        h.wait_for_function("document.getElementById('toast').textContent === 'Phone is busy right now'")
        ok('a busy phone may say no', r.evaluate("currentScreen() === 'drop' && state.files.length === 1"))
        h.click('.nearby-device')
        r.wait_for_selector('#invite-overlay.open')
        r.click('#invite-overlay .btn.filled')
        r.wait_for_function('state.rx.files.length === 1', timeout=20000)
        ok('or join', True)
        # someone who knows the address but not the secret
        x = lab.page('Stranger')
        x.evaluate("""(id) => { localStorage.setItem('dropnet-trusted', JSON.stringify([{ id: '1', key: 'ab'.repeat(24), name: 'Phone', at: 1, admit: true, inbox: id }])); startNearby(); }""", r.evaluate('myInbox()'))
        x.wait_for_timeout(5000)
        ok('address alone is not enough', x.evaluate('nearby.links.size') == 0 and r.evaluate('nearby.links.size') == 1)
        # going away, switching off
        r.close()
        h.wait_for_function('nearby.links.size === 0', timeout=60000)
        ok('disappears when closed', h.is_visible('#nearby-empty'))
        r = lab.page('', pc)
        h.wait_for_function('nearby.links.size === 1', timeout=20000)
        r.evaluate('Main.onChangeFindable(false)')
        h.wait_for_function('nearby.links.size === 0', timeout=20000)
        ok('can be switched off', r.evaluate('!nearby.peer'))
        r.evaluate('Main.onChangeFindable(true)')
        h.wait_for_function('nearby.links.size === 1', timeout=20000)
        h.evaluate('removePair(trustedPairs()[0].id)')
        r.wait_for_function('nearby.links.size === 0', timeout=20000)
        r.evaluate('startNearby()')
        r.wait_for_timeout(4000)
        ok('removed device cannot reconnect', r.evaluate('nearby.links.size') == 0)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
