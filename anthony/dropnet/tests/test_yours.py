"""A color of your own, the look of the room code, sounds, and the stats."""
from common import *

CONTRAST = """([a, b]) => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const light = (x) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); const p = [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]; };
  const css = getComputedStyle(document.documentElement); const [x, y] = [a, b].map((n) => light(css.getPropertyValue(n)));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }"""
SPY = "window.__tones = []; const make = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { __tones.push(1); return make.call(this); }; const src = AudioContext.prototype.createBufferSource; AudioContext.prototype.createBufferSource = function () { __tones.push('own'); return src.call(this); }; 0"


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')

        # Color
        h.evaluate("Main.onClickAccent('blue'); Main.onClickSettings(); Main.onClickSettingsTab('look')")
        h.wait_for_timeout(300)
        ok('sliders only when it is used', h.is_hidden('#own-color'))
        h.click('#btn-own-color')
        h.wait_for_timeout(900)
        ok('starts from the color you have', h.input_value('#own-hue') == '215' and h.is_visible('#own-color'))
        h.locator('#own-hue').fill('55')
        h.wait_for_timeout(200)
        ok('every part takes it', h.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--primary').startsWith('hsl(55 ')") and 'your own' in h.inner_text('#accent-source-note'))
        worst = 99
        for dark in ('light', 'dark'):
            h.evaluate("(m) => { state.settings.theme = m; }", dark)
            for strong in (0, 100):
                for hue in range(0, 360, 20):
                    h.evaluate('([h, s]) => { state.settings.ownHue = h; state.settings.ownStrength = s; applySettings(true); }', [hue, strong])
                    worst = min(worst, *(h.evaluate(CONTRAST, x) for x in (['--primary', '--on-primary'], ['--primary', '--surface'], ['--primary-container', '--on-primary-container'], ['--tertiary', '--surface'])),
                                *(h.evaluate(CONTRAST, [f'--rain-{i}', '--surface-container']) for i in range(5)))
        ok(f'any color can be read ({worst:.1f})', worst >= 4.5)
        h.evaluate("state.settings.theme = 'light'; state.settings.ownHue = 55; state.settings.ownStrength = 80; saveSettings(); applySettings()")
        h.reload()
        h.wait_for_timeout(1500)
        ok('kept', h.evaluate("getActiveAccent().hue === 55 && getActiveAccent().chroma === 0.8"))
        h.evaluate("Main.onClickAccent('green')")
        h.wait_for_timeout(700)
        ok('and back to a ready-made one', h.evaluate("getActiveAccent().id === 'green'"))

        # Room code
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('look')")
        plain = h.evaluate("getComputedStyle($('code-sample')).fontFamily")
        h.click('#codefont-seg [data-value="typewriter"]')
        h.click('#codecolor-seg [data-value="rainbow"]')
        h.locator('label:has(#set-codetiles)').click()
        ok('the sample shows it', h.evaluate("getComputedStyle($('code-sample')).fontFamily") != plain and h.evaluate("new Set([...document.querySelectorAll('#code-sample .code-letter')].map((x) => getComputedStyle(x).color)).size") == 5)
        h.evaluate("Main.onClickHome(); Main.onClickDrop()")
        h.set_input_files('#file-input', [make('a.bin', 6 * MB), make('b.bin', 1000)])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        ok('the room has it too', h.inner_text('#live-code').replace(' ', '') == h.evaluate('state.code') and h.locator('#live-code .code-letter').count() == 5)
        fits = []
        h.set_viewport_size({'width': 320, 'height': 640})
        h.evaluate("showCode($('live-code'), 'WMWMW')")
        for font in ('round', 'typewriter', 'classic', 'block'):
            for tiles in (True, False):
                h.evaluate("([f, t]) => { state.settings.codeFont = f; state.settings.codeTiles = t; applySettings(true); }", [font, tiles])
                h.wait_for_timeout(60)
                fits.append(h.evaluate("$('live-code').scrollWidth <= $('live-code').parentElement.clientWidth && document.documentElement.scrollWidth <= innerWidth"))
        ok('every kind fits the smallest phone', all(fits))
        h.set_viewport_size({'width': 1280, 'height': 720})
        h.evaluate("showCode($('live-code'), state.code)")

        # Sounds
        h.evaluate(SPY)
        r = lab.page('Phone')
        r.evaluate(SPY)
        r.evaluate("Main.onClickSettings()")
        r.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('sounds')")
        r.select_option('#set-soundFiles', 'arcade')
        ok('choosing plays it', r.evaluate('__tones.length') == 2)
        r.evaluate("$('set-soundChat').value")
        ok('chat has none at first', r.input_value('#set-soundChat') == 'none')
        r.select_option('#set-soundChat', 'pop')
        r.select_option('#set-soundFiles', 'none')
        r.evaluate('__tones.length = 0; navHome()')
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 2')
        r.wait_for_timeout(500)
        heard = r.evaluate('__tones.length')
        h.evaluate("__tones.length = 0; postChat('Hello')")
        r.wait_for_function('state.chat.length === 1')
        r.wait_for_timeout(300)
        ok('a message pops here, files stay quiet', r.evaluate('__tones.length') == heard + 1)
        ok('  and the writer hears nothing', h.evaluate('__tones.length') == 0)

        # A sound of your own
        r.evaluate("""navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(); const o = c.createOscillator(); const g = c.createGain(); g.gain.value = window.__loud; const d = c.createMediaStreamDestination(); o.connect(g); g.connect(d); o.start(); return d.stream; }; window.__loud = 0;""")
        r.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('sounds')")
        ok('nothing recorded yet', r.is_hidden('#btn-own-play') and r.locator('#set-soundFiles option[value=own]').count() == 0)
        r.click('#btn-own-record')
        r.wait_for_function("ownSound.step === 'recording'")
        r.wait_for_timeout(500)
        r.click('#btn-own-record')
        r.wait_for_function("$('toast').textContent.includes('Nothing was heard')", timeout=8000)
        ok('silence is not kept', r.evaluate("!localStorage.getItem('dropnet-sound')"))
        r.evaluate('window.__loud = 0.4')
        r.click('#btn-own-record')
        r.wait_for_function("ownSound.step === 'recording'")
        ok('  it shows how long is left', r.is_visible('#own-sound-bar') and r.inner_text('#btn-own-record') == 'Stop')
        r.wait_for_function("ownSound.step === '' && !!localStorage.getItem('dropnet-sound')", timeout=9000)
        ok('ends by itself after 3 seconds', r.is_visible('#btn-own-play') and r.evaluate('ownSound.buffer.duration') < 3.6)
        r.evaluate('__tones.length = 0')
        r.select_option('#set-soundJoin', 'own')
        r.wait_for_function("__tones.includes('own')")
        ok('  and can be chosen', r.evaluate("state.settings.soundJoin === 'own'"))
        ok('  it is not in a backup', r.evaluate("!JSON.stringify(makeBackup(['settings', 'history'])).includes('base64')"))
        r.click('#btn-own-forget')
        ok('  removed: back to the usual one', r.evaluate("state.settings.soundJoin") == 'two' and r.is_hidden('#btn-own-play'))

        # Stats
        r.evaluate('Main.onClickBack(); Main.onClickPickUpAll()')
        r.wait_for_function('state.rx.saves.size === 2', timeout=30000)
        h.wait_for_function('readStats().out === 2')
        a, b = r.evaluate('readStats()'), h.evaluate('readStats()')
        ok('both sides are counted', a['in'] == 2 and a['inBytes'] == 6 * MB + 1000 and b['outBytes'] == 6 * MB + 1000 and b['rooms'] == 1 and a['big'] == 6 * MB)
        ok('  with the speed, and no names', a['fast'] > 100000 and 'a.bin' not in r.evaluate("localStorage.getItem('dropnet-stats')"))
        r.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('history')")
        r.wait_for_timeout(300)
        cells = r.inner_text('#stats-cells')
        ok('shown in the settings', 'Received\n2\n6.0 MB' in cells and r.locator('.stat-day').count() == 7 and r.locator('.stat-day i:not(.is-empty)').count() == 1)
        r.locator('#stats-card .btn.danger').click()
        r.click('#btn-ask-yes')
        r.wait_for_timeout(200)
        ok('can start again, without the history', r.evaluate("readStats().in === 0 && readHistory().length === 2") and r.is_hidden('#stats-week'))
        z = lab.page('Old')
        z.evaluate("localStorage.removeItem('dropnet-stats'); localStorage.setItem('dropnet-history', JSON.stringify([{ dir: 'out', name: 'x', size: 500, who: '', at: Date.now() - 86400000 }, { dir: 'in', name: 'y', size: 700, who: '', at: Date.now() }]))")
        s = z.evaluate('readStats()')
        ok('the first time it starts with what the history knows', s['out'] == 1 and s['inBytes'] == 700 and len(s['days']) == 2)
        z.evaluate("localStorage.setItem('dropnet-stats', '{\"out\":\"<b>\",\"days\":{\"x\":1}}'); localStorage.setItem('dropnet-settings', JSON.stringify({ ownHue: 'red', codeFont: 'x', soundFiles: 'constructor', accentSource: 'own' })); loadSettings(); applySettings()")
        ok('odd values are put right', z.evaluate("readStats().out === 0 && state.settings.ownHue === 150 && state.settings.codeFont === 'round' && state.settings.soundFiles === 'bells'"))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
