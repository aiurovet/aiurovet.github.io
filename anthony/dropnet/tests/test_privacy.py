"""The service that introduces devices must never see names, files or messages."""
import sys
from common import *

WATCH = """(() => { window.sent = []; const S = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { window.sent.push(String(x)); return S.call(this, x); };
  const O = window.WebSocket; window.WebSocket = class extends O { constructor(...a) { super(...a); window.sent.push(String(a[0])); this.addEventListener('message', (e) => window.sent.push(String(e.data))); } }; })()"""


def main():
    a = make('Quokka holiday.bin', 200_001)
    with Lab() as lab:
        ok = lab.check
        h, m = lab.page('Wombat computer'), lab.page('Zebra phone')
        for g in (h, m):
            g.evaluate(WATCH)
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [a])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        lab.join(h, m, accept=False)
        h.wait_for_selector('#join-request-overlay.open', timeout=20000)
        ok('the request shows the name and device', h.inner_text('#join-request-name') == 'Zebra phone' and h.inner_text('#join-info-device') == 'Linux PC' and h.inner_text('#join-info-browser') == 'Web page')
        ok('  and the same PIN on both', h.inner_text('#join-info-pin') == m.inner_text('#join-wait-pin'))
        add_each_other(h, m)
        m.evaluate('Main.onClickPickUpAll()')
        ok('files arrive', sha(a) in downloads(m, 1))
        m.evaluate("postChat('secret Numbat')")
        h.wait_for_function('state.chat.length === 1')
        m.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')
        for g in (h, m):
            g.wait_for_function("trustedPairs().some((p) => pairStatus(p) === 'online')", timeout=60000)
        # by name, without a code
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [a])
        h.locator('.nearby-device').click()
        m.wait_for_function('state.rx.files.length > 0', timeout=30000)
        ok('then by name, without a code', h.evaluate('[...state.devices.values()]') == ['Zebra phone'])
        for g, who in ((h, 'computer'), (m, 'phone')):
            seen = '\n'.join(g.evaluate('window.sent'))
            ok('  what the service saw from the %s: %d characters, with the call' % (who, len(seen)), 'OFFER' in seen or 'ANSWER' in seen)
            ok('  no names, files or messages in it', not [x for x in ('Zebra', 'Wombat', 'Quokka', 'Numbat', 'Linux PC', 'Web page') if x in seen])
        # an older version sends its name with the call
        ok('older devices are still named', h.evaluate("joinInfoFromConn({ metadata: { name: 'Old', platform: 'iPhone', icon: 'phone' } }).name") == 'Old')
        ok('a strange picture name is not used', h.evaluate("joinInfoFromConn({ _intro: { name: 'x', icon: '<img>' } }).icon") in ('monitor', 'phone'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
