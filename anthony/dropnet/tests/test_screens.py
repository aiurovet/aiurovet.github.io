"""Swiping a file, the options panel, the room in one line, the chat, open rooms of trusted devices and the pop-up messages."""
from common import *
from PIL import Image
from test_trusted import know


def touch(g):
    c = g.context.new_cdp_session(g)
    c.send('Emulation.setTouchEmulationEnabled', {'enabled': True})
    return c


def slide(g, c, row, dx, dy=0, x=None, hold=False):
    b = g.locator(row).bounding_box()
    x, y = b['x'] + b['width'] / 2 if x is None else x, b['y'] + b['height'] / 2
    c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    for i in range(1, 11):
        c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 10, 'y': y + dy * i / 10}]})
        g.wait_for_timeout(16)
    if hold:
        return
    c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    g.wait_for_timeout(450)


def main():
    with Lab() as lab:
        ok = lab.check
        pic = make('sea.jpg', 10)
        Image.new('RGB', (900, 600), (20, 120, 200)).save(pic)
        h, r = lab.page('PC'), lab.page('Phone')
        for g in (h, r):
            g.set_viewport_size({'width': 390, 'height': 780})
        know(h, 'PC', r, 'Phone')

        # Pick up files, with a trusted device that opens a room
        r.evaluate('Main.onClickPick()')
        ok('the scanner is next to the code', r.evaluate("Math.abs($('btn-scan').getBoundingClientRect().top - $('code-input').getBoundingClientRect().top) < 2") and r.is_hidden('#dock'))
        ok('no open rooms yet', r.is_visible('#pick-rooms-empty') and r.locator('.pick-room').count() == 0)
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [pic, make('a.pdf', 5000), make('b.pdf', 6000), make('c.pdf', 7000)])
        h.wait_for_timeout(500)
        ok('a message pops up at the top', h.evaluate("$('toast').getBoundingClientRect().top < 140 && getComputedStyle($('toast')).pointerEvents === 'none'"))
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        ok('alone, the room shows its code', h.is_hidden('#room-bar') and h.is_visible('#live-code') and h.is_visible('#btn-stop'))
        r.wait_for_selector('.pick-room', timeout=40000)
        ok('the open room is there: ' + r.inner_text('.pick-room').replace('\n', ' '), 'PC' in r.inner_text('.pick-room') and r.is_hidden('#pick-rooms-empty'))
        h.evaluate('state.locked = true')
        r.wait_for_function("!document.querySelector('.pick-room')", timeout=9000)
        ok('  not when it is locked', True)
        h.evaluate("state.locked = false; state.share = { name: 'x', pairs: ['other'] }")
        r.wait_for_timeout(4600)
        ok('  nor when it is for someone else', r.locator('.pick-room').count() == 0)
        h.evaluate('state.share = null')
        r.wait_for_selector('.pick-room', timeout=9000)
        r.click('.pick-room')
        r.wait_for_function('state.rx.files.length === 4', timeout=20000)
        ok('one tap joins, no PIN', h.evaluate('state.devices.size === 1 && !state.activeJoinRequest'))

        # The room in one line
        ok('the room folds into one line', h.is_visible('#room-bar') and h.is_hidden('#live-code') and h.is_hidden('#btn-stop') and h.inner_text('#room-bar-text') == h.evaluate('state.code'))
        ok('  who is there still shows', 'Phone' in h.inner_text('#live-devices'))
        top = h.evaluate("document.querySelector('#drop-file-list').getBoundingClientRect().top")
        ok(f'  files start at {top:.0f}, tools below them', top < 320 and h.evaluate("$('add-tools').getBoundingClientRect().top > $('drop-file-list').getBoundingClientRect().bottom"))
        h.click('#room-bar')
        ok('  a tap shows it all', h.is_visible('#live-code') and h.is_visible('#btn-stop') and h.get_attribute('#room-bar', 'aria-expanded') == 'true')
        h.evaluate('renderDevices()')
        ok('  and it stays so', h.is_visible('#live-code'))
        h.click('#room-bar')
        h.click('#btn-add-text')
        h.fill('#text-draft', 'half a')
        h.evaluate('toggleRoomBar(); toggleRoomBar()')
        ok('  typing is not disturbed', h.evaluate("document.activeElement.id") == 'text-draft')
        h.evaluate("$('text-draft').value = ''; $('text-draft').blur(); $('text-composer').hidden = true")

        # Options
        h.wait_for_function("state.files[0].thumb", timeout=8000)
        h.locator('#drop-file-list .file-more').first.click()
        h.wait_for_function("(document.querySelector('#sheet-picture img') || {}).naturalWidth === 900", timeout=5000)
        ok('options in a panel, with a big picture', h.is_visible('#file-sheet') and h.inner_text('#sheet-name') == 'sea.jpg')
        h.wait_for_timeout(500)
        ok('  at the bottom', h.evaluate("Math.abs(document.querySelector('.sheet-card').getBoundingClientRect().bottom - innerHeight) < 2"))
        h.locator('#sheet-options input').first.fill('Our beach')
        h.keyboard.press('Enter')
        h.wait_for_timeout(200)
        ok('  a new name', h.inner_text('#sheet-name') == 'Our beach.jpg' and h.evaluate("state.files[0].name") == 'Our beach.jpg')
        h.locator('#sheet-options input').nth(1).fill('At noon')
        h.click('#btn-sheet-close')
        h.wait_for_timeout(200)
        ok('  what was typed counts when closing', h.evaluate("state.files[0].note") == 'At noon' and h.is_hidden('#file-sheet'))
        ok('  the focus is back on its button', h.evaluate("document.activeElement.classList.contains('file-more')"))
        h.locator('#drop-file-list .file-more').nth(1).click()
        h.locator('#sheet-options input').first.type('half')
        h.evaluate('renderDropList()')
        ok('  half a word survives a change of the list', h.locator('#sheet-options input').first.input_value().count('half') == 1)
        h.keyboard.press('Escape')
        ok('  Escape closes it', h.is_hidden('#file-sheet'))
        h.evaluate("openSheet(state.files[1].uid)")
        h.wait_for_timeout(450)
        b = h.locator('#sheet-head').bounding_box()
        h.mouse.move(150, b['y'] + 10)
        h.mouse.down()
        h.mouse.move(150, b['y'] + 160, steps=5)
        h.mouse.up()
        ok('  pulled down it closes', h.is_hidden('#file-sheet'))
        h.evaluate("openSheet(state.files[1].uid); state.files.splice(1, 1); renderDropList()")
        ok('  it goes with its file', h.is_hidden('#file-sheet') and h.evaluate('openOptions.size') == 0)
        h.evaluate('onSharesChanged()')
        r.wait_for_function('state.rx.files.length === 3', timeout=5000)

        # Swiping
        c, d = touch(r), touch(h)
        n = r.evaluate("state.rx.files.length")
        one = '#rx-file-list .file-row:nth-child(2)'
        slide(r, c, one, 50)
        ok('a short swipe does nothing', r.evaluate('state.rx.saves.size') == 0 and r.evaluate("!document.querySelector('.swipe-under')"))
        slide(r, c, one, 40, 200)
        ok('nor does scrolling', r.evaluate('state.rx.saves.size') == 0)
        r.evaluate("""() => { const row = document.querySelector('#rx-file-list .file-row:nth-child(2)'); const y = row.getBoundingClientRect().top + 20;
            for (const [type, x] of [['pointerdown', 18], ['pointermove', 120], ['pointermove', 300], ['pointerup', 300]]) row.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y })); }""")
        ok('nor one from the edge', r.evaluate('state.rx.saves.size') == 0)
        slide(r, c, one, -200)
        ok('the other way there is nothing to do', r.evaluate('state.rx.files.length') == n and r.evaluate("!document.querySelector('.is-swiped')"))
        slide(r, c, one, 170, x=60, hold=True)
        ok('  it shows what will happen', r.evaluate("document.querySelector('.swipe-under.is-pick.is-ready').offsetWidth") > 90)
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        r.wait_for_function('state.rx.saves.size === 1', timeout=10000)
        ok('swiped to pick up', r.evaluate("[...state.rx.saves.keys()][0] === state.rx.files[1].uid"))
        r.wait_for_timeout(300)
        slide(r, c, one, 200, x=60)
        ok('  not twice', r.evaluate('state.rx.queue.length === 0 && !state.rx.active'))
        slide(h, d, '#drop-file-list .file-row:nth-child(2)', -220, x=330)
        ok('swiped to take out', h.evaluate('state.files.length') == 2 and h.is_visible('#undo-bar'))
        h.click('#btn-undo-remove')
        ok('  and Undo brings it back', h.evaluate('state.files.length') == 3)
        slide(h, d, '#drop-file-list .file-row:nth-child(2)', 220, x=60)
        ok('  one cannot pick up one\'s own', h.evaluate('state.files.length') == 3)
        r.evaluate("Main.onChangeLang('ar')")
        r.wait_for_timeout(700)
        slide(r, c, '#rx-file-list .file-row:nth-child(1)', -220, x=330)
        r.wait_for_function('state.rx.saves.size === 2', timeout=10000)
        ok('in Arabic the other way round', True)
        r.evaluate("Main.onChangeLang('en')")
        r.wait_for_timeout(700)

        # Chat
        r.evaluate('Main.onClickChat()')
        r.wait_for_timeout(500)
        gap = "innerHeight - document.querySelector('.chat-compose').getBoundingClientRect().bottom"
        ok('the message box is at the bottom', 0 <= r.evaluate(gap) < 40 and r.evaluate('document.documentElement.scrollHeight <= innerHeight + 1'))
        r.fill('#chat-input', 'Hello')
        r.click('#btn-chat-send')
        r.wait_for_timeout(500)
        ok('  the first message is right above it', r.evaluate("$('chat-input').closest('.chat-compose').getBoundingClientRect().top - $('chat-list').lastElementChild.getBoundingClientRect().bottom") < 40)
        for i in range(25):
            r.evaluate(f"postChat('Message {i}')")
        r.wait_for_timeout(500)
        ok('  many scroll inside, the last one in view', 0 <= r.evaluate(gap) < 40 and r.evaluate("(l => l.scrollHeight > l.clientHeight + 100 && l.scrollHeight - l.scrollTop - l.clientHeight < 5)($('chat-list'))"))
        r.set_viewport_size({'width': 390, 'height': 460})
        r.wait_for_timeout(300)
        ok('  with less room, as for a keyboard', 0 <= r.evaluate(gap) < 40 and r.evaluate("(l => l.scrollHeight - l.scrollTop - l.clientHeight < 5)($('chat-list'))"))

        # Everyone leaves
        h.evaluate('Main.onClickStop()')
        if h.is_visible('#ask-overlay'):
            h.click('#btn-ask-yes')
        h.wait_for_function('!state.live')
        ok('afterwards all is in its old place', h.is_hidden('#room-bar') and h.evaluate("$('add-tools').previousElementSibling.id") == 'folder-input')
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
