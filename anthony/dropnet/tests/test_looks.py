"""Shapes, corners, the waiting blob, and whether everything can be read in every color."""
from common import *

# WCAG contrast of the text on each of these, in the browser's own colors
READ = """() => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const lum = (v) => { const [r, g, b] = rgb(v).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const s = getComputedStyle(document.documentElement);
  return Math.min(...[['tertiary', 'on-tertiary'], ['tertiary-container', 'on-tertiary-container'], ['primary', 'on-primary'], ['primary-container', 'on-primary-container'], ['surface', 'tertiary']].map(([a, b]) => {
    const [x, y] = [lum(s.getPropertyValue('--' + a)), lum(s.getPropertyValue('--' + b))]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }));
}"""


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        worst = h.evaluate('(read) => { const f = eval(read); let w = [99]; for (const theme of ["light", "dark"]) for (const a of ACCENTS) { Object.assign(state.settings, { theme, accent: a.id }); applySettings(); const v = f(); if (v < w[0]) w = [v, theme, a.id]; } return w; }', '(' + READ + ')')
        ok('the second color can be read everywhere: %.1f (%s %s)' % tuple(worst), worst[0] >= 4.5)
        h.evaluate("Object.assign(state.settings, { theme: 'light', accent: 'green' }); applySettings(); Main.onClickSettings(); Main.onClickSettingsTab('look')")
        radius = "parseFloat(getComputedStyle(document.querySelector('#btn-match-device')).borderRadius)"
        seen = []
        for x in ('sharp', 'natural', 'full'):
            h.evaluate("(x) => Main.onClickSetting('corners', x)", x)
            h.wait_for_timeout(700)
            seen.append(h.evaluate(radius))
        ok('Corner style: %s' % seen, seen[0] < seen[1] < seen[2])
        h.evaluate("Main.onClickSetting('corners', 'natural')")
        h.wait_for_timeout(700)
        rest = h.evaluate(radius)
        h.locator('#btn-match-device').scroll_into_view_if_needed()
        b = h.locator('#btn-match-device').bounding_box()
        h.mouse.move(b['x'] + 20, b['y'] + 10)
        h.mouse.down()
        h.wait_for_timeout(500)
        ok('a pressed button changes its shape', h.evaluate(radius) < rest * 0.6)
        h.mouse.move(2, 2)
        h.mouse.up()
        w = [x['width'] for x in (h.locator('#theme-seg button').nth(i).bounding_box() for i in range(3))]
        ok('the chosen one is wider', w[1] > w[2])
        h.evaluate('Main.onClickHome(); Main.onClickDrop()')
        h.set_input_files('#file-input', [make('a.bin', 3000), make('b.bin', 3000), make('c.bin', 3000)])
        rows = h.evaluate("[...document.querySelectorAll('#drop-file-list .file-row')].map((x) => { const s = getComputedStyle(x); return [parseFloat(s.borderTopLeftRadius), parseFloat(s.borderBottomLeftRadius)]; })")
        ok('round ends to a list', rows[0][0] > rows[0][1] and rows[1][0] == rows[1][1] and rows[2][1] > rows[2][0])
        ok('nothing on the page is blurred', h.evaluate("[...document.querySelectorAll('#screens .card, #screens .file-row, #screens .btn')].every((x) => getComputedStyle(x).backdropFilter === 'none')") and 'blur' in h.evaluate("getComputedStyle(document.querySelector('.app-bar')).backdropFilter"))

        # the blob
        h.evaluate("window.keep = openHostPeer; openHostPeer = async (c) => { window.blob = [!$('go-blob').hidden, $('go-blob').getAnimations().length]; return keep(c); }; 0")
        h.click('#btn-go-live')
        h.wait_for_function('state.live')
        ok('a blob while the room opens', h.evaluate('blob') == [True, 1] and h.evaluate("$('go-blob').hidden && !$('go-blob').getAnimations().length"))
        r = lab.page('Phone')
        lab.join(h, r, accept=False)
        r.wait_for_selector('#join-wait-overlay.open', timeout=20000)
        a = r.evaluate("getComputedStyle(document.querySelector('#wait-blob .blob')).clipPath")
        r.wait_for_timeout(700)
        ok('  and while waiting for the sender, it changes', a != r.evaluate("getComputedStyle(document.querySelector('#wait-blob .blob')).clipPath") and 'polygon' in a)
        h.wait_for_function('!!state.activeJoinRequest')
        h.wait_for_timeout(300)
        h.evaluate('Main.onAcceptJoin()')
        r.wait_for_function('!!state.rx.token')
        ok('  then it is gone', r.is_hidden('#pick-blob') and r.is_hidden('#join-wait-overlay') and r.is_hidden('#browse-blob'))
        r.evaluate("state.settings.bounce = false; applySettings(); showBlob('browse-blob', true)")
        ok('  still when motion is off', r.is_visible('#browse-blob') and r.evaluate("document.querySelector('#browse-blob .blob').getAnimations().length") == 0)
        h.evaluate("$('live-code').textContent = 'W M W M W'")
        for g in (h, r):
            g.set_viewport_size({'width': 320, 'height': 640})
            g.wait_for_timeout(200)
        ok('the big code fits the smallest phone', h.evaluate("document.documentElement.scrollWidth <= innerWidth && $('live-code').scrollWidth <= $('live-code').parentElement.clientWidth + 2") and r.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
