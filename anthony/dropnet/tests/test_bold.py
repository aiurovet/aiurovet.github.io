"""The bold look, the tiny preview, joining and leaving, About and the sets of sounds."""
from common import *


RATIO = """(pairs) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const lum = (x) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const s = getComputedStyle(document.documentElement); const v = (n) => s.getPropertyValue(n).trim();
  return pairs.map(([a, b]) => { const [x, y] = [lum(v(a)), lum(v(b))]; return [a + ' on ' + b, +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2)]; }); }"""
# What should be the first color, but is not
GROUNDS = """() => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (x) => { c.clearRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const s = getComputedStyle(document.documentElement); const first = rgba(s.getPropertyValue('--primary'));
  return ['.app-bar', '.action-card', '.dropzone', '#btn-go-live'].filter((q) => { const b = rgba(getComputedStyle(document.querySelector(q)).backgroundColor); return b[3] < 180 || [0, 1, 2].some((i) => Math.abs(b[i] - first[i]) > 6); }); }"""
PAIRS = [['--on-surface', '--surface'], ['--on-surface', '--bo-b'], ['--on-surface-variant', '--surface'], ['--on-surface-variant', '--bo-b'], ['--on-primary', '--primary'], ['--on-secondary-container', '--secondary-container'],
         ['--on-surface', '--surface-container-highest'], ['--on-tertiary-container', '--tertiary-container'], ['--bo-yu', '--bo-y'], ['--bo-on-field', '--bo-field'], ['--bo-y', '--bo-field'], ['--on-primary-container', '--primary-container']]


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        ds = lambda k: h.evaluate('(k) => document.documentElement.dataset[k]', k)
        ok('starts with both', ds('style') == 'both' and ds('bold') == 'on' and ds('glass') == 'on')
        weak = []
        for theme in ('light', 'dark'):
            for power in ('calm', 'vivid', 'loud'):
                h.evaluate('([t, p]) => { Object.assign(state.settings, { theme: t, power: p }); applySettings(true); }', [theme, power])
                for hue in range(0, 360, 20):
                    for strength in (0, 100):
                        h.evaluate("([x, y]) => { Object.assign(state.settings, { accentSource: 'own', ownHue: x, ownStrength: y }); applySettings(true); }", [hue, strength])
                        weak += [(theme, power, hue, strength, *x) for x in h.evaluate(RATIO, PAIRS) if x[1] < (3 if x[0].startswith('--bo-y on') else 4.5)]
        ok('every color can be read on its ground, for all accents %s' % weak[:3], not weak)
        h.add_style_tag(content='* { transition: none !important }')
        bad = []
        for style in ('bold', 'both'):
            for glass in ('off', 'soft', 'ultra'):
                for wall in ('none', 'sunset', 'night', 'citrus'):
                    for theme in ('light', 'dark'):
                        h.evaluate("([s, g, w, t]) => { Object.assign(state.settings, { style: s, glass: g, wallpaper: w, theme: t, power: 'vivid', accentSource: 'manual' }); applySettings(true); }", [style, glass, wall, theme])
                        bad += [(style, glass, wall, theme, x) for x in h.evaluate(GROUNDS)]
        ok('bars and cards keep their ground with every wallpaper %s' % bad[:3], not bad)
        h.evaluate("Object.assign(state.settings, { glass: 'soft', wallpaper: 'none', theme: 'light', power: 'vivid', accentSource: 'manual' }); applySettings(true)")
        h.evaluate("Main.onClickSetting('style', 'bold')")
        ok('Bold: no glass', ds('glass') == 'off' and ds('bold') == 'on')
        h.evaluate("Main.onClickSetting('style', 'glass')")
        ok('Glass: as before', ds('glass') == 'on' and ds('bold') == 'off' and h.evaluate("getComputedStyle(document.querySelector('.bold-title')).display") == 'none')
        h.evaluate("Main.onClickSetting('style', 'both'); Main.onClickSetting('easyRead', true)")
        ok('Easy to read: plain', ds('bold') == 'off' and not h.evaluate("$('bold-easy').hidden"))
        h.evaluate("Main.onClickSetting('easyRead', false)")

        # Home grows into the page, the title goes up into the bar
        h.click('.action-card >> nth=0')
        h.wait_for_timeout(100)
        ok('the card grows into the page', h.locator('.bold-grow').count() == 1)
        h.wait_for_timeout(1700)
        ok('  and is gone again', h.locator('.bold-grow').count() == 0 and h.evaluate('currentScreen()') == 'drop')
        ok('large title', h.is_visible('#screen-drop .bold-title') and ds('titled') == 'on')
        ok('a sleepy face while there is nothing', h.locator('#screen-drop .nap:visible').count() == 1)
        h.set_input_files('#file-input', [make('a%02d.bin' % i, 900) for i in range(14)])
        h.wait_for_timeout(1400)
        ok('  it left', h.locator('.nap:visible').count() == 0)
        h.evaluate('window.scrollTo(0, 400)')
        h.wait_for_timeout(300)
        ok('scrolled: the bar has the title', ds('titled') == 'off')

        # Trying it out without saving
        h.evaluate("Main.onClickSettings(); openSettingsPage('look')")
        h.wait_for_timeout(500)
        ok('the tiny DropNet has nothing to compare yet', h.is_disabled('#btn-tiny'))
        h.click('#shape-row button >> nth=1')
        h.evaluate("Main.onClickWallpaper('ocean')")
        h.evaluate('scrollTo(0, 0)') # it went away with the page
        h.wait_for_timeout(200)
        box = h.locator('#tiny-screens').bounding_box()
        h.mouse.move(box['x'] + 40, box['y'] + 60)
        h.mouse.down()
        h.wait_for_timeout(450) # a tap turns the page
        ok('held: as it was', h.evaluate("[state.settings.shape, state.settings.wallpaper, JSON.parse(localStorage.getItem(SETTINGS_KEY)).wallpaper]") == ['cookie', 'none', 'ocean'])
        h.mouse.up()
        h.wait_for_timeout(100)
        ok('  let go: back again', h.evaluate("[state.settings.shape, state.settings.wallpaper]") == ['clover', 'ocean'])
        h.evaluate("Main.onClickWallpaper('none'); Main.onClickSetting('shape', 'cookie')")

        # About
        h.evaluate("openSettingsPage('about')")
        h.wait_for_timeout(700)
        ok('About: 8 devices, 10 rows, all types twice', h.evaluate("[document.querySelectorAll('.ab-devices > div').length, document.querySelectorAll('.ab-side tbody tr').length, document.querySelectorAll('.ab-belt button').length]") == [8, 10, 38])
        ok('every ending of a tool is on a card', h.evaluate("""TOOL_KINDS.every((x) => { const all = x.ends.source.match(/[a-z0-9?|()\\\\]+/g).join(''); return all && ABOUT_TYPES.some(([, , , a, b]) => [...a.split(' '), ...b.split(' ')].some((e) => e && x.ends.test('x.' + e))); }) && ABOUT_TYPES.every(([, , , a]) => a.split(' ').every((e) => TOOL_KINDS.some((x) => x.ends.test('x.' + e)) || TYPE_BY_ENDING[e] || RAW_ENDS.test('x.' + e) || PSD_ENDS.test('x.' + e) || TIFF_ENDS.test('x.' + e)))"""))
        for typed, words in (('cr3', 'Yes, .cr3 opens'), ('Holiday.JPEG', 'Yes, .jpeg opens'), ('rar', 'It can still send .rar')):
            h.fill('#about-ending', typed)
            ok('"%s"' % typed, words in h.inner_text('#about-answer'))
        h.fill('#about-ending', '<img src=x>')
        ok('  only letters and digits are taken', h.locator('#about-answer img').count() == 0)
        h.fill('#about-ending', 'psd')
        h.click('.ab-answer')
        ok('its card', h.is_visible('#type-card') and '.psb' in h.inner_text('#type-card'))
        h.keyboard.press('Escape')
        ok('  Escape closes only the card', h.is_hidden('#type-overlay') and h.evaluate('state.settingsTab') == 'about')
        h.evaluate("openSettingsPage('sounds')")
        ok('About rests when it is not seen', h.evaluate('aboutNow.timers.length') == 0)
        h.evaluate("window.__p = []; playSet = (...x) => __p.push(x)")
        h.click('#soundset-seg button >> nth=2')
        ok('one set for everything, a quiet chat stays quiet', h.evaluate("[state.settings.soundFiles, state.settings.soundJoin, state.settings.soundLeave, state.settings.soundDone, state.settings.soundChat]") == ['quick', 'quick', 'quick', 'quick', 'none'])

        # Two come, one goes
        h.evaluate("Main.onClickDrop(); Main.onClickGoLive()")
        h.wait_for_function('state.live', timeout=20000)
        a, b = lab.page('Nia'), lab.page('Leo')
        lab.join(h, a, show=True)
        ok('the first one: a big show, on both sides', h.is_visible('#arrive') and 'Nia' in h.inner_text('#arrive-title') and a.is_visible('#arrive'))
        ok('  with the sound of joining', h.evaluate("__p.some((x) => x[1] === 'soundJoin')"))
        h.click('#arrive')
        ok('  a tap ends it', h.is_hidden('#arrive'))
        lab.join(h, b, show=True)
        ok('the second one: a small one', h.is_hidden('#arrive') and h.evaluate('state.devices.size') == 2)
        h.wait_for_timeout(600)
        b.evaluate('Main.onClickBack()')
        b.wait_for_timeout(300)
        if b.is_visible('#ask-overlay'):
            b.click('#ask-yes')
        h.wait_for_function("__p.some((x) => x[1] === 'soundLeave')", timeout=15000)
        ok('someone leaves: it floats away', h.locator('.leave').count() == 1 and h.evaluate('state.devices.size') == 1)

        # A file opens out of its shape
        p = h.evaluate("""async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#284'; x.fillRect(0, 0, 400, 300); const blob = await new Promise((r) => c.toBlob(r)); Main.onFilesChosen([new File([blob], 'Green.png', { type: 'image/png' })]); return true; }""")
        h.wait_for_timeout(1500)
        h.locator('.file-row', has_text='Green.png').locator('.file-icon').click()
        ok('a file grows out of its shape', p and h.evaluate("document.querySelector('.join-request-overlay.is-growing') !== null"))
        h.wait_for_timeout(900)
        ok('  and stands still', h.evaluate("document.querySelector('.join-request-overlay.is-growing') === null"))
        h.evaluate("document.querySelector('#preview-overlay:not([hidden])') ? closePreview() : closeTool()")
        h.evaluate("Main.onClickSetting('bounce', false); showLeaving('X'); greetDevice('X', true)")
        ok('without Bounce effects nothing flies', h.is_hidden('#arrive'))

        # A laptop that runs Android is no phone
        ok('a Googlebook is a laptop, a phone is none', h.evaluate("[platformInfo('Mozilla/5.0 (Linux; Android 17) Chrome/150 Safari').icon, platformInfo('Mozilla/5.0 (Linux; Android 17) Chrome/150 Mobile Safari').icon, platformInfo('X11; CrOS x86_64').label]")[1:] == ['phone', 'Chromebook'])
        for w in (320, 360, 1280):
            h.set_viewport_size({'width': w, 'height': 760})
            wide = [s for s in ('home', 'drop', 'pick', 'learn', 'settings') if h.evaluate("(s) => { showScreen(s); return document.documentElement.scrollWidth > innerWidth; }", s)]
            ok('fits into %d' % w, not wide)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
