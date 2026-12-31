"""Panels slide away, the swipe hint, who has a file, and quick replies."""
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.host([make('a.pdf', 9000), make('b.mp3', 8000)], name='PC')
        r = lab.page('Phone')
        for g in (h, r):
            g.set_viewport_size({'width': 390, 'height': 780})
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 2', timeout=10000)

        # Who has it
        h.locator('#drop-file-list .file-more').first.click()
        ok('nobody has it yet', h.inner_text('#sheet-options .got-list') == 'Nobody yet')
        r.evaluate('Main.onSaveFile(state.rx.files[0].uid)')
        h.wait_for_function("(document.querySelector('#sheet-options .got-list b') || {}).textContent === 'Phone'", timeout=8000)
        ok('then the panel says who, and when: ' + ' '.join(h.inner_text('#sheet-options .got-list').split()), ':' in h.inner_text('#sheet-options .got-list'))
        r.evaluate("state.rx.saves.clear(); Main.onSaveFile(state.rx.files[0].uid)")
        h.wait_for_timeout(1500)
        ok('  a second time is no second person', h.locator('#sheet-options .got-list > div').count() == 1)
        r.set_input_files('#file-input', [make('mine.bin', 7000)])
        h.wait_for_function('state.guestFiles.length === 1', timeout=8000)
        h.evaluate('Main.onSaveFile(state.guestFiles[0].uid)')
        r.wait_for_function('state.offers[0].got && state.offers[0].got.length === 1', timeout=8000)
        ok('guests see it for their files', r.evaluate("state.offers[0].got[0].name") == 'PC')

        # Closing
        h.click('#btn-sheet-close')
        ok('closed at once, and a picture of it slides away', h.is_hidden('#file-sheet') and h.locator('.sheet-ghost').count() == 1)
        ok('  which cannot be reached', h.evaluate("document.querySelector('.sheet-ghost').inert && !document.querySelector('.sheet-ghost [id]')"))
        h.wait_for_timeout(500)
        ok('  and is gone soon', h.locator('.sheet-ghost').count() == 0)

        # The hint
        ok('no hint with a mouse', r.evaluate("(hintSoon(), hint.timer)") == 0 and r.evaluate("localStorage.getItem('dropnet-swipe-hint')") is None)
        t = lab.page('Touch')
        t.set_viewport_size({'width': 390, 'height': 780})
        t.context.new_cdp_session(t).send('Emulation.setTouchEmulationEnabled', {'enabled': True})
        t.evaluate("window.matchMedia = ((was) => (q) => (q === '(pointer: coarse)' ? { matches: true, addEventListener() {} } : was.call(window, q)))(window.matchMedia); 0")
        lab.join(h, t)
        t.wait_for_selector('#rx-file-list .swipe-under.is-pick', timeout=12000)
        ok('the first time on a phone, a file shows it', True)
        t.wait_for_function("!document.querySelector('.swipe-under') && !document.querySelector('.is-swiped')", timeout=4000)
        ok('  nothing is picked up by it', t.evaluate('state.rx.saves.size') == 0)
        t.evaluate('renderRxList(); showHint()')
        ok('  only once', t.locator('.swipe-under').count() == 0)

        # Quick replies
        r.evaluate('Main.onClickChat()')
        ok('three to start with', r.locator('#chat-quick .chip:not(.quick-edit)').all_inner_texts() == ['Got it!', 'Wait a sec', 'Send more, please'])
        r.locator('#chat-quick .chip').first.click()
        h.wait_for_function("state.chat.length === 1 && state.chat[0].text === 'Got it!'", timeout=5000)
        ok('one tap sends it', True)
        r.fill('#chat-input', 'x')
        ok('they make room while typing', r.is_hidden('#chat-quick'))
        r.fill('#chat-input', '')
        ok('  and come back', r.is_visible('#chat-quick'))
        r.click('.quick-edit')
        r.fill('#quick-new', '  On my way <b>  ')
        r.keyboard.press('Enter')
        r.locator('#quick-list .file-x').first.click()
        ok('own ones', r.locator('#quick-list span').all_inner_texts() == ['Wait a sec', 'Send more, please', 'On my way <b>'])
        for i in range(12):
            r.fill('#quick-new', f'reply {i}')
            r.evaluate('addQuick()')
        ok('  ten at most', r.locator('#quick-list .quick-row').count() == 10 and r.is_disabled('#btn-quick-add'))
        r.click('#btn-quick-reset')
        ok('  and back to the first ones', r.locator('#quick-list .quick-row').count() == 3 and r.is_hidden('#btn-quick-reset'))
        r.focus('#quick-new')
        r.keyboard.press('Escape')
        ok('Escape closes it, not the chat', r.is_hidden('#quick-overlay') and r.evaluate('currentScreen()') == 'chat')
        r.evaluate("state.settings.quickReplies = [1, null, ' ', 'ok', 'y'.repeat(500)]")
        ok('odd values are put right', r.evaluate('quickReplies().map((x) => x.length)') == [2, 60])
        ok('nothing sticks out', all(g.evaluate('document.documentElement.scrollWidth <= innerWidth') for g in (h, r, t)))
        h.evaluate('Main.onClickStop()')
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
