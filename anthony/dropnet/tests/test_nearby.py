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
        add_each_other(h, r)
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
        h.wait_for_function("$('ask-overlay').classList.contains('open') && $('ask-text').textContent.startsWith('Phone is busy')")
        h.click('#btn-ask-no')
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
        ok('address alone is not enough', x.evaluate('nearby.links.size') == 0 and r.evaluate('onlineTrusted().length') == 1)
        # a phone that slept: its connections die silently, then it wakes up
        h.evaluate('Main.onClickStop()')
        r.evaluate('Main.onClickHome(); Main.onClickHome()')
        freeze = '() => { for (const l of nearby.links.values()) { l.conn.send = () => {}; l.conn.removeAllListeners("data"); } clearInterval(nearby.timer); nearby.timer = null; }'
        r.evaluate(freeze)
        h.click('.nearby-device')
        h.wait_for_function("$('ask-overlay').classList.contains('open') && $('ask-text').textContent.startsWith('Phone did not answer')", timeout=15000)
        h.click('#btn-ask-no')
        ok('says when a sleeping phone does not answer', h.evaluate('nearby.invited.size') == 0)
        r.wait_for_timeout(1500)
        r.evaluate('for (const l of nearby.links.values()) l.seen = 0; onNearbyReturn()')
        h.wait_for_function(ONLINE, timeout=15000)
        ok('found again after waking up', True)
        h.click('.nearby-device')
        r.wait_for_function('state.rx.files.length === 1', timeout=20000)
        ok('and sending works again', h.evaluate('state.devices.size') == 1)
        r.evaluate('Main.onClickHome()')
        # both awake, but the connection between them broke
        h.evaluate('Main.onClickStop(); for (const l of [...nearby.links.values()]) closeLink(l)')
        h.wait_for_function(ONLINE, timeout=40000)
        ok('a broken connection is repaired by itself', True)
        # DropNet open twice on the computer
        h2 = lab.page('', cc)
        h2.evaluate('Main.onClickDrop()')
        h2.wait_for_function(ONLINE, timeout=20000)
        h2.wait_for_timeout(6000)
        ok('works in a second window too', h2.evaluate('onlineTrusted().length') == 1 and h.evaluate('onlineTrusted().length') == 1)
        h2.set_input_files('#file-input', [b])
        h2.click('.nearby-device')
        r.wait_for_function("state.rx.files.length === 1 && state.rx.files[0].name === 'b.bin'", timeout=20000)
        ok('and can send', True)
        r.evaluate('Main.onClickHome()')
        h2.close()
        # trusted in 0.2.65, before devices had addresses
        strip = "stopNearby(); savePairs(trustedPairs().map(({ inbox, ...p }) => p)); startNearby()"
        h.evaluate('Main.onClickHome(); Main.onClickDrop()')
        r.evaluate(strip)
        h.evaluate(strip)
        h3 = lab.page('', cc)
        both = "() => onlineTrusted().length === 1 && !!trustedPairs()[0].inbox"
        h.wait_for_function(both, timeout=45000)
        r.wait_for_function(both, timeout=45000)
        ok('older pairs find each other without joining', h.evaluate('trustedPairs()[0].inbox') == r.evaluate('myInbox()'))
        h.wait_for_timeout(8000)
        ok('and stay connected', h.evaluate('onlineTrusted().length === 1 && nearby.meets.size === 0'))
        h3.close()
        h.click('.nearby-device')
        r.wait_for_function('state.rx.files.length === 1', timeout=20000)
        ok('then sending works', True)
        r.evaluate('Main.onClickHome()')
        # going away, switching off
        r.close()
        h.wait_for_function('nearby.links.size === 0', timeout=60000)
        ok('disappears when closed', h.is_visible('#nearby-empty'))
        r = lab.page('', pc)
        h.wait_for_function('onlineTrusted().length === 1', timeout=20000)
        r.evaluate('Main.onChangeFindable(false)')
        h.wait_for_function('nearby.links.size === 0', timeout=20000)
        ok('can be switched off', r.evaluate('!nearby.peer'))
        r.evaluate('Main.onChangeFindable(true)')
        h.wait_for_function('onlineTrusted().length === 1', timeout=20000)
        h.evaluate('removePair(trustedPairs()[0].id)')
        r.wait_for_function('nearby.links.size === 0', timeout=20000)
        r.evaluate('startNearby()')
        r.wait_for_timeout(4000)
        ok('removed device cannot reconnect', r.evaluate('nearby.links.size') == 0)
        # trusting back later
        r.evaluate("Main.onClickHome(); localStorage.removeItem('dropnet-trusted')")
        h.evaluate('Main.onClickHome(); Main.onClickDrop(); Main.onClickGoLive()')
        h.wait_for_function('state.live')
        lab.join(h, r, accept=False)
        h.wait_for_function('!!state.activeJoinRequest')
        h.evaluate('Main.onAcceptJoin()')
        r.wait_for_function('!!state.rx.token')
        h.evaluate("offerTrust([...state.conns.values()][0], 'Phone')")
        r.locator('#trust-offer .btn.outlined').click()
        h.wait_for_function("document.getElementById('toast').textContent.includes('did not trust this device')")
        ok('after Not now neither has the other', r.evaluate('trustedPairs().length') == 0 and h.evaluate('trustedPairs().length') == 0)
        # an older version left one side waiting
        r.evaluate("Main.onClickHome(); savePairs([{ id: 'x1', key: 'ab'.repeat(24), name: 'Old', at: 1, admit: false }]); Main.onClickSettings(); Main.onClickSettingsTab('trusted')")
        r.locator('.trust-back').click()
        ok('can be added later', r.evaluate('trustedPairs().length === 1 && trustedPairs()[0].admit') and r.locator('.trust-back').count() == 0)
        # the windows that hold the addresses are closed on both devices
        h.evaluate('Main.onClickHome()')
        r.evaluate('Main.onClickHome()')
        cc, pc = h.context, r.context
        for g, name in ((h, 'Phone'), (r, 'Computer')):
            g.evaluate("(name) => { savePairs([{ id: 'y1', key: 'ba'.repeat(24), name, at: 1, admit: true }]); startNearby(); }", name)
        for g in (h, r):
            g.wait_for_function('!!trustedPairs()[0].inbox && onlineTrusted().length === 1', timeout=45000)
        h2, r2 = lab.page('', cc), lab.page('', pc)
        ok('a second window has no address', h2.evaluate('!!nearby.peer && nearby.peer.id !== myInbox()') and r2.evaluate('!!nearby.peer && nearby.peer.id !== myInbox()'))
        for g in [*cc.pages, *pc.pages]:
            if g not in (h2, r2):
                g.close()
        h2.wait_for_timeout(28000)
        h2.wait_for_function('onlineTrusted().length === 1', timeout=40000)
        r2.wait_for_function('nearby.links.size > 0', timeout=5000)
        ok('the ones that are left still find each other', True)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
