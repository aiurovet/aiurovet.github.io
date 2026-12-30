"""The tour and the connection test."""
import sys
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        g = lab.page(newcomer=True)
        g.wait_for_selector('#tour-overlay.open', timeout=15000)
        ok('comes up for someone new', g.inner_text('#tour-count') == '1 of 9' and g.inner_text('#tour-title') == 'Welcome to DropNet')
        g.wait_for_timeout(500)
        g.screenshot(path=WORK + '/tour-1.png')
        ok('no Back on the first step', g.is_hidden('#btn-tour-back') and g.is_visible('#btn-tour-skip') and g.is_visible('#btn-tour-exit'))
        g.click('#btn-tour-next')
        ok('Next', g.inner_text('#tour-count') == '2 of 9' and g.is_visible('#btn-tour-back'))
        g.click('#btn-tour-skip')
        ok('Skip goes to the next topic', g.inner_text('#tour-count') == '4 of 9')
        g.click('#btn-tour-back')
        ok('Back', g.inner_text('#tour-count') == '3 of 9')
        g.wait_for_timeout(300)
        g.screenshot(path=WORK + '/tour-3.png')
        for _ in range(6):
            g.keyboard.press('ArrowRight')
        ok('ends with Done', g.inner_text('#btn-tour-next') == 'Done' and g.inner_text('#tour-count') == '9 of 9' and g.is_hidden('#btn-tour-skip') and g.is_hidden('#btn-tour-exit'))
        g.keyboard.press('ArrowRight')
        ok('  arrow keys do not close it', g.is_visible('#tour-overlay'))
        g.click('#btn-tour-next')
        ok('Done closes it', g.is_hidden('#tour-overlay') and g.evaluate("currentScreen() === 'home'"))
        g.reload()
        g.wait_for_timeout(5000)
        ok('does not come up again', g.is_hidden('#tour-overlay'))
        g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('about')")
        g.click('#btn-tour')
        ok('Settings, About has it', g.inner_text('#tour-count') == '1 of 9')
        g.click('#btn-tour-exit')
        ok('Exit closes it and stays in Settings', g.is_hidden('#tour-overlay') and g.evaluate("currentScreen() === 'settings'"))
        g.click('#btn-tour')
        g.keyboard.press('Escape')
        ok('so does Escape', g.is_hidden('#tour-overlay') and g.evaluate("currentScreen() === 'settings'"))

        # someone who has used DropNet before
        old = lab.context()
        p = old.new_page()
        p.add_init_script("localStorage.getItem('dropnet-tour') || localStorage.setItem('dropnet-settings', '{}')")
        p.goto(URL)
        p.wait_for_timeout(5500)
        ok('people who know DropNet are left alone', p.is_hidden('#tour-overlay'))
        p.close()

        # someone who comes with a link sees it later
        h = lab.host()
        n = lab.page(newcomer=True, query='?room=' + h.evaluate('state.code'), settle=4500)
        h.wait_for_function('!!state.activeJoinRequest', timeout=20000)
        ok('not in the way of a room link', n.is_hidden('#tour-overlay'))
        h.wait_for_timeout(300)
        h.evaluate('Main.onAcceptJoin()')
        n.wait_for_function('!!state.rx.token')
        n.wait_for_timeout(2500)
        ok('  nor inside the room', n.is_hidden('#tour-overlay'))
        n.evaluate('Main.onClickHome()')
        n.wait_for_selector('#tour-overlay.open', timeout=10000)
        ok('  but on the home screen afterwards', True)
        n.close()

        # connection test
        r = lab.page('Phone')
        lab.join(h, r)
        from_more(r, '#btn-speed-rx')
        r.wait_for_timeout(1500)
        ok('says it is testing', 'Testing' in r.inner_text('#speed-list'))
        r.wait_for_function("!document.getElementById('btn-speed-again').disabled", timeout=30000)
        text = r.inner_text('#speed-list')
        print('  ', text.replace('\n', ' | '))
        ok('shows both directions, the delay and what it means', all(x in text for x in ('Host', '\u2193', '\u2191', 'Delay:', '1 GB')))
        r.screenshot(path=WORK + '/speed.png')
        r.keyboard.press('Escape')
        ok('Escape closes it and keeps the room', r.is_hidden('#speed-overlay') and r.evaluate('!!state.rx.token'))
        q = lab.page('Old tablet')
        lab.join(h, q)
        # a slow link, and an old version
        h.evaluate("""() => { const [a, b] = [...state.conns.values()]; let free = 0; const s = a.send.bind(a);
          a.send = (m, ...x) => { if (!m || !m.data || m.__peerData) return s(m, ...x); free = Math.max(free, Date.now()) + m.data.byteLength / 1000; setTimeout(() => a.open && s(m, ...x), free - Date.now()); };
          Object.defineProperty(b, 'metadata', { value: { version: '0.2.70' } }); }""")
        h.evaluate('Main.onClickSpeed()')
        h.wait_for_function("!document.getElementById('btn-speed-again').disabled", timeout=40000)
        text = h.inner_text('#speed-list')
        print('  ', text.replace('\n', ' | '))
        ok('the sender tests every device', 'Phone' in text and 'Old tablet' in text and 'needs a newer version' in text)
        ok('a slow direction decides', 'Good for photos and documents' in text)
        h.evaluate('closeSpeedTest(); runSpeedTest(); 0')
        h.wait_for_timeout(1200)
        h.evaluate('closeSpeedTest()')
        h.wait_for_timeout(9000)
        ok('closing stops it', h.evaluate('speed.waiting.size') == 0 and h.is_hidden('#speed-overlay'))
        r.evaluate('Main.onClickSpeed()')
        r.wait_for_timeout(1200)
        r.evaluate('state.rx.conn.close()')
        r.wait_for_function("document.getElementById('speed-list').textContent.includes('connection was lost')", timeout=15000)
        ok('says when the connection is lost', True)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
