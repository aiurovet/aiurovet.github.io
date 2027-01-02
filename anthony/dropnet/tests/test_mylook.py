"""Saved looks, the surprise, dark at night, true black, easy to read, a soft wallpaper and the speed of animations."""
import json

from PIL import Image

from common import *

CSS = "(n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()"
LIGHT = """(n) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(n); c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }"""
AT = """(h) => { const Real = window.RealDate = window.RealDate || Date; window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [new Real(2027, 0, 5, h, 30).getTime()])); } }; }"""


def main():
    os.makedirs(WORK, exist_ok=True)
    for name, color in (('Red.png', (220, 30, 30)), ('Blue.png', (30, 30, 220))):
        Image.new('RGB', (400, 300), color).save(os.path.join(WORK, name))
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        look = lambda: h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('look')")
        tiles = lambda: h.locator('.look-tile[aria-pressed]:not(#btn-save-look)')
        look()

        # Looks
        h.click('#btn-save-look')
        ok('A look is saved and marked', tiles().count() == 1 and tiles().first.get_attribute('aria-pressed') == 'true')
        h.fill('#look-name', 'Everyday')
        h.press('#look-name', 'Enter')
        h.wait_for_timeout(200)
        ok('It can have a name', tiles().first.inner_text().strip().endswith('Everyday'))
        h.set_input_files('#wallpaper-input', os.path.join(WORK, 'Red.png'))
        h.wait_for_function("state.settings.wallpaper === 'custom'")
        h.evaluate("Object.assign(state.settings, { wallBlur: 40, font: 'serif', corners: 'sharp', accent: 'blue', theme: 'dark' }); saveSettings(); applySettings(); renderSettings()")
        ok('A changed look is no longer marked', h.locator('.look-tile[aria-pressed="true"]').count() == 0 and h.is_visible('#btn-look-update'))
        h.click('#btn-save-look')
        red = h.evaluate('state.wallpaperData')
        h.set_input_files('#wallpaper-input', os.path.join(WORK, 'Blue.png'))
        h.wait_for_function('(x) => state.wallpaperData !== x', arg=red)
        blue = h.evaluate('state.wallpaperData')
        tiles().nth(0).click()
        h.wait_for_timeout(900)
        ok('One tap changes all of it', h.evaluate("[state.settings.wallpaper, state.settings.font, state.settings.theme, state.settings.wallBlur].join()") == 'none,system,system,0')
        h.click('#btn-look-back')
        h.wait_for_timeout(900)
        ok('What was not saved can come back, with its picture', h.evaluate('(x) => state.wallpaperData === x && state.settings.font === "serif"', blue))
        tiles().nth(1).click()
        h.wait_for_timeout(900)
        ok('A look brings its own picture', h.evaluate('(x) => state.wallpaperData === x && state.settings.wallpaper === "custom"', red))
        h.reload()
        h.wait_for_timeout(1500)
        ok('Looks are kept', h.evaluate("state.settings.looks.length === 2 && isLookNow(state.settings.looks[1])"))

        # Backup
        file = h.evaluate("JSON.stringify(makeBackup(['settings', 'wallpaper']))")
        b = lab.page('Other')
        b.evaluate("(x) => applyBackup(cleanBackup(JSON.parse(x)), ['settings', 'wallpaper'], true)", file)
        ok('They are in the backup, with their pictures', b.evaluate("state.settings.looks.map((x) => x.name).join() === 'Everyday,Look 2' && Object.keys(looks.pics).length === 1 && isLookNow(state.settings.looks[1])"))
        bad = json.loads(file)
        bad['parts']['settings']['looks'] = [{'id': '"><img>', 'name': 'x'}, {'id': 'good', 'name': '<b>x</b>', 'set': {'font': 'url(x)', 'ownHue': 'x', 'wallBlur': 1e9}}, 7]
        bad['parts']['lookPics'] = {'good': 'https://example.com/a.png'}
        b.evaluate("(x) => applyBackup(cleanBackup(JSON.parse(x)), ['settings', 'wallpaper'], true)", json.dumps(bad))
        ok('Nothing odd gets in with a backup', b.evaluate("state.settings.looks.length === 1 && state.settings.looks[0].set.font === 'system' && state.settings.looks[0].set.wallBlur === 0 && !looks.pics.good && !document.querySelector('#look-tiles b')"))

        look()
        h.evaluate("for (let i = 0; i < 6; i++) { state.settings.ownHue = i * 40; state.settings.accentSource = 'own'; saveLook(); }")
        h.evaluate("state.settings.ownHue = 300; renderSettings()")
        ok('Six at most, and it says so', tiles().count() == 6 and h.locator('#btn-save-look').count() == 0 and h.is_visible('#look-full'))
        tiles().nth(5).click()
        h.wait_for_timeout(900)
        h.click('#btn-look-remove')
        h.click('#btn-ask-yes')
        h.wait_for_timeout(300)
        ok('One can be removed', h.evaluate('state.settings.looks.length') == 5)
        h.evaluate('Main.onClickResetSettings()')
        ok('Resetting the settings keeps the looks', h.evaluate('state.settings.looks.length === 5 && state.settings.font === "system"'))

        # Surprise
        h.evaluate("looks.before = null; Main.onClickSetting('theme', 'light')")
        was = h.evaluate('JSON.stringify(cleanLook(state.settings))')
        seen = set()
        for _ in range(12):
            h.evaluate('surpriseLook()')
            seen.add(h.evaluate('JSON.stringify(cleanLook(state.settings))'))
            assert h.evaluate("Object.keys(LOOK_RULES).every((k) => fitsLook(k, state.settings[k])) && state.settings.theme === 'light'")
        ok('Every surprise is another one', len(seen) >= 11)
        h.evaluate('lookBack()')
        ok('One tap brings back the look from before them all', h.evaluate('JSON.stringify(cleanLook(state.settings))') == was)

        # Dark at night
        h.click('#theme-seg [data-value="night"]')
        h.wait_for_timeout(700)
        ok('The times show when they are needed', h.input_value('#night-from') == '19:00' and h.input_value('#night-to') == '07:00')
        got = []
        for hour in (12, 18, 19, 23, 3, 7):
            h.evaluate(AT, hour)
            h.evaluate('applySettings(true)')
            got.append(h.evaluate('document.documentElement.dataset.scheme'))
        ok('Dark from evening to morning', got == ['light', 'light', 'dark', 'dark', 'dark', 'light'])
        h.fill('#night-from', '11:00')
        h.fill('#night-to', '13:00')
        h.evaluate(AT, 12)
        h.evaluate('applySettings(true)')
        ok('Also for times within one day', h.evaluate('document.documentElement.dataset.scheme') == 'dark')
        h.evaluate('window.Date = RealDate')

        # True black
        h.evaluate("Main.onClickSetting('theme', 'dark'); Main.onClickSetting('trueBlack', true)")
        ok('True black is black, with nothing drifting over it', h.evaluate(LIGHT, '--surface') == [0, 0, 0] and h.evaluate('document.documentElement.dataset.blobs') == 'off')
        h.evaluate("Main.onClickSetting('theme', 'light')")
        ok('and does nothing in the light', min(h.evaluate(LIGHT, '--surface')) > 240)

        # Easy to read
        h.evaluate("Main.onClickWallpaper('ocean'); Main.onClickSetting('glass', 'ultra'); Main.onClickSetting('easyRead', true)")
        ok('Nothing is see-through', h.evaluate("document.documentElement.dataset.glass === 'off' && getComputedStyle($('looks-card')).backgroundColor.startsWith('rgb(') && getComputedStyle(document.querySelector('.app-bar')).backdropFilter === 'none'"))
        ok('The letters are black', h.evaluate(LIGHT, '--on-surface') == [0, 0, 0])
        h.evaluate("Main.onClickSetting('easyRead', false)")
        ok('Your look comes back', h.evaluate("document.documentElement.dataset.glass === 'on' && state.settings.glass === 'ultra'") and h.evaluate(LIGHT, '--on-surface') != [0, 0, 0])

        # Wallpaper
        ok('The sliders are there with a wallpaper', h.is_visible('#wall-blur'))
        h.evaluate("$('wall-blur').value = 50; $('wall-dim').value = 100; onWallSlider(true)")
        ok('Blurred and darker', h.evaluate("getComputedStyle(document.body, '::before').filter") == 'blur(15px)' and 'rgba(0, 0, 0, 0.75)' in h.evaluate("getComputedStyle(document.body, '::before').backgroundImage"))
        h.evaluate("Main.onClickWallpaper('none')")
        ok('and gone without one', h.is_hidden('#wall-soft'))

        # A finger that only scrolls
        c = lab.context(is_mobile=True, has_touch=True)
        p = lab.page('Phone', c)
        p.evaluate("Main.onClickSettings(); openSettingsPage('look'); Main.onClickWallpaper('sunset')")
        touch = c.new_cdp_session(p)

        def swipe(el, dx, dy):
            p.evaluate("(x) => $(x).scrollIntoView({ block: 'center' })", el)
            p.wait_for_timeout(250)
            b = p.locator('#' + el).bounding_box()
            x, y = b['x'] + b['width'] * 0.5, b['y'] + b['height'] / 2
            touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for i in range(1, 13 if dx or dy else 1):
                touch.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 12, 'y': y + dy * i / 12}]})
                p.wait_for_timeout(16)
            touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            p.wait_for_timeout(300)
            return p.evaluate("(x) => Number($(x).value)", el)
        got = [swipe(el, 3, dy) for el in ('wall-dim', 'wall-blur') for dy in (-180, -60, 30, 160)]
        ok(f'Scrolling over a slider leaves it alone {got}', got == [0] * 8 and p.evaluate('state.settings.wallDim + state.settings.wallBlur') == 0)
        side = swipe('wall-dim', 60, 4)
        ok(f'To the side it moves ({side})', side > 50 and p.evaluate('state.settings.wallDim') == side)
        ok('and a tap works too', abs(swipe('wall-dim', 0, 0) - 50) <= 2 and abs(p.evaluate('state.settings.wallDim') - 50) <= 2)

        # Settings that once did nothing
        sizes = []
        for x in ('small', 'medium', 'large'):
            h.evaluate("(x) => Main.onClickSetting('textSize', x)", x)
            sizes.append(h.evaluate("parseFloat(getComputedStyle(document.querySelector('.settings-title')).fontSize)"))
        ok(f'Text size {sizes}', sizes[0] < sizes[1] < sizes[2])
        for w in (320, 390, 1280):
            h.set_viewport_size({'width': w, 'height': 760})
            bad = []
            for s in ('home', 'drop', 'pick', 'learn', 'settings'):
                h.evaluate("(s) => { s === 'settings' ? Main.onClickSettings() : showScreen(s); }", s)
                for tab in (('menu', 'look', 'sharing', 'sounds', 'buttons') if s == 'settings' else ('',)):
                    if tab:
                        h.evaluate('(x) => openSettingsPage(x)', tab)
                    h.wait_for_timeout(150)
                    if not h.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.segmented button')].every((x) => x.scrollWidth <= x.clientWidth + 1)"):
                        bad.append(s + tab)
            ok(f'{w}: large letters fit {bad}', not bad)
        h.evaluate("Main.onClickSetting('textSize', 'medium'); openSettingsPage('look')")
        h.evaluate('Main.onChangeMotion(false)')
        off = h.evaluate('document.documentElement.dataset.motion')
        h.evaluate('Main.onChangeMotion(true)')
        ok('Bounce turns off and on right away', off == 'reduced' and h.evaluate('document.documentElement.dataset.motion') == 'full')

        # Speed
        rate = lambda: h.evaluate("document.body.animate([{ opacity: 1 }, { opacity: 1 }], 300).playbackRate")
        plain = rate()
        h.evaluate("Main.onClickSetting('speed', 'calm')")
        calm = rate()
        h.evaluate("Main.onClickSetting('speed', 'quick')")
        quick = rate()
        ok(f'Calm is slower and quick is faster {calm, plain, quick}', calm < 1 and plain == 1 and quick > 1)
        ok('Long and endless ones keep their time', h.evaluate("[document.body.animate([{ opacity: 1 }, { opacity: 1 }], 9000), document.body.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 300, iterations: Infinity })].every((x) => { const r = x.playbackRate; x.cancel(); return r === 1; })"))
        h.evaluate("const d = document.createElement('div'); d.id = 'zz'; d.style.cssText = 'transition: opacity 400ms; opacity: 1'; document.body.append(d); d.offsetWidth; d.style.opacity = 0")
        h.wait_for_timeout(120)
        ok('Styles follow it too', h.evaluate("$('zz').getAnimations().every((x) => x.playbackRate > 1)"))

        for w, t_ in ((320, 640), (740, 360), (1280, 800)):
            h.set_viewport_size({'width': w, 'height': t_})
            h.evaluate("Main.onClickSetting('theme', 'night')")
            h.wait_for_timeout(200)
            ok(f'{w}x{t_}: everything fits', h.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#theme-seg button, #night-times input, .look-tile')].every((x) => x.scrollWidth <= x.clientWidth + 1)"))
    finish(lab)


main()
