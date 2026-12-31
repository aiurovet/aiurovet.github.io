#!/usr/bin/env python3
# Copyright (C) Alexander Iurovetski 2026
# All rights reserved under MIT license (see LICENSE file)
"""The menu of a chat message, finding a file by its letters, a double click, and Ctrl+Z on the board."""
from common import *

AT = "document.activeElement.querySelector('.file-name')?.textContent"


def main():
    with Lab() as lab:
        check = lab.check
        h, r = lab.page('Laptop'), lab.page('Phone')
        for g in (h, r):
            g.set_viewport_size({'width': 1300, 'height': 900})
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make(x + '.bin', 2000 + i) for i, x in enumerate(('Apple', 'Banana', 'Berry', 'My plan', 'Settings', 'Zoo'))])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        lab.join(h, r)
        r.wait_for_function("state.rx.files.length === 6 && chatHasExtras()", timeout=20000)

        # A message
        h.evaluate("postChat('Dinner at six?')")
        r.wait_for_function('state.chat.length === 1 && document.querySelector(".chat-msg")', timeout=8000)
        r.wait_for_timeout(500)
        msg = r.locator('.chat-msg').last
        check('no links under a message with a mouse', r.locator('.chat-tools').last.is_hidden())
        msg.click(button='right')
        words = r.locator('#file-menu button').all_inner_texts()
        check('the right button has it all', words[6:] == ['Reply', 'Copy'] and len(words) == 8)
        r.keyboard.press('ArrowRight')
        r.keyboard.press('ArrowRight')
        check('arrows go along the faces', r.evaluate("document.activeElement.textContent === REACTIONS[2]"))
        r.keyboard.press('ArrowDown')
        check('and down to the words', r.evaluate("document.activeElement.textContent === 'Reply'"))
        r.keyboard.press('ArrowUp')
        r.keyboard.press('ArrowUp')
        r.keyboard.press('Escape')
        check('Escape goes back to the message', r.locator('#file-menu').is_hidden() and r.evaluate("document.activeElement.className === 'chat-more'"))
        r.keyboard.press('Enter')
        r.wait_for_timeout(200)
        r.keyboard.press('Enter')
        h.wait_for_function("(state.chat[0].reacts || []).length === 1", timeout=8000)
        check('one tap reacts, with the keyboard too', True)
        msg.click(button='right')
        r.locator('#file-menu button', has_text='Reply').click()
        check('Reply starts one', r.is_visible('#chat-quote') and r.evaluate("document.activeElement.id === 'chat-input'"))
        r.evaluate('Main.onClearQuote()')
        msg.click(button='right')
        r.locator('#file-menu button', has_text='Copy').click()
        r.wait_for_timeout(200)
        check('Copy copies', r.evaluate('navigator.clipboard.readText()') == 'Dinner at six?')
        msg.hover()
        r.wait_for_timeout(100)
        more = r.locator('.chat-more').last
        check('a button shows below the mouse', more.evaluate('(x) => getComputedStyle(x).opacity') == '1')
        more.click()
        check('  with the same menu', r.locator('#file-menu').is_visible())
        r.keyboard.press('Escape')
        r.evaluate("getSelection().selectAllChildren(document.querySelector('.chat-text'))")
        check('selected words keep the menu of the browser', r.evaluate("(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector('.chat-text').dispatchEvent(e); return !e.defaultPrevented; })()"))
        r.evaluate("getSelection().removeAllRanges()")

        # Letters
        h.evaluate("rowOf(state.files[0].uid, 'drop-file-list').focus()")
        h.keyboard.press('b')
        first = h.evaluate(AT)
        h.keyboard.press('b')
        second = h.evaluate(AT)
        check('a letter leads to a file, again to the next', first == 'Banana.bin' and second == 'Berry.bin')
        h.wait_for_timeout(1000)
        h.keyboard.type('ba')
        check('more letters find it exactly', h.evaluate(AT) == 'Banana.bin')
        h.wait_for_timeout(1000)
        h.keyboard.type('my p')
        check('a space is part of the name', h.evaluate(AT) == 'My plan.bin' and h.evaluate('marks.uids.size === 1'))
        h.wait_for_timeout(1000)
        h.keyboard.press('s')
        check('S finds, and does not open Settings', h.evaluate(AT) == 'Settings.bin' and h.evaluate("currentScreen() === 'drop'"))
        h.wait_for_timeout(1000)
        h.keyboard.press('x')
        check('nothing moves when there is none', h.evaluate(AT) == 'Settings.bin')
        h.evaluate('clearMarks(); document.activeElement.blur()')
        h.keyboard.press('s')
        h.wait_for_timeout(300)
        check('without a file, S is Settings as before', h.evaluate("currentScreen() === 'settings'"))
        h.evaluate('Main.onClickBack()')

        # A double click
        r.locator('#rx-file-list .file-row').nth(1).dblclick(position={'x': 300, 'y': 20})
        check('a double click picks up a file', downloads(r, 1) == [sha(make('Banana.bin', 2001))])
        r.locator('#rx-file-list .file-row').nth(1).dblclick(position={'x': 300, 'y': 20})
        h.locator('#drop-file-list .file-row').nth(1).dblclick(position={'x': 300, 'y': 20})
        r.wait_for_timeout(500)
        check('only once, and only those of others', len(r.dl) == 1 and h.evaluate('state.files.length === 6') and h.locator('#file-sheet').is_hidden())

        # The board
        h.evaluate('openBoard()')
        h.wait_for_timeout(600)
        b = h.locator('#screen-board canvas').first.bounding_box()
        for y in (60, 120):
            h.mouse.move(b['x'] + 40, b['y'] + y)
            h.mouse.down()
            h.mouse.move(b['x'] + 200, b['y'] + y, steps=5)
            h.mouse.up()
        r.wait_for_function('board.lines.size === 2', timeout=8000)
        h.keyboard.press('Control+z')
        r.wait_for_function('board.lines.size === 1', timeout=8000)
        check('Ctrl and Z takes back a line for everyone', h.evaluate('board.lines.size === 1'))
        h.keyboard.press('Control+z')
        h.keyboard.press('Control+z')
        check('until there are none', h.evaluate("board.lines.size === 0 && currentScreen() === 'board'"))

        # A finger
        t = lab.page('Finger', ctx=lab.browser.new_context(viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True))
        lab.join(h, t)
        t.wait_for_timeout(500)
        t.evaluate("Main.onClickChat(); postChat('Hi')")
        t.wait_for_timeout(500)
        check('on a phone the links are where they were', t.locator('.chat-tools').last.is_visible() and t.locator('.chat-more').last.is_hidden())
        check('no errors', not lab.errors)
        return lab.failed


if __name__ == '__main__':
    raise SystemExit(1 if main() else 0)
