import sys
from common import *

HOLD = "(() => { window.__join = attemptJoin; attemptJoin = () => new Promise((_, no) => setTimeout(() => no({}), 300)); })()"
AWAY = '[...state.members.values()].some((x) => x.away)'


def main():
    big, a = make('big.bin', 90 * MB), make('a.bin', 3_000_001)
    with Lab() as lab:
        ok = lab.check
        h = lab.host([big, a], ['Dinner at 7?'])
        ctx = lab.context()
        r, q = lab.page('Phone A', ctx), lab.page('Phone B')
        hide(h, 1)
        lab.join(h, r)
        ok('join notification', h.evaluate('__n[0][1]') == 'Phone A wants to join')
        # chat
        r.locator('#rx-text-list button', has_text='Reply').click()
        r.fill('#chat-input', 'Yes! <b>see you</b>')
        r.keyboard.press('Enter')
        h.wait_for_function('state.chat.length === 1')
        ok('reply quotes the text', h.evaluate("state.chat[0].name === 'Phone A' && state.chat[0].quote === 'Dinner at 7?'"))
        lab.join(h, q)
        q.wait_for_timeout(500)
        ok('late joiner sees no older chat', q.evaluate('state.chat.length') == 0)
        q.evaluate('Main.onClickChat()')
        q.fill('#chat-input', 'Me too')
        q.click('#btn-chat-send')
        r.wait_for_function('state.chat.length === 2')
        ok('group chat', r.evaluate('state.chat.map((x) => x.name).join()') == 'Phone A,Phone B')
        r.evaluate('Main.onClickSettings(); Main.onClickBack()')
        ok('closing Settings keeps the room', r.evaluate("currentScreen() === 'browse' && state.rx.conn.open"))
        # interruptions
        u = uid(r, 'big.bin')

        def start():
            r.evaluate('(u) => { state.rx.saves.delete(u); Main.onSaveFile(u); }', u)
            r.wait_for_function('!!state.rx.active && state.rx.active.received > 5e6', timeout=20000)

        start()
        r.evaluate('state.rx.conn.close()')
        ok('short drop resumes by itself', downloads(r, 1) == [sha(big)] and not h.evaluate('!!state.activeJoinRequest || ' + AWAY))
        h.evaluate('__n.length = 0')
        start()
        r.evaluate(HOLD + '; state.rx.conn.close()')
        h.wait_for_function(AWAY, timeout=20000)
        h.wait_for_timeout(500)
        ok('sender told about disconnect', 'Phone A has disconnected' in [x[0] for x in h.evaluate('__n')])
        r.evaluate('attemptJoin = __join; state.rx.wake && state.rx.wake()')
        h.wait_for_function('!!state.activeJoinRequest', timeout=30000)
        h.wait_for_timeout(500)
        ok('asked to keep sharing', 'Keep sharing with Phone A?' in [x[0] for x in h.evaluate('__n')] and r.evaluate('state.rx.asking'))
        h.evaluate("answerFromNotification(state.activeJoinRequest.id, 'keep')")
        ok('resumes after Keep sharing', downloads(r, 2)[1] == sha(big))
        # closing and reopening the receiver
        start()
        r.wait_for_function('!!state.rx.active && state.rx.active.saved > 33e6', timeout=30000)
        r.close()
        r = lab.page('', ctx, settle=0)
        h.wait_for_function('!!state.activeJoinRequest', timeout=20000)
        h.evaluate('Main.onAcceptJoin()')
        r.wait_for_function('!!state.rx.active && state.rx.active.base > 0', timeout=15000)
        ok('reopened app continues the file', r.evaluate('state.rx.active.base') >= 33e6 and downloads(r, 1) == [sha(big)])
        ok('own messages stay mine', r.evaluate('state.chat[0].mine'))
        # declining and leaving
        r.evaluate("state.rx.token = 'wrong'; state.rx.conn.close()")
        h.wait_for_function('!!state.activeJoinRequest', timeout=30000)
        ok('wrong token needs a PIN', not h.evaluate('state.activeJoinRequest.token'))
        h.evaluate('Main.onDeclineJoin()')
        r.wait_for_function("currentScreen() === 'pick'")
        q.evaluate('Main.onClickBack(); Main.onClickHome()')
        h.evaluate('Main.onClickStop()')
        ok('room closes cleanly', h.evaluate('!state.live && state.chat.length === 0 && state.members.size === 0'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
