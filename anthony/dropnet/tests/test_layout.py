"""The Drop files screen, Options, filters, focus and colors."""
import sys
from common import *


def main():
    fs = [make('holiday.bin', 3_000_001), make('b.bin', 2_500_003)]
    pic = os.path.join(WORK, 'tiny.png')
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Computer')
        h.evaluate('Main.onClickDrop()')
        ok('the title is read out after a change of screen', h.evaluate("document.activeElement.id === 'app-bar-title'"))
        with open(pic, 'wb') as f:
            f.write(bytes(h.evaluate("""async () => { const c = document.createElement('canvas'); c.width = c.height = 40; return [...new Uint8Array(await (await new Promise((r) => c.toBlob(r))).arrayBuffer())]; }""")))
        with h.expect_file_chooser() as fc:
            h.click('#dropzone')
        fc.value.set_files(fs)
        h.wait_for_function('state.files.length === 2')
        ok('Add files opens the chooser', True)
        ok('one kind of file: no filter, no photo switch', h.is_hidden('#drop-chips') and h.is_hidden('#shrink-row'))
        h.set_input_files('#file-input', pic)
        h.wait_for_function('state.files.length === 3')
        ok('two kinds, but a short list: no filter', h.is_hidden('#drop-chips') and h.is_visible('#shrink-row'))
        for _ in range(3):
            h.set_input_files('#file-input', fs)
        h.wait_for_function('state.files.length === 9')
        ok('a longer list: three buttons', h.locator('#drop-chips .chip').count() == 3)
        h.locator('#drop-chips .chip', has_text='Images').click()
        ok('  filtering works', h.locator('#drop-file-list .file-row').count() == 1)
        h.evaluate("Main.onRemoveFile(state.files[2].uid)")
        ok('  a filter that became empty can still be left', h.is_visible('#drop-chips'))
        h.locator('#drop-chips .chip', has_text='All').click()
        ok('  and then goes away', h.is_hidden('#drop-chips') and h.locator('#drop-file-list .file-row').count() == 8)

        # Options
        more = h.locator('.file-more').first
        ok('Options are folded', h.is_hidden('#file-sheet') and more.get_attribute('aria-haspopup') == 'dialog')
        more.click()
        ok('  and open for one file', h.is_visible('#file-sheet'))
        life = h.locator('.file-life').first
        life.focus()
        life.select_option('10')
        ok('  stay open after a change, with the focus kept', h.is_visible('#file-sheet') and h.evaluate("document.activeElement.classList.contains('file-life')"))
        ok('  the choice shows in the row', 'Gone in 10 minutes' in h.locator('.file-sub').first.inner_text())
        h.locator('#sheet-options .file-cat').nth(1).select_option('documents')
        h.click('#btn-sheet-close')
        ok('  category can be changed', h.evaluate('state.files[0].category') == 'documents')

        # many files: the main button stays in reach
        h.evaluate("for (let i = 0; i < 30; i++) state.files.push({ ...state.files[1], uid: 5000 + i, name: 'n' + i }); onHostFilesChanged(); window.scrollTo(0, 0)")
        h.wait_for_timeout(700)
        box = h.locator('#btn-go-live').bounding_box()
        ok('the main button stays on the screen', 0 < box['y'] and box['y'] + box['height'] <= 860)
        h.click('#btn-go-live')
        h.wait_for_function('state.live')
        h.wait_for_timeout(1200)
        ok('the code is at the top', h.evaluate('scrollY') < 5 and h.locator('#live-code').bounding_box()['y'] < 300 and h.is_hidden('#btn-go-live'))
        ok('with the QR code', h.is_visible('#live-qr'))
        r = lab.page('Phone')
        lab.join(h, r)
        ok('which folds away when someone joins', h.is_hidden('#live-qr') and h.is_hidden('#live-code'))
        h.click('#room-bar')
        ok('  the QR code stays folded', h.is_hidden('#live-qr') and h.inner_text('#btn-qr') == 'Show QR code')
        h.click('#btn-qr')
        h.evaluate('renderDevices()')
        ok('  and can be opened again', h.is_visible('#live-qr'))
        ok('receiver: adding comes after the files', r.locator('#rx-add').bounding_box()['y'] > r.locator('#rx-file-list').bounding_box()['y'])
        with r.expect_file_chooser() as fc:
            r.click('#btn-dock-add')
        fc.value.set_files(pic)
        h.wait_for_function('state.guestFiles.length === 1')
        r.wait_for_function("document.querySelectorAll('#rx-file-list .file-more').length === 1")
        ok('  own files have Options too', True)

        # dialogs
        from_more(r, '#btn-speed-rx')
        r.wait_for_timeout(200)
        ok('a dialog takes the focus and blocks what is behind', r.evaluate("$('speed-overlay').contains(document.activeElement) && $('screens').inert"))
        r.keyboard.press('Escape')
        r.wait_for_timeout(200)
        ok('  and gives it back', r.evaluate("document.activeElement.id === 'btn-dock-more' && !$('screens').inert"))

        # colors
        low = h.evaluate("""() => { const lum = (c) => { const v = c.match(/[\\d.]+/g).slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
          const el = document.createElement('i'); document.body.appendChild(el); const rgb = (c) => { el.style.color = c; return getComputedStyle(el).color; }; const bad = [];
          for (const a of ACCENTS) for (const dark of [false, true]) { const p = buildPalette(a, dark);
            for (const [x, y] of [['--on-primary', '--primary'], ['--on-secondary-container', '--secondary-container'], ['--on-primary-container', '--primary-container']]) {
              const [m, n] = [lum(rgb(p[x])), lum(rgb(p[y]))].sort((q, w) => w - q); const c = (m + 0.05) / (n + 0.05); if (c < 4.5) bad.push([a.id, dark, x, c.toFixed(2)]); } }
          el.remove(); return bad; }""")
        ok(f'text is readable in every accent color {low}', not low)
        for g in (h, r):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
