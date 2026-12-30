"""The small surprises, and that they never get in the way."""
from PIL import Image

from common import *

SLOW = """const S = File.prototype.slice; Blob.prototype.slice = function (...a) {
  const b = S.apply(this, a); const o = b.arrayBuffer.bind(b);
  b.arrayBuffer = () => new Promise((r) => setTimeout(() => r(o()), 45)); return b; }; 0"""
POKE = "for (let i = 0; i < 7; i++) document.querySelector('.app-bar-logo').click()"
KINDS = [('77777', 'same'), ('23456', 'order'), ('EDCBA', 'order'), ('DUCKS', 'word'), ('8888P', 'four'), ('7K7K7', 'two'), ('A7K7A', 'mirror'),
         ('47392', 'numbers'), ('K777P', 'three'), ('K7P4M', ''), ('KK7PP', '')]


def main():
    with Lab() as lab:
        ok = lab.check
        g = lab.page('PC')

        # the truck
        g.locator('.action-card').first.click()
        ok('Drop files works as usual', g.evaluate('currentScreen()') == 'drop')
        g.evaluate('Main.onClickHome()')
        g.evaluate(POKE)
        g.wait_for_timeout(4800)
        g.locator('.action-card').first.click()
        ok('the icon is gone, and Drop files with it', g.evaluate('currentScreen()') == 'home' and 'catch that truck' in g.inner_text('#toast'))
        g.wait_for_timeout(1500)
        b = g.locator('.egg-truck').bounding_box()
        g.mouse.click(b['x'] + 70, b['y'] + 40)
        g.locator('.action-card').first.click()
        ok('  caught: it works again', g.evaluate('currentScreen()') == 'drop' and g.locator('.egg-truck').count() == 0)
        g.evaluate('Main.onClickHome()')
        g.evaluate(POKE)
        g.evaluate('Main.onClickPick()')
        g.evaluate('Main.onClickHome()')
        ok('  leaving the screen brings it back too', not g.evaluate('truck.gone') and g.is_visible('.app-bar-logo'))
        g.evaluate('state.settings.bounce = false; ' + POKE)
        g.locator('.action-card').first.click()
        g.wait_for_timeout(20300)
        ok('  and so does waiting 20 seconds', not g.evaluate('truck.gone') and 'Returned to sender' in g.inner_text('#toast'))
        g.evaluate('state.settings.bounce = true')

        # room codes
        ok('kinds of codes', g.evaluate('(a) => a.filter(([c, k]) => kindOfCode(c) !== k)', KINDS) == [])
        ok('  the words can be codes', g.evaluate('Object.keys(CODE_WORDS).every((w) => w.length === 5 && [...w].every((x) => CODE_ALPHABET.includes(x)))'))
        ok('  what is on a ticket cannot', g.evaluate('Object.keys(TICKETS).every((w) => [...w].some((x) => !CODE_ALPHABET.includes(x)))'))
        g.evaluate("window.next = 'K777P'; makeCode = () => next; window.dice = randomInt; randomInt = (n) => (n === 1000 ? 1 : dice(n)); 0")
        g.evaluate('Main.onClickDrop(); Main.onClickGoLive()')
        g.wait_for_selector('.egg-sign')
        r = lab.page('Phone')
        lab.join(g, r)
        ok('a lucky code, on both devices', 'Lucky code' in g.inner_text('.egg-sign') and 'Lucky code' in r.inner_text('.egg-sign'))
        g.wait_for_timeout(7500)
        ok('  it goes by itself', g.evaluate("$('egg-layer').childElementCount") == 0)
        g.evaluate("Main.onClickHome(); next = 'K7P4M'")
        g.evaluate('Main.onClickDrop(); Main.onClickGoLive()')
        g.wait_for_function("state.live && state.code === 'K7P4M'")
        g.wait_for_timeout(500)
        ok('  an ordinary one does nothing', g.locator('.egg-sign').count() == 0)
        g.evaluate("Main.onClickHome(); next = 'R4M9W'; randomInt = (n) => (n === 1000 || n === 100 ? 0 : dice(n)); 0")
        g.evaluate('Main.onClickDrop(); Main.onClickGoLive()')
        g.wait_for_selector('.egg-sign.is-ticket')
        ok('golden ticket', 'GOLDEN' in g.inner_text('.egg-sign') and g.evaluate('state.code') == 'R4M9W')
        g.locator('.egg-sign .is-main').click()
        g.evaluate('randomInt = dice; 0')
        ok('  with a theme to keep', g.evaluate("state.settings.accent === 'gold' && !document.querySelector('.egg-sign')"))
        z = lab.page('Curious')
        z.evaluate('Main.onClickPick()')
        z.fill('#code-input', 'LUCKY')
        z.click('#btn-join')
        ok('  nobody can join with it', 'Nice try' in z.inner_text('#pick-status') and z.evaluate('!state.peer'))

        # snail and cat
        big = make('film.mov', 60 * MB)
        os.makedirs(WORK, exist_ok=True)
        cat = os.path.join(WORK, 'My cat.jpg')
        Image.new('RGB', (300, 200), (230, 170, 110)).save(cat)
        g.set_input_files('#file-input', [big, cat])
        g.evaluate(SLOW)
        r = lab.page('Phone')
        lab.join(g, r)
        r.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'film.mov').uid)")
        for i in range(5):
            r.wait_for_function('state.rx.active && state.rx.active.received > %d' % ((4 * i + 3) * MB), timeout=30000)
            r.evaluate('pauseRxFile(state.rx.active.uid)')
            r.wait_for_function('state.rx.held.size === 1')
            early = r.locator('.is-snail').count()
            r.evaluate('resumeRxFile([...state.rx.held.keys()][0])')
        r.wait_for_function('state.rx.active', timeout=20000)
        r.wait_for_timeout(700)
        ok('a snail after five naps, on both', early == 0 and r.locator('.is-snail').count() == 1 and g.locator('.is-snail').count() == 1)
        r.wait_for_function("[...state.rx.saves.values()].some((s) => s.check === 'good')", timeout=60000)
        ok('  the file is whole', downloads(r, 1) == [sha(big)] and r.locator('.is-snail').count() == 0)
        r.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'My cat.jpg').uid)")
        r.wait_for_selector('.egg-cat', timeout=10000)
        r.wait_for_timeout(4000)
        ok('a cat says hello and leaves', r.locator('.egg-cat').count() == 0 and sha(cat) in downloads(r, 2))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
