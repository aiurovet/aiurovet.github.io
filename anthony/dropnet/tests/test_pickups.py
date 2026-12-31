"""Larger pick-ups: the button, the total, what failed, the summary for both, thanks; the same file twice and the date of a photo."""
from common import *
from PIL import Image


def jpg(name, when, color, place=False):
    p = make(name, 10)
    im, e = Image.new('RGB', (320, 240), color), Image.Exif()
    if when:
        e.get_ifd(0x8769)[0x9003] = when
    if place:
        e.get_ifd(0x8825)[1] = 'S'
        e.get_ifd(0x8825)[2] = (37.0, 48.0, 51.0)
    im.save(p, exif=e)
    return p


def main():
    with Lab() as lab:
        ok = lab.check
        pics = [jpg(f'pic{i:02d}.jpg', '2020:0%d:15 10:00:00' % (i % 9 + 1), (i * 20, 90, 120), True) for i in range(9)]
        h = lab.host(pics + [make('a.pdf', 5000), make('b.bin', 4000)], name='PC')
        r = lab.page('Phone')
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 11', timeout=10000)
        h.wait_for_function("state.files.filter((f) => f.taken && f.taken < Date.parse('2021-01-01')).length === 9", timeout=5000)

        # Dates
        r.wait_for_function("state.rx.files.filter((f) => f.taken && f.taken < Date.parse('2021-01-01')).length === 9", timeout=5000)
        ok('the day a photo was taken', r.evaluate("new Date(state.rx.files.find((f) => f.name === 'pic02.jpg').taken).getMonth()") == 2)
        ok('  shared without the place', r.evaluate("Object.keys(state.rx.files[0]).every((k) => !/gps|place|lat/i.test(k))"))
        r.evaluate("Main.onClickSetting('sort', 'date')")
        names = r.evaluate("sortFiles(state.rx.files).map((f) => f.name)")
        ok('sorted by it, newest first, others last', names[0] == 'pic08.jpg' and names[8] == 'pic00.jpg' and set(names[9:]) == {'a.pdf', 'b.bin'})
        r.evaluate("Main.onClickSetting('sort', 'added')")
        ok('  broken photos do no harm', r.evaluate("Promise.all([[0xff, 0xd8, 0xff, 0xe1, 0, 20, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x49, 0x49, 42, 0, 255, 255, 255, 255], [0xff, 0xd8], [1, 2, 3]].map((x) => takenAt(new Blob([new Uint8Array(x)])).catch(() => 0))).then((x) => x.every((v) => v === 0))"))

        # The button says what it takes
        ok('button: everything', r.inner_text('#btn-pick-all').startswith('Pick up all files \u00b7 '))
        r.evaluate("state.rx.filter = 'images'; renderRxList()")
        ok('button: only photos', r.inner_text('#btn-pick-all') .startswith('Pick up: Images (9) \u00b7 '))
        r.evaluate("Main.onClickPickUpAll()")
        r.wait_for_function('state.rx.saves.size === 9', timeout=20000)
        r.wait_for_timeout(500)
        ok('  and nothing more', r.evaluate('state.rx.saves.size') == 9)
        ok('  then it is off', r.is_disabled('#btn-pick-all') and r.inner_text('#btn-pick-all') == 'Pick up: Images (0)')
        r.evaluate("state.rx.filter = 'all'; renderRxList()")
        ok('calm again afterwards', not r.evaluate("document.body.classList.contains('is-rushing')"))

        # Rows are kept
        r.evaluate("window.__row = document.querySelector('#rx-file-list .file-row'); renderRxList()")
        ok('a row that did not change stays', r.evaluate("__row === document.querySelector('#rx-file-list .file-row')"))
        r.evaluate("Main.onChangeLang('de')")
        r.wait_for_timeout(600)
        ok('  but follows the language', r.inner_text('#rx-file-list .file-btn') == 'Erneut speichern' or r.evaluate("__row !== document.querySelector('#rx-file-list .file-row')"))
        r.evaluate("Main.onChangeLang('en')")
        r.wait_for_timeout(600)

        # What failed: one button
        for i in range(2):
            h.set_input_files('#file-input', [make(f'more{j}.bin', 3000 + j) for j in range(12)] if not i else [])
        r.wait_for_function('state.rx.files.length === 23', timeout=10000)
        h.evaluate("state.files.filter((f) => /^more[0-2]\\./.test(f.name)).forEach((f) => { f.was = f.file; f.file = { size: f.size, slice: () => ({ arrayBuffer: () => Promise.reject(new Error('gone')) }), arrayBuffer: () => Promise.reject(new Error('gone')), stream: () => { throw new Error('gone'); } }; })")
        r.evaluate("Main.onClickPickUpAll()")
        r.wait_for_function('state.rx.failed.size >= 3 && !state.rx.queue.length && !state.rx.active', timeout=30000)
        r.wait_for_timeout(500)
        ok('no question for each', r.is_hidden('#ask-overlay'))
        ok('one bar: ' + r.inner_text('#rx-failed b'), r.is_visible('#rx-failed') and r.inner_text('#rx-failed b') == 'Did not arrive: 3' and len(r.inner_text('#rx-failed span')) > 20)
        ok('  marked in the list', r.locator('#rx-file-list .file-sub', has_text='Did not arrive').count() == 3)
        ok('  no All done yet', r.is_hidden('#done-card') or 'Files: 3' not in r.inner_text('#done-card'))
        h.evaluate("state.files.forEach((f) => { if (f.was) f.file = f.was; })")
        r.click('#rx-failed button')
        r.wait_for_function('state.rx.saves.size === 23', timeout=20000)
        r.wait_for_timeout(500)
        ok('one button brings them all', r.is_hidden('#rx-failed') and r.evaluate('state.rx.failed.size') == 0)

        # Alone, it still asks
        r.evaluate("state.rx.batch.uids.clear(); pickUpFailed(state.rx.files[0].uid, 'why')")
        ok('a single file still asks', r.is_visible('#ask-overlay'))
        r.evaluate("answerCard('no')")

        # The total
        r.evaluate("$('rx-total').hidden = false; paintTotal($('rx-total'), { done: 3, all: 14, got: 10, size: 100, eta: 125 })")
        ok('time left on its own: ' + r.inner_text('#rx-total .total-left'), r.inner_text('#rx-total .total-text') == '3 of 14 files' and '2' in r.inner_text('#rx-total .total-left'))

        # For the one who sent, and thanks
        h.evaluate("hideDone()")
        big = [make(f'big{i}.bin', 100000 + i) for i in range(11)]
        h.set_input_files('#file-input', big)
        r.wait_for_function('state.rx.files.length === 34', timeout=10000)
        h.wait_for_timeout(3500)
        h.evaluate('hideDone()')
        r.evaluate('hideDone(); Main.onClickPickUpAll()')
        r.wait_for_function("!$('done-card').hidden", timeout=20000)
        ok('All done, with thanks', r.inner_text('#done-title') == 'All done!' and r.is_visible('#btn-thanks'))
        h.wait_for_function("!$('done-card').hidden", timeout=15000)
        ok('the sender hears of it: ' + h.inner_text('#done-title'), h.inner_text('#done-title') == 'Sent to Phone' and 'Files: 11' in h.inner_text('#done-files') and h.is_hidden('#btn-thanks'))
        r.click('#btn-thanks')
        h.wait_for_function("!$('toast').hidden && $('toast').textContent.includes('Thanks')", timeout=4000)
        ok('thanks: ' + h.inner_text('#toast'), h.inner_text('#toast').startswith('Phone: Thanks!') and h.locator('.thumb-up').count() == 1)
        ok('  card goes', r.is_hidden('#done-card'))
        h.evaluate("window.__n = 0; const show = showThanks; window.showThanks = (x) => { __n++; show(x); }; const c = [...state.conns.values()][0]; for (let i = 0; i < 9; i++) takeThanks(c, { uids: [state.files[0].uid] }); takeThanks(c, { uids: 'x' })")
        ok('  no flood of them', h.evaluate('__n') <= 1)

        # A guest's files: the guest is thanked, not the room
        r.set_input_files('#rx-file-input' if r.locator('#rx-file-input').count() else '#file-input', [make(f'mine{i}.bin', 7000 + i) for i in range(10)])
        h.wait_for_function('state.guestFiles.length === 10', timeout=10000)
        h.evaluate("(() => { thanks.uids = state.guestFiles.map((f) => f.uid); showDone({ all: 10, done: 10, size: 1e6 }, 1000); })()")
        ok('a room can thank a guest', h.is_visible('#btn-thanks'))
        h.click('#btn-thanks')
        r.wait_for_function("!$('toast').hidden && $('toast').textContent.includes('PC: Thanks')", timeout=4000)
        ok('  who hears it', True)

        # The same file twice
        before = h.evaluate('window.isHere = askTwins, state.files.length')
        h.set_input_files('#file-input', [pics[0], make('new.bin', 1234)])
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=5000)
        ok('twice: ' + h.inner_text('#ask-text'), h.inner_text('#ask-text') == 'pic00.jpg is in this room already.')
        h.click('#btn-ask-no')
        h.wait_for_timeout(500)
        ok('  only the new one is added', h.evaluate('state.files.length') == before + 1 and h.evaluate("state.files.some((f) => f.name === 'new.bin')"))
        h.set_input_files('#file-input', [pics[0]])
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=5000)
        h.click('#btn-ask-yes')
        h.wait_for_timeout(500)
        ok('  or added all the same', h.evaluate('state.files.length') == before + 2)
        with open(make('other.bin', 10), 'wb') as f:
            f.write(b'z' * 5000)
        h.set_input_files('#file-input', [f.name])
        h.wait_for_timeout(700)
        ok('same size, other inside: no question', h.is_hidden('#ask-overlay') and h.evaluate('state.files.length') == before + 3)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
