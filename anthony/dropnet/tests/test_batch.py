"""Picking up big files: the panel with the order, times, half files, sounds, slow tip and battery."""
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        small = [make(f's{i}.bin', 40000 + i) for i in range(4)]
        big, mid = make('big.bin', 160 * MB), make('mid.bin', 30 * MB)
        h = lab.host([big, mid] + small, name='PC')
        r = lab.page('Phone')
        for g in (h, r):
            g.set_viewport_size({'width': 390, 'height': 780})
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 6', timeout=10000)
        ok('the button says how big it all is: ' + r.inner_text('#btn-pick-all'), r.inner_text('#btn-pick-all').startswith('Pick up all files \u00b7 19'))
        ok('no guess before it was measured', 'about' not in r.inner_text('#rx-file-list'))
        r.evaluate('state.rx.rate = 1048576; renderRxList()')
        ok('then big files say how long', 'about 3 min' in r.locator('.file-row', has_text='big.bin').inner_text() and 'about 30 sec' in r.locator('.file-row', has_text='mid.bin').inner_text())
        ok('  small ones do not', 'about' not in r.locator('.file-row', has_text='s1.bin').inner_text())
        ok('  in any language', r.evaluate("(() => { I18N.current = 'de'; const x = aboutTime(3e8); I18N.current = 'en'; return x; })()").count('Min') == 1)

        # The panel, and one that goes first
        r.evaluate('Main.onClickPickUpAll()')
        r.wait_for_function('state.rx.active && state.rx.active.uid === state.rx.files[0].uid && state.rx.active.received > 3e6', timeout=15000)
        r.click('#rx-total .total-text')
        ok('the total opens the panel', r.is_visible('#queue-sheet') and 'big.bin' in r.inner_text('#queue-now-row') and r.locator('#queue-list .queue-row').count() == 5)
        r.locator('#queue-list .queue-row', has_text='s2.bin').locator('button').click()
        r.wait_for_function("[...state.rx.saves.values()].some((x) => x.name === 's2.bin')", timeout=8000)
        ok('Get first: there before the big one', r.evaluate('state.rx.saves.size') == 1)
        r.wait_for_function('state.rx.active && state.rx.active.uid === state.rx.files[0].uid', timeout=8000)
        ok('  the big one goes on where it was', r.evaluate('state.rx.active.base') > 3e6)
        r.evaluate('onSmallFirst(true)')
        ok('small files first', r.evaluate("state.rx.queue.map((q) => nameOf(q.uid))") == ['s0.bin', 's1.bin', 's3.bin', 'mid.bin'])
        r.keyboard.press('Escape')
        ok('Escape closes the panel', r.is_hidden('#queue-sheet'))
        r.evaluate("window.__played = []; window.playSound = (id) => __played.push(id); 0")
        r.wait_for_function('state.rx.saves.size === 6', timeout=60000)
        r.wait_for_timeout(500)
        ok('one sound when everything is there', r.evaluate('__played') == ['harp'])
        ok('all of it arrived whole', sha(big) in downloads(r, 6) and sorted(sha(d.path()) for d in r.dl) == sorted(sha(x) for x in [big, mid] + small))
        ok('the room was measured', r.evaluate('state.rx.rate') > 1e6)
        ok('nothing left: no size on the button', r.inner_text('#btn-pick-all') == 'Pick up all files')

        # A slow connection
        r.evaluate("slow.told = ''; lookForSlow({ size: 1e9, received: 3e7, base: 0, startedAt: Date.now() - 60000 })")
        ok('slow: no tip at once', r.is_hidden('#slow-tip'))
        r.evaluate("slow.since = Date.now() - 16000; lookForSlow({ size: 1e9, received: 3e7, base: 0, startedAt: Date.now() - 60000 })")
        ok('  but after a while', r.is_visible('#slow-tip') and 'router' in r.inner_text('#slow-tip'))
        r.locator('#slow-tip button').click()
        r.evaluate("slow.since = 1; lookForSlow({ size: 1e9, received: 3e7, base: 0, startedAt: Date.now() - 60000 })")
        ok('  once in a room', r.is_hidden('#slow-tip'))

        # A low battery
        r.evaluate("window.__b = { level: 0.12, charging: false }; Object.defineProperty(navigator, 'getBattery', { value: async () => __b, configurable: true }); mayUseBattery(1e9).then((x) => { window.__may = x; }); 0")
        r.wait_for_selector('#ask-overlay:not([hidden])', timeout=3000)
        ok('a low battery is asked about', '12%' in r.inner_text('#ask-text'))
        r.click('#btn-ask-no')
        r.wait_for_function('window.__may === false', timeout=3000)
        ok('  not while charging, nor for small files', r.evaluate("(async () => { const a = await mayUseBattery(1e6); __b.charging = true; return a && await mayUseBattery(1e9); })()"))

        # The room closes in the middle of a big file
        again = make('again.bin', 160 * MB)
        r.evaluate("window.mayFillDisk = async () => true; 0") # this browser has little room
        h.set_input_files('#file-input', [again])
        r.wait_for_function('state.rx.files.length === 7', timeout=10000)
        r.evaluate("onSmallFirst(false); Main.onSaveFile(state.rx.files.find((f) => f.name === 'again.bin').uid)")
        r.wait_for_function('state.rx.active && state.rx.active.received > 8e6', timeout=20000)
        h.evaluate("Main.onClickStop(); if (!$('ask-overlay').hidden) $('btn-ask-yes').click(); 0") # a click would take so long that the file is complete
        r.wait_for_function('!!readPiece()', timeout=15000)
        r.evaluate('Main.onClickHome()')
        ok('half a file is kept: ' + ' '.join(r.inner_text('#piece-card').split())[:70], r.is_visible('#piece-card') and 'again.bin' in r.inner_text('#piece-name'))
        had = r.evaluate('readPiece().saved')
        h.evaluate("Main.onClickHome(); Main.onClickDrop()")
        h.evaluate("state.files = []; renderDropList()")
        h.set_input_files('#file-input', [again])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        lab.join(h, r)
        r.wait_for_function('state.rx.held.size === 1', timeout=10000)
        ok('offered again: it can go on', 'Paused' in r.inner_text('#rx-file-list') and r.evaluate('!readPiece()'))
        n = len(r.dl)
        r.evaluate('resumeRxFile(state.rx.files[0].uid)')
        r.wait_for_function('state.rx.active && state.rx.active.base > 0', timeout=8000)
        ok('  from there', r.evaluate('state.rx.active.base') == had)
        ok('  and it is whole', downloads(r, n + 1)[-1] == sha(again))

        # Sounds
        r.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('sounds'); __played = []")
        r.click('#btn-play-all')
        r.wait_for_function("!$('btn-play-all').disabled", timeout=9000)
        ok('Play all: one after the other', r.evaluate('__played') == ['bells', 'meet', 'meet', 'none', 'harp'] and r.locator('.sound-row-now').count() == 0)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
