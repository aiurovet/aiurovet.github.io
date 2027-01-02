"""The accent color of the device and of the wallpaper."""
from common import *

PICTURE = """(colors) => { const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'); colors.forEach(([color, from, to]) => { x.fillStyle = color; x.fillRect(0, from * 1.2, 120, (to - from) * 1.2); });
  return new Promise((r) => c.toBlob((b) => r(Main.onWallpaperChosen([new File([b], 'a.png', { type: 'image/png' })])))); }"""
REAL = "void (window.getComputedStyle = ((old) => (el, ...x) => el.style && el.style.color.toLowerCase() === 'accentcolor' ? { color: 'rgb(200, 30, 90)' } : old(el, ...x))(window.getComputedStyle))"


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        hue = lambda: h.evaluate('[state.settings.accentSource, Math.round(getActiveAccent().hue)]')
        primary = lambda: h.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--primary')")
        note = lambda: h.evaluate("$('accent-source-note').textContent")
        h.evaluate("Main.onClickSettings(); openSettingsPage('look')")
        h.wait_for_timeout(500)

        h.click('#btn-match-device')
        h.wait_for_timeout(300)
        ok('a browser that tells nothing: the color stays, and it says so', hue()[0] == 'manual' and 'secret' in note())
        before = primary()
        h.click('#btn-match-wallpaper')
        h.wait_for_timeout(900)
        ok('no wallpaper: it shows where they are', hue()[0] == 'manual' and h.evaluate("(() => { const r = $('wallpaper-row').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; })()"))

        wrong = []
        for w, want in h.evaluate("Object.entries(WALLPAPERS).map(([k, v]) => [k, v.hue])"):
            h.evaluate("state.settings.accentSource = 'manual'; applySettings(true)")
            h.evaluate("(w) => Main.onClickWallpaper(w)", w)
            h.click('#btn-match-wallpaper')
            h.wait_for_timeout(120)
            if hue() != ['wallpaper', want]:
                wrong.append((w, want, hue()))
        ok('every wallpaper gives its color %s' % wrong, not wrong)
        h.wait_for_timeout(700)
        ok('the whole page changed, and the button shows it', primary() != before and h.get_attribute('#btn-match-wallpaper', 'aria-pressed') == 'true')
        h.evaluate("Main.onClickWallpaper('ocean')")
        h.wait_for_timeout(200)
        ok('it goes along with the next wallpaper', hue() == ['wallpaper', 200])

        h.evaluate(PICTURE, [['#9a9a9a', 0, 60], ['#e01818', 60, 100]])
        h.wait_for_timeout(300)
        ok('red in an own picture (0 is a color too) %s' % hue(), hue()[0] == 'wallpaper' and (hue()[1] <= 6 or hue()[1] >= 354))
        h.evaluate("Main.onClickAccent(ACCENTS[3].id); state.customWallpaperHue = undefined") # as after a look or a backup
        h.click('#btn-match-wallpaper')
        h.wait_for_timeout(300)
        ok('also when it has to look at it first %s' % hue(), hue()[0] == 'wallpaper' and (hue()[1] <= 6 or hue()[1] >= 354))
        h.evaluate(PICTURE, [['#2456d8', 0, 55], ['#f0c020', 55, 75], ['#fafafa', 75, 100]])
        h.wait_for_timeout(300)
        ok('the color there is most of, no mix %s' % hue(), 212 <= hue()[1] <= 232)
        h.evaluate("Main.onClickAccent(ACCENTS[3].id)")
        h.evaluate(PICTURE, [['#777777', 0, 50], ['#101010', 50, 100]])
        h.click('#btn-match-wallpaper')
        h.wait_for_timeout(300)
        ok('a gray picture has none: it says so', hue()[0] == 'manual' and h.evaluate("document.body.innerText.includes('no color to match')"))

        h.evaluate(REAL)
        h.click('#btn-match-device')
        h.wait_for_timeout(300)
        ok('a browser that tells: the color of the device %s' % hue(), hue() == ['device', 339] and 'secret' not in note())
        h.evaluate("window.getComputedStyle = ((old) => (el, ...x) => el.style && el.style.color.toLowerCase() === 'accentcolor' ? { color: 'rgb(20, 160, 40)' } : old(el, ...x))(window.getComputedStyle); followDevice()")
        ok('and a new one later', hue() == ['device', 129])
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
