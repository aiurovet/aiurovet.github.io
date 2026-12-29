"""What happens while the service that introduces devices does not answer."""
import sys
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        # the service is unreachable: point everything at a closed port
        g = lab.page('Computer')
        g.evaluate("""() => { window.tries = 0; window.down = true;
          const W = window.WebSocket;
          window.WebSocket = class extends W { constructor(url, p) { window.tries++; super(window.down ? 'ws://127.0.0.1:9/' : url, p); } };
          savePairs([1, 2, 3].map((n) => ({ id: 'p' + n, key: String(n).repeat(48), name: 'P' + n, at: 1, admit: true }))); sortOldPairs(); startNearby(); }""")
        g.wait_for_timeout(45000)
        n = g.evaluate('window.tries')
        ok('asks seldom while there is no answer: %d times in 45 s' % n, 1 <= n <= 6)
        g.evaluate('Main.onClickDrop(); Main.onClickGoLive(); Main.onClickGoLive(); 0')
        g.wait_for_function("document.getElementById('toast').textContent === 'Connecting\u2026'", timeout=15000)
        ok('opening a room tries again by itself', not g.evaluate('state.live'))
        g.evaluate('window.down = false')
        g.wait_for_function('state.live', timeout=20000)
        ok('  and opens when the service is back', len(g.evaluate('state.code')) == 5)
        g.evaluate('Main.onClickStop(); window.down = true; Main.onClickGoLive(); 0')
        g.wait_for_selector('#ask-overlay.open', timeout=70000)
        ok('says plainly when it stays away', 'is not answering' in g.inner_text('#ask-text') and not g.evaluate('state.live || state.opening'))
        g.click('#btn-ask-yes')
        g.wait_for_function('checking.done', timeout=40000)
        ok('  and the check says where it fails', g.get_attribute('.check-row[data-id=service]', 'data-mood') == 'bad' and g.get_attribute('.check-row[data-id=internet]', 'data-mood') == 'good' and 'does not answer' in g.inner_text('#check-advice'))
        g.evaluate('closeCheck(); window.down = false; serviceAnswered(); startNearby()')
        g.wait_for_function('nearby.peer && nearby.peer.open', timeout=20000)
        ok('people are looked for again', True)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
