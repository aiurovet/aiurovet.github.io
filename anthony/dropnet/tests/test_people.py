"""Shapes that go with you, flicking files, the pile, the tray, the small pages of DropNet and trying it alone."""
from common import *


def touch(cdp, kind, x=0, y=0):
    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})


def flick(h, cdp, row, who):
    """Hold a file, and throw it at somebody. True if the file came along."""
    h.evaluate("(n) => document.querySelectorAll('#drop-file-list .file-row')[n].scrollIntoView({ block: 'center' })", row)
    h.wait_for_timeout(250)
    x, y = h.evaluate("(n) => { const r = document.querySelectorAll('#drop-file-list .file-row .file-main')[n].getBoundingClientRect(); return [r.left + 40, r.top + 20]; }", row)
    touch(cdp, 'touchStart', x, y)
    h.wait_for_timeout(480)
    up = h.evaluate("!$('flick').hidden")
    for i in range(8):
        x += (196 - x) / (8 - i)
        y += (620 - y) / (8 - i)
        touch(cdp, 'touchMove', x, y)
        h.wait_for_timeout(16)
    h.wait_for_timeout(200)
    at = h.evaluate("(w) => { const e = [...document.querySelectorAll('.flick-to > div')].find((x) => x.textContent.includes(w)); if (!e) return null; const r = e.firstChild.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + 54]; }", who) if who else None
    if at:
        for i in range(1, 5):
            touch(cdp, 'touchMove', x + (at[0] - x) * i * .17, y + (at[1] - y) * i * .17)
            h.wait_for_timeout(12)
    touch(cdp, 'touchEnd')
    h.wait_for_timeout(1400)
    return up


