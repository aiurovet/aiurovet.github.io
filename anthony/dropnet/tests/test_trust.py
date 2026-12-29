import sys
from common import *


def ask_join(lab, h, g):
    g.evaluate('Main.onClickPick()')
    g.fill('#code-input', h.evaluate('state.code'))
    g.click('#btn-join')


def main():
    a, b = make('a.bin', 3_000_001), make('b.bin', 2_500_003)
    with Lab() as lab:
        ok = lab.check
        h = lab.host([a], name='Computer')
        r = lab.page('Phone')
        ask_join(lab, h, r)
        h.wait_for_selector('#join-request-overlay.open')
        ok('first time asks, with a trust switch off', h.is_visible('#join-trust') and not h.is_checked('#join-trust-check'))
        h.locator('#join-trust').click()
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/trust1.png')
        h.click('#btn-join-accept')
        r.wait_for_selector('#trust-offer')
        r.wait_for_timeout(1500)
        r.screenshot(path=WORK + '/trust2.png')
        ok('phone is asked back: ' + r.inner_text('#trust-offer-text'), r.evaluate('!trustedPairs()[0].admit'))
        r.locator('#trust-offer .btn.filled').click()
        ok('both sides trust', r.evaluate('trustedPairs()[0].admit') and h.evaluate('trustedPairs()[0].admit'))
        r.evaluate("state.settings.autoTrusted = true; saveSettings(); Main.onClickHome()")
        h.wait_for_function('state.devices.size === 0')
        # next time: no PIN, and files save themselves
        ask_join(lab, h, r)
        r.wait_for_function('!!state.rx.pair', timeout=15000)
        ok('joins without a PIN', not h.evaluate('!!state.activeJoinRequest') and h.evaluate('state.devices.size') == 1)
        ok('files save themselves', downloads(r, 1, 15) == [sha(a)])
        h.set_input_files('#file-input', b)
        ok('new files too', sha(b) in downloads(r, 2, 15))
        # the other way round
        r.evaluate('Main.onClickHome(); Main.onClickDrop()')
        h.evaluate('Main.onClickHome()')
        r.set_input_files('#file-input', a)
        r.evaluate('Main.onClickGoLive()')
        r.wait_for_function('state.live')
        ask_join(lab, r, h)
        h.wait_for_function('!!state.rx.pair', timeout=15000)
        ok('works the other way round', r.evaluate('state.devices.size') == 1)
        ok('auto-save is off unless chosen', h.evaluate('state.rx.queue.length === 0 && !state.rx.active'))
        # a stranger with a wrong secret, and one that lies about the sender
        x = lab.page('Stranger')
        x.evaluate("localStorage.setItem('dropnet-trusted', JSON.stringify([{ id: '1', key: 'ab'.repeat(24), name: 'Computer', at: 1, admit: true }]))")
        ask_join(lab, r, x)
        r.wait_for_function('!!state.activeJoinRequest', timeout=15000)
        ok('wrong secret still needs a PIN', r.evaluate('state.devices.size') == 1)
        r.evaluate('Main.onAcceptJoin()')
        x.wait_for_function('state.rx.files.length === 1')
        x.wait_for_timeout(800)
        ok('fake trust saves nothing', x.evaluate('!state.rx.pair'))
        # lock
        r.evaluate('Main.onClickLock()')
        y = lab.page('Late')
        ask_join(lab, r, y)
        y.wait_for_function("document.getElementById('pick-status').textContent === 'This room is locked'", timeout=15000)
        ok('locked room turns newcomers away', not r.evaluate('!!state.activeJoinRequest') and r.evaluate('state.devices.size') == 2)
        r.evaluate('Main.onClickLock()')
        ask_join(lab, r, y)
        r.wait_for_function('!!state.activeJoinRequest', timeout=15000)
        ok('unlocked again', True)
        r.evaluate('Main.onDeclineJoin(); Main.onClickSettings(); Main.onClickSettingsTab("people")')
        r.locator('#trusted-list').scroll_into_view_if_needed()
        r.wait_for_timeout(700)
        r.screenshot(path=WORK + '/trust3.png')
        ok('listed in Settings', r.is_hidden('#trusted-empty'))
        r.click('#trusted-list .trusted-remove')
        ok('removed in Settings', r.evaluate('trustedPairs().length') == 0 and r.is_visible('#trusted-empty'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
