#!/usr/bin/env python3
# Copyright (C) Alexander Iurovetski 2026
# All rights reserved under MIT license (see LICENSE file)
"""Files with a mouse and keys: order, choosing several, the right button, dropping onto a device."""
from common import *

NAMES = "[...document.querySelectorAll('#%s .file-name')].map((x) => x.textContent[0]).join('')"
MARKED = "[...document.querySelectorAll('.file-row.is-marked .file-name')].map((x) => x.textContent[0]).join('')"


def names(g, lst='drop-file-list'):
    return g.evaluate(NAMES % lst)


def spot(g, sel, dy=0.5):
    b = g.locator(sel).bounding_box()
    return b['x'] + b['width'] * 0.55, b['y'] + b['height'] * dy


def row(n, lst='drop-file-list'):
    return f'#{lst} .file-row:nth-child({n})'


def drag(g, a, b, dy=0.5, drop=True):
    x, y = spot(g, a)
    g.mouse.move(x, y)
    g.mouse.down()
    g.mouse.move(x + 12, y + 12, steps=3)
    g.mouse.move(*spot(g, b, dy), steps=6)
    if drop:
        g.mouse.up()
        g.wait_for_timeout(500)


def main():
    with Lab() as lab:
        check = lab.check
        h, r, o = lab.page('Laptop'), lab.page('Phone'), lab.page('Tablet')
        for g in (h, r):
            g.set_viewport_size({'width': 1300, 'height': 900})
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make(f'{x}.bin', 2000 + i) for i, x in enumerate('ABCDE')])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        for g in (r, o):
            lab.join(h, g)
            g.wait_for_function("state.rx.files.length === 5", timeout=20000)
        h.wait_for_timeout(800)

        # Order
        drag(h, row(1), row(3), 0.8)
        check('a file is dragged to another place', names(h) == 'BCADE')
        r.wait_for_function(NAMES % 'rx-file-list' + " === 'BCADE'", timeout=8000)
        check('everyone sees that order', True)
        drag(h, row(5), row(1), 0.1, drop=False)
        check('a line shows where it would go', h.locator('#drop-line').is_visible() and h.locator('.drag-ghost').count() == 1)
        h.keyboard.press('Escape')
        h.mouse.up()
        check('Escape leaves it where it was', names(h) == 'BCADE' and h.locator('.drag-ghost').count() == 0 and h.evaluate("currentScreen() === 'drop' && !document.body.classList.contains('is-dragging')"))
        h.evaluate("state.settings.sort = 'name'; saveSettings(); renderDropList()")
        drag(h, row(5), row(1), 0.1)
        check('sorted by name, dragging makes it your own order', names(h) == 'EABCD' and h.evaluate("state.settings.sort === 'added' && state.files.map((f) => f.name[0]).join('') === 'EABCD'"))

        # Several
        h.mouse.click(*spot(h, row(2)))
        h.keyboard.down('Shift')
        h.mouse.click(*spot(h, row(4)))
        h.keyboard.up('Shift')
        check('Shift and click takes all between', h.evaluate(MARKED) == 'ABC' and '3' in h.inner_text('#marks-count') and h.locator('#btn-marks-pick').is_hidden())
        check('it can be seen which', h.evaluate("new Set([...document.querySelectorAll('#drop-file-list .file-row')].map((x) => getComputedStyle(x).backgroundColor)).size === 2"))
        check('the chat does not move with a short list', h.evaluate('document.documentElement.scrollHeight <= innerHeight'))
        h.keyboard.down('Control')
        h.mouse.click(*spot(h, row(3)))
        h.keyboard.up('Control')
        check('Ctrl and click takes one out', h.evaluate(MARKED) == 'AC')
        drag(h, row(2), row(5), 0.9)
        check('they are dragged together', names(h) == 'EBDAC' and h.evaluate(MARKED) == 'AC')
        h.click('#btn-marks-remove')
        h.wait_for_timeout(400)
        check('and removed together', names(h) == 'EBD' and h.locator('#marks-bar').is_hidden())
        h.click('#btn-undo-remove')
        h.wait_for_timeout(400)
        check('Undo brings both back in their places', names(h) == 'EBDAC')
        h.keyboard.press('Control+a') if h.evaluate("document.activeElement === document.body") else h.evaluate("document.activeElement.blur()")
        h.keyboard.press('Control+a')
        check('Ctrl and A takes them all', h.evaluate(MARKED) == 'EBDAC')
        h.keyboard.press('Escape')
        check('Escape lets go of them first', h.evaluate(MARKED) == '' and h.evaluate("currentScreen() === 'drop'"))

        # Onto a device
        peer = h.evaluate("[...state.devices].find((x) => x[1] === 'Phone')[0]")
        card = f'#live-devices .live-device-card[data-peer="{peer}"]'
        drag(h, row(1), card, drop=False)
        check('a device lights up below it', h.evaluate("(q) => document.querySelector(q).classList.contains('is-target')", card) and h.locator('#drop-line').is_hidden())
        h.mouse.up()
        o.wait_for_function("!state.rx.files.some((f) => f.name === 'E.bin')", timeout=8000)
        check('and only that one gets the file', r.evaluate("state.rx.files.some((f) => f.name === 'E.bin' && f.forYou)") and names(h) == 'EBDAC')

        # The right button
        h.click(row(2), button='right', position={'x': 200, 'y': 20})
        words = h.locator('#file-menu button').all_inner_texts()
        check('the right button opens a menu', words == ['Rename', 'Note', 'Options', 'Remove'] and h.evaluate("document.activeElement.textContent === 'Rename'"))
        h.keyboard.press('ArrowUp')
        check('arrows move in it', h.evaluate("document.activeElement.textContent === 'Remove'"))
        h.keyboard.press('Escape')
        check('Escape closes it and gives the line the focus back', h.locator('#file-menu').is_hidden() and h.evaluate("document.activeElement.querySelector('.file-name').textContent === 'B.bin' && currentScreen() === 'drop'"))
        h.click(row(2), button='right', position={'x': 200, 'y': 20})
        h.click('#file-menu button:first-child')
        h.wait_for_timeout(500)
        h.keyboard.type('Bee')
        h.keyboard.press('Enter')
        h.wait_for_timeout(300)
        h.keyboard.press('Escape')
        h.wait_for_timeout(400)
        check('Rename goes straight to the name', h.evaluate("state.files.some((f) => f.name === 'Bee.bin')") and h.locator('#file-sheet').is_hidden())
        h.mouse.click(*spot(h, row(4)))
        h.click(row(5), button='right', position={'x': 200, 'y': 890 % 40}, modifiers=[])
        h.keyboard.press('Escape')
        h.evaluate('clearMarks(); document.activeElement.blur()')
        b = h.locator('#chat-input')
        check('elsewhere the browser keeps its own menu', b.evaluate("(x) => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); x.dispatchEvent(e); return !e.defaultPrevented; }"))

        # Keys
        h.keyboard.press('ArrowDown')
        h.keyboard.press('ArrowDown')
        check('arrows go through the files', h.evaluate("document.activeElement.querySelector('.file-name').textContent === 'Bee.bin'"))
        h.keyboard.press('Alt+ArrowDown')
        h.wait_for_timeout(300)
        check('Alt and an arrow moves one', names(h) == 'EDBAC' and h.evaluate("document.activeElement.querySelector('.file-name').textContent === 'Bee.bin'"))
        h.keyboard.press('Enter')
        h.wait_for_timeout(500)
        check('Enter opens the options of one of yours', h.locator('#file-sheet').is_visible() and h.inner_text('#sheet-name') == 'Bee.bin')
        h.keyboard.press('Escape')
        h.wait_for_timeout(400)
        h.evaluate("rowOf(state.files[2].uid, 'drop-file-list').focus()")
        h.keyboard.press('F2')
        h.wait_for_timeout(300)
        check('F2 is for the name', h.evaluate("document.activeElement.dataset.part === 'Name'"))
        h.keyboard.press('Escape')
        h.wait_for_timeout(400)
        h.evaluate("rowOf(state.files[2].uid, 'drop-file-list').focus()")
        h.keyboard.press('Delete')
        h.wait_for_timeout(300)
        check('Delete removes it, and the next one has the focus', names(h) == 'EDAC' and h.evaluate("document.activeElement.querySelector('.file-name').textContent === 'A.bin'"))
        h.keyboard.press('Control+z')
        h.wait_for_timeout(300)
        check('Ctrl and Z brings it back', names(h) == 'EDBAC' and h.locator('#undo-bar').is_hidden())
        for _ in range(2):
            h.evaluate("Main.onRemoveFile(state.files[2].uid); keepUndo()")
        check('also when the message is gone', names(h) == 'EDC' and h.locator('#undo-bar').is_hidden())
        h.keyboard.press('Control+z')
        one = names(h)
        h.keyboard.press('Control+z')
        h.keyboard.press('Control+z')
        h.wait_for_timeout(300)
        check('one after the other, the last one first', one == 'EDAC' and names(h) == 'EDBAC')
        h.evaluate("Main.onRemoveFile(state.files[2].uid)")
        h.focus('#chat-input')
        h.keyboard.press('Control+z')
        check('not while writing', names(h) == 'EDAC')
        h.evaluate("document.activeElement.blur(); keepUndo(); Main.onClickSettings(); Main.onClickBack()")
        h.keyboard.press('Control+z')
        check('and not after leaving the screen', names(h) == 'EDAC')
        h.fill('#chat-input', 'abc')
        h.press('#chat-input', 'Backspace')
        h.press('#chat-input', 'ArrowDown')
        check('writing in the chat touches no file', names(h) == 'EDAC' and h.input_value('#chat-input') == 'ab')

        # Someone who picks up
        r.wait_for_function("state.rx.files.length === 4", timeout=8000)
        L = 'rx-file-list'
        r.mouse.click(*spot(r, row(1, L)))
        r.keyboard.press('ArrowDown')
        r.keyboard.press('Enter')
        check('Enter picks up a file', downloads(r, 1) == [sha(make('D.bin', 2003))])
        r.keyboard.down('Control')
        r.mouse.click(*spot(r, row(3, L)))
        r.mouse.click(*spot(r, row(4, L)))
        r.keyboard.up('Control')
        r.click(row(4, L), button='right', position={'x': 200, 'y': 20})
        check('several have a menu of their own', 'Pick up selected' in r.locator('#file-menu button').all_inner_texts())
        r.keyboard.press('Escape')
        check('and are easy to see', r.evaluate("[...document.querySelectorAll('#rx-file-list .is-marked')].length === 3 && getComputedStyle(document.querySelector('#rx-file-list .is-marked')).boxShadow.includes('inset')"))
        r.wait_for_timeout(1500)
        r.click('#btn-marks-pick')
        r.wait_for_function("state.rx.saves.size === 3", timeout=15000)
        check('several are picked up together, no more', len(r.dl) == 3 and r.locator('#marks-bar').is_hidden())
        r.keyboard.press('Delete')
        check('Delete does nothing to files of others', h.evaluate('state.files.length === 4'))
        r.click('#btn-select')
        r.mouse.click(*spot(r, row(1, L)))
        check('with Select, the boxes are ticked as before', r.evaluate("state.rx.selected.size === 1 && !marks.uids.size"))
        r.evaluate('Main.onClickSelect(false)')
        r.set_input_files('#file-input', [make('Mine.bin', 3000)])
        h.wait_for_selector('#guest-file-list .file-row', timeout=8000)
        h.click('#guest-file-list .file-row', button='right', position={'x': 200, 'y': 20})
        check('a file of a guest can be picked up in the room', h.locator('#file-menu button').all_inner_texts() == ['Pick up file'])
        h.keyboard.press('Enter')
        check('and it arrives', downloads(h, 1) == [sha(make('Mine.bin', 3000))])

        # A finger
        t = lab.browser.new_context(viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True)
        t = lab.page('Finger', ctx=t)
        t.evaluate('Main.onClickDrop()')
        t.set_input_files('#file-input', [make('A.bin', 100), make('B.bin', 100)])
        t.wait_for_timeout(500)
        t.tap(row(1))
        check('a finger works as before', t.evaluate("!marks.uids.size && !document.querySelector('.is-marked') && $('file-menu').hidden"))
        check('no errors', not lab.errors)
        return lab.failed


if __name__ == '__main__':
    raise SystemExit(1 if main() else 0)
