"""Personal bests, the numbers of each trusted device, stats as a picture, and Wi-Fi without a room."""
from common import *
from test_trusted import know

PAIR = 'readPairStats()[trustedPairs()[0].id]'


def main():
    with Lab() as lab:
        ok = lab.check
        h, r, x = lab.page('PC'), lab.page('Phone'), lab.page('Stranger')
        know(h, 'PC', r, 'Phone')

        # Wi-Fi from the start screen
        h.evaluate('Main.onClickHome()')
        h.click('#btn-home-wifi')
        ok('Wi-Fi from the start screen', h.is_visible('#wifi-form') and h.evaluate('!state.live'))
        h.fill('#wifi-name', 'Home net')
        h.fill('#wifi-password', 'secret-123')
        h.click('#btn-wifi-qr')
        ok('  the code, without the step for a room', h.is_visible('#wifi-qr') and h.is_hidden('#btn-wifi-step1') and h.is_hidden('#btn-wifi-step2') and h.inner_text('#wifi-shown') == 'Home net')
        ok('  the keyboard is on it', h.evaluate("document.activeElement.id") == 'wifi-qr-button')
        h.click('#wifi-show .btn.filled')
        h.wait_for_selector('#ask-overlay:not([hidden])')
        h.click('#btn-ask-no')
        ok('  nothing is kept unasked', h.evaluate("localStorage.getItem('dropnet-wifi')") is None and h.input_value('#wifi-password') == '')

        # and from the icon of the app
        g = lab.page('', query='?go=wifi', settle=900)
        ok('Wi-Fi from the icon', g.is_visible('#wifi-overlay') and '?' not in g.url)
        ok('  in the list of its menu, off at first', g.evaluate("iconMenu().some((m) => m.id === 'wifi' && !m.on)") and g.evaluate("fetch('ux/images/shortcut-wifi.png').then((x) => x.ok)"))
        g.close()

        # Stats of a trusted device
        h.set_input_files('#file-input', [make(f't{i}.bin', 6 * MB + i) for i in range(4)])
        h.evaluate('Main.onClickDrop(); Main.onClickGoLive()')
        h.wait_for_function('state.live')
        lab.join(h, r, accept=False)
        r.wait_for_function('state.rx.pair && state.rx.files.length === 4', timeout=15000)
        lab.join(h, x)
        for p in (r, x):
            p.evaluate('Main.onClickPickUpAll()')
            p.wait_for_function('state.rx.saves.size === 4', timeout=40000)
        h.wait_for_function(f'({PAIR} || {{}}).out === 4', timeout=5000)
        ok('counted on the sender, only for the trusted one', h.evaluate(PAIR + '.outBytes') == 4 * 6 * MB + 6 and h.evaluate('readStats().out') == 8 and h.evaluate('Object.keys(readPairStats()).length') == 1)
        ok('  and on the one that picks up, with the speed', r.evaluate(PAIR + '.in') == 4 and r.evaluate(PAIR + '.fast') > 0)
        ok('  not on a stranger', x.evaluate("localStorage.getItem('dropnet-pair-stats')") is None)
        r.set_input_files('#file-input', [make('back.bin', 70000)])
        h.wait_for_function('state.guestFiles.length === 1')
        h.wait_for_timeout(800)
        h.evaluate("Main.onSaveFile(state.guestFiles[0].uid)")
        h.wait_for_function(f'{PAIR}.in === 1', timeout=10000)
        r.wait_for_function(f'{PAIR}.out === 1', timeout=10000)
        ok('the other way round too', True)
        x.wait_for_function("state.rx.files.length === 5")
        x.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'back.bin').uid)")
        x.wait_for_function('state.rx.saves.size === 5', timeout=15000)
        r.wait_for_timeout(800)
        ok('what a third device takes is not theirs', r.evaluate(PAIR + '.out') == 1)
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('trusted')")
        h.locator('#trusted-list .person-open').click()
        text = h.inner_text('#device-stats')
        ok('shown on its card: ' + ' '.join(text.split()), h.is_visible('#device-stats') and '24.0 MB' in text and 'today' in text)
        h.evaluate('closeDevice(); removePair(trustedPairs()[0].id)')
        ok('gone with the device', h.evaluate("localStorage.getItem('dropnet-pair-stats')") is None and h.evaluate('readStats().out') == 8)
        r.evaluate("localStorage.setItem('dropnet-pair-stats', JSON.stringify({ zz: { out: 5 }, [trustedPairs()[0].id]: { out: -4, in: 'x', at: 1e12 } }))")
        ok('odd values are put right', r.evaluate('Object.keys(readPairStats()).length') == 1 and r.evaluate(PAIR + '.out') == 0 and r.evaluate(PAIR + '.in') == 0)

        # Personal best
        x.evaluate("clearTimeout(best.timer); best.fast = best.big = 0; window.__signs = []; const show = eggSign; window.eggSign = (html, ...more) => { __signs.push(html); return show(html, ...more); }; saveStats(emptyStats()); addHistory('in', 'a', 60 * 1048576, '', 9e6); addHistory('in', 'b', 70 * 1048576, '', 2e7)")
        x.wait_for_timeout(2000)
        ok('no cheering for the first ones', x.evaluate('__signs.length') == 0)
        x.evaluate("addHistory('in', 'c', 6 * 1048576, '', 1e6); addHistory('in', 'c', 6 * 1048576, '', 3e7); addHistory('in', 'd', 90 * 1048576, '', 4e7)")
        x.wait_for_selector('.egg-sign.is-best', timeout=4000)
        ok('one cheer for a batch: ' + ' '.join(x.inner_text('.egg-sign').split()), x.evaluate('__signs.length') == 1 and 'fastest' in x.inner_text('.egg-sign') and '38.1 MB/s' in x.inner_text('.egg-sign'))
        x.evaluate("addHistory('out', 'e', 200 * 1048576, '')")
        x.wait_for_function('__signs.length === 2', timeout=4000)
        ok('the biggest file, also sent: ' + ' '.join(x.inner_text('.egg-sign').split()), 'biggest' in x.inner_text('.egg-sign') and '200' in x.inner_text('.egg-sign'))
        x.evaluate("addHistory('in', 'f', 6 * 1048576, '', 4.1e7); addHistory('in', 'g', 100 * 1048576, '', 1e6)")
        x.wait_for_timeout(2000)
        ok('hardly faster, or smaller: nothing', x.evaluate('__signs.length') == 2)

        # As a picture
        x.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('history')")
        x.click('#btn-stats-picture')
        x.wait_for_selector('#stats-overlay.open')
        x.wait_for_function("$('stats-picture').naturalWidth === 1080 && $('stats-picture').naturalHeight === 1350")
        ok('a picture of them', x.evaluate('statsCard.blob.type') == 'image/png')
        n = len(x.dl)
        x.locator('#stats-overlay button', has_text='Save picture').click()
        x.wait_for_timeout(600)
        ok('  saved', len(x.dl) == n + 1 and x.dl[-1].suggested_filename == 'DropNet stats.png')
        x.click('#btn-stats-copy')
        x.wait_for_function("$('toast').textContent === 'Picture copied'", timeout=4000)
        ok('  copied', x.evaluate("navigator.clipboard.read().then((c) => c[0].types.join())") == 'image/png')
        x.evaluate("window.__share = null; navigator.canShare = () => true; navigator.share = async (d) => { __share = d.files[0].name; }; closeStatsPicture(); openStatsPicture()")
        x.wait_for_selector('#btn-stats-share:visible')
        ok('one button to share, nothing double', x.locator('#stats-overlay .btn:visible').all_inner_texts() == ['Close', 'Save picture', 'Share'])
        x.click('#btn-stats-share')
        ok('  shared', x.evaluate('__share') == 'DropNet stats.png')
        x.keyboard.press('Escape')
        x.wait_for_timeout(500)
        ok('Escape closes it', x.is_hidden('#stats-overlay') and x.is_visible('#stats-card'))
        ok('nothing sticks out', all(p.evaluate('document.documentElement.scrollWidth <= innerWidth') for p in (h, r, x)))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
