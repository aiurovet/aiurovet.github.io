"""The browser says that nothing was chosen: DropNet asks, and offers another way."""
from common import *


def ends(g, event, ms):
    """The file manager was open for so long, and then the browser says this."""
    g.evaluate("([event, ms]) => { startPicking(); picking.at -= ms; $('file-input').dispatchEvent(new Event(event)); }", [event, ms])


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone')
        h.set_viewport_size({'width': 390, 'height': 780})
        h.evaluate('Main.onClickDrop()')
        ends(h, 'cancel', 500)
        ok('closed at once: nothing is asked', h.is_hidden('#pick-help'))
        ends(h, 'cancel', 6000)
        ok('"nothing chosen" after a while: it asks', h.is_visible('#pick-help') and h.inner_text('#pick-help-text') == 'Is your file missing?')
        ok('  with what the browser said: ' + h.inner_text('#pick-help-details'), h.inner_text('#pick-help-details').startswith('cancel, 6 s, Chrome'))
        h.set_input_files('#file-input', [make('small.bin', 500)])
        ok('gone when a file arrives', h.is_hidden('#pick-help') and h.evaluate('state.files.length') == 1)
        ends(h, 'change', 6000)
        ok('an empty list is noticed too', h.is_visible('#pick-help') and 'empty' in h.inner_text('#pick-help-details'))

        # The other way
        h.evaluate("window.__calls = 0; window.showOpenFilePicker = async (o) => { __calls++; window.__multiple = o.multiple; return [{ getFile: async () => { await new Promise((r) => setTimeout(r, 1500)); return new File(['big'], 'big film.mp4', { type: 'video/mp4' }); } }]; }; 0")
        h.click('#btn-pick-other')
        h.wait_for_timeout(1000)
        ok('the other way says when it takes long', 'Getting your file ready' in h.inner_text('#toast'))
        h.wait_for_function('state.files.length === 2', timeout=4000)
        ok('  the file is there', h.evaluate("state.files[1].name === 'big film.mp4' && __multiple"))
        h.click('#dropzone')
        h.wait_for_function('__calls === 2', timeout=3000)
        ok('  and next time it comes first', True)
        h.wait_for_timeout(2200)
        if h.is_visible('#ask-overlay'):
            h.click('#btn-ask-no')
        h.reload()
        h.wait_for_timeout(800)
        ok('  also after starting again', h.evaluate('otherWayFirst()') == h.evaluate('hasOtherWay()'))

        # The browser is still busy with the first one
        h.evaluate("Main.onClickDrop(); try { localStorage.removeItem('dropnet-picker') } catch (e) {} ; window.__old = $('file-input'); startPicking(); picking.at -= 20000; showPickHelp('waiting', 20000); window.showOpenFilePicker = () => new Promise(() => {}); 0")
        h.click('#btn-pick-other')
        h.wait_for_timeout(1500)
        ok('the second try does not bring the message back', h.is_hidden('#pick-help') and h.evaluate("!picking.on && $('file-input') !== __old"))
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=4000)
        ok('  and it says when nothing opens', 'did not open' in h.inner_text('#ask-text'))
        h.click('#btn-ask-no')
        n = h.evaluate('state.files.length')
        h.evaluate("(() => { const d = new DataTransfer(); d.items.add(new File(['late'], 'late.mp4')); __old.files = d.files; __old.dispatchEvent(new Event('change')); })()")
        ok('  the first one is still welcome', h.evaluate('state.files.length') == n + 1)
        h.set_input_files('#file-input', [make('again.bin', 777)])
        ok('  and choosing again works', h.evaluate('state.files.length') == n + 2)

        # When that fails as well
        h.evaluate("Main.onClickDrop(); window.showOpenFilePicker = async () => [{ getFile: async () => { throw new DOMException('gone', 'NotReadableError'); } }]; 0")
        h.evaluate('void pickOtherWay()')
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=4000)
        ok('a tip for the last way, with the reason', 'tap Share' in h.inner_text('#ask-text') and 'NotReadableError' in h.inner_text('#ask-text'))
        ok('  and the usual way comes first again', h.evaluate('!otherWayFirst()'))
        with h.expect_file_chooser():
            h.click('#btn-ask-yes')
        h.evaluate("delete window.showOpenFilePicker; window.showOpenFilePicker = undefined; void pickOtherWay()")
        h.wait_for_selector('#ask-overlay:not([hidden])', timeout=4000)
        ok('a browser without it gets the tip', 'tap Share' in h.inner_text('#ask-text'))
        h.click('#btn-ask-no')
        ends(h, 'cancel', 6000)
        h.evaluate('Main.onClickHome()')
        ok('it does not follow to another screen', h.is_hidden('#pick-help'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
