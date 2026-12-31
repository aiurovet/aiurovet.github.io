#!/usr/bin/env python3
# Copyright (C) Alexander Iurovetski 2026
# All rights reserved under MIT license (see LICENSE file)
"""The chat beside the files and Settings in two columns on big screens."""
from common import *

BOX = "(q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }"


def size(g, w, h=800):
    g.set_viewport_size({'width': w, 'height': h})
    g.wait_for_timeout(500)


def main():
    with Lab() as lab:
        check = lab.check
        h, r = lab.page('Laptop'), lab.page('Phone')
        size(h, 1440)
        check('home has no chat beside it', not h.evaluate('hasSide() || chatSeen()'))
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make('Plan.pdf', 5000), make('Song.mp3', 9000)])
        check('nor has a room that is not open yet', not h.evaluate('hasSide()'))
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        lab.join(h, r)
        r.wait_for_function("state.rx.files.length === 2", timeout=20000)
        h.wait_for_timeout(600)
        a, b = h.evaluate(BOX, '#screen-drop'), h.evaluate(BOX, '#screen-chat')
        check('the chat stands beside the files', a[2] < b[0] and b[3] <= 800 and b[2] <= 1440)
        d = h.evaluate(BOX, '.dock-bar')
        check('the bar stays under the files, with no Chat button', d[2] < b[0] and abs((d[0] + d[2]) - (a[0] + a[2])) < 6 and h.locator('#btn-chat-host').is_hidden())
        check('nothing is wider than the window', h.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        check('a phone has one thing at a time', not r.evaluate('hasSide() || chatSeen()'))

        r.evaluate("Main.onClickChat(); postChat('Hello')")
        h.wait_for_function("document.querySelector('#chat-list').textContent.includes('Hello')", timeout=8000)
        check('a message shows at once, and is not counted as unread', h.evaluate("state.chatUnread === 0 && !document.querySelector('.toast')?.textContent.includes('Hello')"))
        h.fill('#chat-input', 'Hi there')
        h.press('#chat-input', 'Enter')
        r.wait_for_function("document.querySelector('#chat-list').textContent.includes('Hi there')", timeout=8000)
        h.fill('#chat-input', 'half a mess')
        h.set_input_files('#file-input', [make('More.txt', 2000)])
        h.wait_for_timeout(700)
        check('what is being written stays while files change', h.evaluate("$('chat-input').value === 'half a mess' && hasSide() && state.files.length === 3"))

        h.focus('#chat-input')
        size(h, 700)
        check('a narrow window shows the chat that was being written in', h.evaluate("currentScreen() === 'chat' && !hasSide() && $('chat-input').value === 'half a mess' && document.activeElement.id === 'chat-input'"))
        size(h, 1200)
        check('and a wide one shows both again', h.evaluate("currentScreen() === 'drop' && hasSide() && document.activeElement.id === 'chat-input'"))
        h.evaluate("document.activeElement.blur()")
        size(h, 700)
        check('without it, the files stay', h.evaluate("currentScreen() === 'drop' && !chatSeen()") and h.locator('#btn-chat-host').is_visible())
        size(h, 1024, 768)
        a, b = h.evaluate(BOX, '#screen-drop'), h.evaluate(BOX, '#screen-chat')
        check('a tablet held sideways has both', a[2] < b[0] and b[3] <= 768 and h.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        size(h, 932, 430)
        check('a phone held sideways has not', not h.evaluate('hasSide()'))
        size(h, 1440)

        h.click('#side-hide')
        h.wait_for_timeout(300)
        check('it can be hidden, and Chat is back in the bar', h.evaluate("!hasSide() && !chatSeen() && document.activeElement.id === 'btn-chat-host' && !document.body.style.getPropertyValue('--dock-at')"))
        r.evaluate("postChat('Are you there')")
        h.wait_for_function('state.chatUnread === 1', timeout=8000)
        h.click('#btn-chat-host')
        h.wait_for_timeout(500)
        check('Chat opens it beside the files', h.evaluate("hasSide() && currentScreen() === 'drop' && state.chatUnread === 0 && document.activeElement.id === 'chat-input' && $('chat-list').textContent.includes('Are you there')"))
        size(r, 1280)
        check('someone who picks up has both too', r.evaluate("hasSide() && currentScreen() === 'browse'"))

        h.evaluate("document.activeElement.blur(); Main.onClickSettings()")
        h.wait_for_timeout(600)
        a, b = h.evaluate(BOX, '#settings-menu'), h.evaluate(BOX, '#settings-general')
        check('Settings has the list and a page', a[2] < b[0] and h.evaluate("!chatSeen() && document.querySelector('.menu-row[aria-current]').dataset.page === 'general'") and h.locator('#btn-settings-up').is_hidden())
        h.click('[data-page="look"]')
        h.wait_for_timeout(500)
        check('a line opens its page, and the list stays', h.locator('#theme-seg').is_visible() and h.locator('#settings-menu').is_visible() and h.evaluate("document.querySelectorAll('.menu-row[aria-current]').length === 1 && document.activeElement.dataset.page === 'look'"))
        h.evaluate("openSettingsPage('shortcuts')")
        h.wait_for_timeout(400)
        check('the shortcuts lead back to Appearance', h.locator('#btn-settings-up').is_visible() and h.evaluate("document.querySelector('.menu-row[aria-current]').dataset.page === 'look'"))
        h.click('#btn-settings-up')
        h.fill('#settings-search', 'theme')
        h.wait_for_timeout(300)
        check('what is searched for shows beside the list', h.locator('#theme-seg').is_visible() and h.locator('#settings-menu').is_visible() and h.evaluate("!document.querySelector('.menu-row[aria-current]')"))
        h.fill('#settings-search', '')
        size(h, 600)
        check('narrow, it is one page again', h.locator('#settings-menu').is_hidden() and h.locator('#btn-settings-up').is_visible())
        size(h, 1440)
        h.evaluate("document.activeElement.blur()")
        h.keyboard.press('Escape')
        h.wait_for_timeout(400)
        check('Escape goes back to the room, chat and all', h.evaluate("currentScreen() === 'drop' && hasSide() && $('chat-input').value === 'half a mess'"))
        h.evaluate('Main.onClickHome()')
        h.wait_for_timeout(500)
        check('home is as it was', not h.evaluate('hasSide() || chatSeen()'))
        check('no errors', not lab.errors)
        return lab.failed


if __name__ == '__main__':
    raise SystemExit(1 if main() else 0)