def main():
    with Lab() as lab:
        ok = lab.check

        def phone(name, shape, hue):
            ctx = lab.context('allow', is_mobile=True, has_touch=True)
            g = lab.page(name, ctx)
            g.set_viewport_size({'width': 392, 'height': 850})
            g.evaluate("([s, x]) => { Object.assign(state.settings, { shape: s, accentSource: 'own', ownHue: x, ownStrength: 100 }); saveSettings(); applySettings(); }", [shape, hue])
            return ctx, g
        ctx, h = phone('Host', 'cookie', 150)
        _, a = phone('Nia', 'star', 45)
        _, b = phone('Leo', 'clover', 210)
        cdp = ctx.new_cdp_session(h)
        names = lambda g: sorted(g.evaluate("state.rx.files.map((f) => f.name)"))

        # Looks
        ok('a strange look is not taken', h.evaluate("[null, 5, 'x', { s: '<b>', h: 1, c: 1 }, { s: 'url(x)' }].map((x) => cleanWho(x)).every((x) => !x || /^[a-z]+$/.test(x.s))"))
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make('one.txt', 900), make('two.txt', 800), make('three.txt', 700)])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        a.evaluate('Main.onClickPick()')
        a.fill('#code-input', h.evaluate('state.code'))
        a.click('#btn-join')
        add_each_other(h, a)
        for g in (h, a):
            g.evaluate('endArrival()')
        lab.join(h, b)
        h.wait_for_timeout(800)
        looks = h.evaluate("Object.fromEntries([...state.members.values()].map((m) => [m.name, m.look && m.look.s]))")
        ok('shapes go along %s' % looks, looks == {'Nia': 'star', 'Leo': 'clover'} and a.evaluate('state.rx.hostLook.s') == 'cookie')
        a.evaluate("Main.onClickPickUpAll()")
        a.wait_for_function("tray.uids.length === 3", timeout=20000)
        ok('landed files lie in a row', a.evaluate("document.querySelectorAll('#rx-tray .tray-file').length") == 3)
        h.wait_for_timeout(900)
        ok('everyone has a ring', h.evaluate("document.querySelectorAll('#live-devices .has-ring .who-ring').length") == 2)

        # Flicking in a room
        ok('the hint shows', h.evaluate("!$('flick-hint').hidden"))
        row = h.evaluate("[...document.querySelectorAll('#drop-file-list .file-row')].findIndex((x) => x.textContent.includes('two.txt'))")
        ok('a held file comes up', flick(h, cdp, row, 'Leo'))
        h.wait_for_timeout(500)
        ok('only Leo has it now %s %s' % (names(a), names(b)), names(a) == ['one.txt', 'three.txt'] and names(b) == ['one.txt', 'three.txt', 'two.txt'])
        before = h.evaluate("state.files.map((f) => optionsText(f)).join('|')")
        flick(h, cdp, 0, None)
        ok('let go over nobody: nothing changes', h.evaluate("state.files.map((f) => optionsText(f)).join('|')") == before and h.evaluate("$('flick').hidden && !document.querySelector('.is-lifted')"))

        # Chat
        for g, text in ((a, 'Hello'), (b, 'Hi')):
            g.evaluate("showScreen('chat')")
            g.fill('#chat-input', text)
            g.evaluate('Main.onSendChat()')
            g.wait_for_timeout(300)
        h.evaluate('Main.onClickChat()')
        h.wait_for_timeout(500)
        ok('messages in their colors', h.evaluate("new Set([...document.querySelectorAll('.chat-msg.has-who')].map((x) => getComputedStyle(x).backgroundColor)).size") == 2)

        # A trusted device gets one file, and later everything
        for g in (h, a, b):
            g.evaluate('Main.onClickHome()')
        h.wait_for_timeout(1200)
        h.wait_for_function('onlineTrusted().length === 1', timeout=20000)
        ok('trusted devices on the first page', h.evaluate("[...document.querySelectorAll('#home-people button')].map((x) => x.textContent.slice(-3))") == ['Nia', 'Add'])
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make('four.txt', 600), make('five.txt', 500)])
        h.wait_for_timeout(900)
        total = h.evaluate('state.files.length')
        row = h.evaluate("[...document.querySelectorAll('#drop-file-list .file-row')].findIndex((x) => x.textContent.includes('five.txt'))")
        ok('held with no room', flick(h, cdp, row, 'Nia'))
        a.wait_for_function("state.rx.files.length > 0 || [...document.querySelectorAll('.join-request-overlay:not([hidden]) .btn.filled')].length", timeout=20000)
        a.wait_for_timeout(600)
        ok('only the one file goes to her %s of %d' % (names(a), total), names(a) == ['five.txt'])
        h.evaluate('Main.onClickHome()')
        a.evaluate('Main.onClickHome()')
        h.wait_for_timeout(1500)
        ok('no one is left in the flicked list', h.evaluate('flickedTo.size') == 0)

        # Pile
        h.evaluate("pile.from = 10; Main.onClickDrop(); Main.onFilesChosen([...Array(14)].map((_, i) => new File(['x'.repeat(50 + i)], 'Photo ' + i + '.txt')))")
        h.wait_for_timeout(1200)
        ok('many files are a pile', h.evaluate("!$('drop-pile').hidden && $('drop-file-list').hidden && $('drop-pile').textContent.includes(String(state.files.length))"))
        h.click('#drop-pile')
        h.wait_for_timeout(900)
        ok('spread out', h.evaluate("$('drop-pile').hidden && document.querySelectorAll('#drop-file-list .file-row').length === state.files.length"))
        h.click('#btn-pile')
        h.wait_for_timeout(600)
        ok('and back', h.evaluate("!$('drop-pile').hidden"))

        # The small pages
        b.evaluate("Main.onClickSettings(); openSettingsPage('look')")
        b.wait_for_timeout(800)
        wide = "[...document.querySelectorAll('.mi-item')].map((x) => x.offsetWidth)"
        ok('the first page is the big one', b.evaluate(wide).index(max(b.evaluate(wide))) == 0 and len(b.evaluate(wide)) == 4)
        b.tap('.mi-item >> nth=2')
        b.wait_for_timeout(900)
        ok('it goes away with the page', b.evaluate("(() => { scrollTo(0, 900); const r = $('tiny').getBoundingClientRect(); scrollTo(0, 0); return r.bottom < 0; })()"))
        ok('no square behind the round rows', b.evaluate("[...document.querySelectorAll('.menu-card:not(.fav-card)')].every((x) => { const s = getComputedStyle(x); return s.backdropFilter === 'none' && s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.boxShadow === 'none'; })"))
        ok('a tapped page gets big', b.evaluate(wide).index(max(b.evaluate(wide))) == 2)
        cut = {}
        for lang in ('en', 'de', 'ru', 'ar', 'ja'):
            b.evaluate("(l) => { state.settings.lang = l; applySettings(); }", lang)
            b.wait_for_timeout(700)
            for w in (320, 360, 392, 1280):
                b.set_viewport_size({'width': w, 'height': 800})
                for page in b.evaluate("SETTINGS_PAGES.flat().map((p) => p.id)"):
                    b.evaluate('(p) => openSettingsPage(p)', page)
                    b.wait_for_timeout(60)
                    bad = b.evaluate("[document.documentElement.scrollWidth - innerWidth, $('settings-page-title').scrollWidth - $('settings-page-title').clientWidth]")
                    if max(bad) > 1:
                        cut[(lang, w, page)] = bad
        ok('every page of the settings fits %s' % cut, not cut)
        b.evaluate("state.settings.lang = 'en'; applySettings()")
        b.set_viewport_size({'width': 392, 'height': 850})
        ok('sliders know their value', b.evaluate("(() => { openSettingsPage('sounds'); const el = $('set-volume'); el.value = 25; el.dispatchEvent(new Event('input', { bubbles: true })); return el.style.getPropertyValue('--v'); })()") == '0.25')

        # Alone
        b.evaluate("openSettingsPage('about')")
        b.wait_for_timeout(500)
        b.tap('.ab-try')
        b.wait_for_timeout(500)
        b.tap('.tr-file >> nth=1')
        b.wait_for_timeout(400)
        b.tap('.tr-keys [data-c="X"]')
        ok('a wrong key does nothing', b.evaluate('trying.typed') == '')
        for c in 'K7M2X':
            b.tap('.tr-keys [data-c="%s"]' % c)
        b.wait_for_selector('.tr-pick', timeout=12000)
        b.tap('.tr-pick')
        b.wait_for_selector('#try-end:not([hidden])', timeout=8000)
        ok('it arrives, and nothing was sent', b.evaluate("$('try-other').textContent.includes('Trip plan') && !state.live && !state.rx.token"))
        b.keyboard.press('Escape')
        b.wait_for_timeout(400)
        ok('escape closes it', b.evaluate("$('try-overlay').hidden"))
        b.evaluate("state.settings.bounce = false; applySettings(); openTry()")
        b.wait_for_timeout(200)
        b.tap('.tr-file >> nth=0')
        b.tap('.tr-scan')
        b.wait_for_selector('.tr-pick', timeout=5000)
        b.tap('.tr-pick')
        ok('without animations too', b.evaluate("!$('try-end').hidden"))
        b.tap('#try-end .btn.filled')
        b.wait_for_timeout(400)
        ok('on to the real thing', b.evaluate("currentScreen() === 'drop' && $('try-overlay').hidden"))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
