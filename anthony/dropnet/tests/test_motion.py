"""Movement: nothing that never ends but the glow, colors that follow the accent, and lists that glide."""
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        ok('the glow is not a blur', h.evaluate("getComputedStyle(document.body, '::before').filter === 'none'"))
        h.evaluate('Main.onClickDrop()')
        ok('a screen slides in', h.evaluate("$('screen-drop').getAnimations().length === 1"))
        ok('  and the glow rests meanwhile', h.evaluate("getComputedStyle(document.body, '::before').animationPlayState === 'paused'"))
        h.wait_for_timeout(1100)
        ok('  then goes on', h.evaluate("getComputedStyle(document.body, '::before').animationPlayState === 'running'"))
        h.set_input_files('#file-input', [make('a.jpg', 9000), make('b.pdf', 9000), make('c.txt', 900)])
        h.wait_for_timeout(700)
        ok('files glide up', h.evaluate("document.querySelector('#drop-file-list .file-x').click(); [...$('drop-file-list').children].every((x) => x.getAnimations().length === 1)"))
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('look')")
        h.wait_for_timeout(500)
        logo = "document.querySelector('.intro-logo img').src"
        was = h.evaluate('[' + logo + ", getComputedStyle(document.querySelector('.dock-bar')).backgroundColor, document.querySelector('meta[name=\"theme-color\"]').content]")
        h.locator('#swatch-row button').nth(3).click()
        h.wait_for_timeout(900)
        now = h.evaluate('[' + logo + ", getComputedStyle(document.querySelector('.dock-bar')).backgroundColor, document.querySelector('meta[name=\"theme-color\"]').content]")
        ok('bar and status bar follow the color, the logo does not', [a != b for a, b in zip(was, now)] == [False, True, True])
        ok('  and it is saved', h.evaluate("JSON.stringify(localStorage).includes('blue') || state.settings.accent === ACCENTS[3].id"))
        for i in range(6):
            h.locator('#swatch-row button').nth(i).click()
        h.wait_for_timeout(900)
        ok('quick taps: the last one counts', h.evaluate('state.settings.accent === ACCENTS[5].id'))
        h.evaluate("Main.onClickSetting('bounce', false); navHome(); Main.onClickDrop()")
        ok('without Bounce effects nothing slides', h.evaluate("$('screen-drop').getAnimations().length === 0"))
        h.evaluate("Main.onClickSetting('bounce', true); Main.onClickBack()")

        # Many small files
        files = [make('m%02d.bin' % i, 2000 + i) for i in range(30)]
        g = lab.host(files, name='Host')
        r = lab.page('Phone')
        lab.join(g, r)
        r.wait_for_timeout(600)
        r.evaluate('window.__b = 0; const was = buildRxList; buildRxList = () => { __b++; was(); }; Main.onClickPickUpAll()')
        r.wait_for_function('state.rx.saves.size === 30', timeout=60000)
        r.wait_for_timeout(400)
        ok('30 files: the list is not made anew for each', r.evaluate('__b') < 40)
        ok('  and is right in the end', r.locator('#screen-browse .file-btn.saved').count() == 30)
        r.click('#btn-chat-rx')
        r.fill('#chat-input', 'Hi')
        ok('a message pops in', r.evaluate("$('btn-chat-send').click(); $('chat-list').lastElementChild.getAnimations().length === 1"))
        # Sliding in never makes the page wider
        w = lab.page('Wide')
        w.evaluate("window.__wide = 0; (function f() { __wide = Math.max(__wide, document.documentElement.scrollWidth - innerWidth); requestAnimationFrame(f); })()")
        for go in ('onClickDrop', 'onClickHome', 'onClickPick', 'onClickSettings', 'onClickHome'):
            w.evaluate(f'Main.{go}()')
            w.wait_for_timeout(450)
        ok('no wider while a screen slides in', w.evaluate('__wide') <= 0)

        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
