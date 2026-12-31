"""From the file manager to the list: slow phones, phones that close DropNet, and files that cannot be read at once."""
from common import *


def away(g, on):
    hide(g, on)
    g.evaluate("document.dispatchEvent(new Event('visibilitychange'))")


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone')
        h.evaluate('Main.onClickDrop()')
        said = "$('toast').hidden ? '' : $('toast').textContent"
        with h.expect_file_chooser():
            h.click('#dropzone')
        away(h, True)
        h.wait_for_timeout(1200)
        ok('nothing is said while choosing', h.evaluate(said) == '')
        away(h, False)
        h.wait_for_timeout(1100)
        ok('back, but no file yet: it says so', h.evaluate(said) == 'Getting your file ready\u2026')
        h.wait_for_timeout(5000)
        ok('  and keeps saying it', h.evaluate(said) == 'Getting your file ready\u2026')
        h.evaluate('picking.back -= 15000')
        h.wait_for_timeout(2700)
        ok('  later: that big files take longer', 'Big files take longer' in h.inner_text('#pick-help-text'))
        was = h.inner_text('#pick-help-details')
        h.wait_for_timeout(2200)
        ok('  and for how long already: ' + was, was.startswith('waiting') and h.inner_text('#pick-help-details') != was)
        h.locator('#pick-help .file-x').click()
        h.wait_for_timeout(3500)
        ok('  closed, it stays away', h.is_hidden('#pick-help') and h.evaluate(said) == '')
        ok('  a grey row stays: ' + ' '.join(h.inner_text('.coming-row').split()), h.locator('#coming-drop .coming-row').count() == 1)
        with h.expect_file_chooser() as other:
            h.click('#dropzone')
        other.value.set_files(make('meanwhile.bin', 800))
        h.wait_for_timeout(300)
        ok('  others can be added meanwhile', h.evaluate('state.files.length') == 1 and h.locator('.coming-row').count() == 1)
        h.evaluate('state.files.pop(); renderDropList()')
        h.evaluate("(() => { const d = new DataTransfer(); d.items.add(new File([new Uint8Array(9000)], 'film.mp4')); const { input } = coming.list[0]; input.files = d.files; input.dispatchEvent(new Event('change')); })()")
        h.wait_for_timeout(300)
        ok('its row goes when it comes', h.locator('.coming-row').count() == 0)
        ok('there it is', h.evaluate('state.files.length') == 1 and h.evaluate(said) == 'Added 1 file')
        h.wait_for_timeout(4000)
        ok('  and nothing more is said', h.evaluate(said) == '' and h.evaluate('!picking.on'))
        with h.expect_file_chooser():
            h.click('#dropzone')
        away(h, True)
        away(h, False)
        h.evaluate("$('file-input').dispatchEvent(new Event('cancel'))")
        h.wait_for_timeout(1200)
        ok('nothing chosen: nothing said', h.evaluate(said) == '')

        # The same size as one in the list, and it cannot be read
        h.evaluate("window.isHere = askTwins; window.stuck = (name) => { const g = new File(['x'], name, { type: 'video/mp4' }); Object.defineProperty(g, 'size', { value: 9000 }); g.slice = () => ({ arrayBuffer: () => new Promise(() => {}) }); return g; }")
        h.evaluate("Main.onFilesChosen([stuck('other.mp4')])")
        h.wait_for_function('state.files.length === 2', timeout=4000)
        ok('a file that cannot be read at once still appears', h.is_hidden('#ask-overlay'))
        h.evaluate("Main.onFilesChosen([stuck('film.mp4')])")
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=4000)
        ok('  with the same name it asks', 'film.mp4' in h.inner_text('#ask-text'))
        h.click('#btn-ask-yes')
        h.wait_for_timeout(300)
        ok('  and can be added', h.evaluate('state.files.length') == 3)

        # The phone closed DropNet meanwhile
        h.evaluate("window.onbeforeunload = null; sessionStorage.setItem('dropnet-picking', String(Date.now()))")
        h.reload()
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=6000)
        ok('closed by the phone: it tells what happened', 'closed DropNet' in h.inner_text('#ask-text'))
        h.reload()
        h.wait_for_timeout(1500)
        ok('  only once', h.is_hidden('#ask-overlay'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
