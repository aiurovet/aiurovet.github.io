"""Chat photos, reactions and replies, the shared album and the drawing board."""
import sys
from common import *
from test_home import know, row, ONLINE, TOAST

PIC = """async ([w, h, c]) => { const x = document.createElement('canvas'); x.width = w; x.height = h; const g = x.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w / 4, h / 4, w / 2, h / 2);
  return [...new Uint8Array(await (await new Promise((r) => x.toBlob(r))).arrayBuffer())]; }"""
INK = """([x, y]) => { const c = $('board'); const k = c.width / BOARD_SIDE; return [...c.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data]; }"""


def draw(g, points):
    g.wait_for_timeout(700)  # the screen may still be sliding in
    g.locator('#board').scroll_into_view_if_needed()
    b = g.locator('#board').bounding_box()
    at = [(b['x'] + x / 1200 * b['width'], b['y'] + y / 1200 * b['height']) for x, y in points]
    g.mouse.move(*at[0])
    g.mouse.down()
    for p in at[1:]:
        g.mouse.move(*p, steps=6)
    g.mouse.up()


def main():
    with Lab() as lab:
        ok = lab.check
        h, m, x = lab.page('Computer'), lab.page('Phone'), lab.page('Tablet')
        for g, n in ((h, 'Anthony'), (m, 'Mum'), (x, 'Kim')):
            g.evaluate('(n) => Main.onChangeProfileName(n)', n)
        pics = []
        for i, a in enumerate([[3000, 2000, '#c33'], [500, 900, '#36c'], [640, 480, '#2a2']]):
            pics.append(os.path.join(WORK, 'pic%d.png' % i))
            with open(pics[i], 'wb') as f:
                f.write(bytes(h.evaluate(PIC, a)))
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [pics[0]])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        lab.join(h, m)
        lab.join(h, x)
        for g in (h, m, x):
            g.evaluate('Main.onClickChat()')

        # photos
        m.set_input_files('#chat-photo-input', [pics[0], pics[1]])
        for g in (h, x):
            g.wait_for_function('state.chat.length === 2 && state.chat.every((q) => q.photo && q.photo.data)', timeout=20000)
        ok('photos arrive in the chat, made smaller', x.evaluate("Math.max(...state.chat.map((q) => q.photo.w)) === 1600 && state.chat.every((q) => q.photo.data.byteLength < CHAT_PHOTO_MAX)"))
        x.wait_for_function("[...document.querySelectorAll('.chat-photo img')].filter((i) => i.naturalWidth).length === 2")
        ok('  and are shown', True)
        x.locator('.chat-photo').first.click()
        ok('  tap to see it large', x.is_visible('#preview-overlay') and x.locator('#preview-body img').count() == 1)
        x.wait_for_timeout(500)
        x.evaluate('Main.onClosePreview()')
        x.locator('.chat-msg').first.get_by_role('button', name='Save').click()
        ok('  Save keeps it: ' + (downloads(x, 1) and x.dl[0].suggested_filename), x.dl[0].suggested_filename.startswith('DropNet photo 20') and x.dl[0].suggested_filename.endswith('.jpg'))

        # reactions
        h.evaluate("postChat('Dinner at six?')")
        for g in (m, x):
            g.wait_for_function('state.chat.length === 3')
        last = lambda g: g.locator('.chat-msg').last
        last(m).get_by_role('button', name='React', exact=True).click()
        ok('six reactions to choose from', m.locator('.react-choice').count() == 6)
        m.wait_for_timeout(300)
        m.screenshot(path=WORK + '/extras1.png')
        m.locator('.react-choice').first.click()
        x.wait_for_function('(state.chat[2].reacts || []).length === 1')
        last(x).locator('.react-chip').click()
        for g in (h, m, x):
            g.wait_for_function('(state.chat[2].reacts || []).length === 2')
        ok('everyone sees who reacted', last(h).locator('.react-chip').inner_text() == '👍 2' and sorted(last(h).locator('.react-chip').get_attribute('title').split(', ')) == ['Kim', 'Mum'])
        ok('  my own is marked', 'mine' in last(x).locator('.react-chip').get_attribute('class') and 'mine' not in last(h).locator('.react-chip').get_attribute('class'))
        last(x).get_by_role('button', name='React', exact=True).click()
        x.locator('.react-choice').nth(1).click()
        h.wait_for_function("state.chat[2].reacts.map((r) => r.e).sort().join() === [REACTIONS[0], REACTIONS[1]].sort().join()")
        ok('one reaction each, a new one replaces it', True)
        last(m).locator('.react-chip', has_text='👍').click()
        h.wait_for_function('state.chat[2].reacts.length === 1')
        ok('the same again takes it back', True)
        x.evaluate("state.rx.conn.send({ t: 'react', id: state.chat[2].id, e: '<b>x</b>' })")
        h.wait_for_timeout(500)
        ok('nothing else gets in', h.evaluate('state.chat[2].reacts.length') == 1)

        # replies
        last(m).get_by_role('button', name='Reply').click()
        ok('Reply shows what it is about', m.inner_text('#chat-quote-text') == 'Anthony: Dinner at six?')
        m.fill('#chat-input', 'Yes!')
        m.click('#btn-chat-send')
        x.wait_for_function('state.chat.length === 4')
        ok('  on the other devices too', last(x).locator('.chat-quoted').inner_text() == 'Anthony: Dinner at six?')
        # someone who reads further up is not pulled down
        h.evaluate("for (let i = 0; i < 25; i++) postChat('line ' + i)")
        x.wait_for_function('state.chat.length === 29')
        x.evaluate("$('chat-list').scrollTop = 0")
        h.evaluate("postChat('one more')")
        x.wait_for_function('state.chat.length === 30')
        ok('reading further up stays there', x.evaluate("$('chat-list').scrollTop") == 0)

        # comes back to the room: photos and reactions are still there
        x.evaluate('Main.onClickBack()')
        # album
        x.click('#btn-album-rx')
        x.set_input_files('#album-input', [pics[2]])
        for g in (h, m):
            g.evaluate("Main.onClickBack()")
            g.wait_for_function('albumFiles().length === 2', timeout=15000)
        h.click('#btn-album-host')
        m.click('#btn-album-rx')
        for g in (h, m, x):
            g.wait_for_function("document.querySelectorAll('.album-tile img').length === 2", timeout=20000)
        ok('album has the photos of everyone', sorted(m.locator('.album-by').all_inner_texts()) == ['Anthony', 'Kim'] and sorted(h.locator('.album-by').all_inner_texts()) == ['Kim', 'You'])
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/extras2.png')
        m.locator('.album-tile').first.click()
        ok('  one after another', m.inner_text('#preview-count') == '1 / 2')
        m.evaluate('Main.onStepPhoto(1)')
        ok('  next', m.inner_text('#preview-count') == '2 / 2')
        m.evaluate('Main.onClosePreview()')
        n = len(m.dl)
        m.click('#btn-album-save')
        m.wait_for_function('albumFiles().every((q) => state.rx.saves.has(q.f.uid))', timeout=20000)
        ok('  Save all', sorted(downloads(m, n + 2)[n:]) == sorted([sha(pics[0]), sha(pics[2])]) and m.is_hidden('#btn-album-save'))
        for g in (h, m, x):
            g.evaluate('Main.onClickBack()')
        ok('back in the room', h.evaluate("currentScreen() === 'drop'") and m.evaluate("currentScreen() === 'browse'"))

        # drawing board
        for g in (h, m):
            g.click('#btn-board-host' if g is h else '#btn-board-rx')
        draw(h, [(200, 200), (1000, 200)])
        m.wait_for_function('board.lines.size === 1 && [...board.lines.values()][0].p.length > 4')
        m.wait_for_timeout(300)
        ok('a line appears on the other device', m.evaluate(INK, [600, 200])[3] > 200 and h.evaluate(INK, [600, 200])[3] > 200)
        ok('  who is elsewhere gets a hint', x.evaluate('board.news') and x.evaluate("$('btn-board-rx').textContent.includes('•')"))
        m.click('.board-color >> nth=1')
        m.click('.board-size >> nth=2')
        draw(m, [(300, 900), (600, 600), (900, 900)])
        h.wait_for_function('board.lines.size === 2')
        h.wait_for_timeout(300)
        red = h.evaluate(INK, [600, 605])
        ok('colors and thickness too', red[0] > 180 and red[1] < 80 and red[3] > 200)
        h.click('#btn-board-rubber')
        draw(h, [(600, 100), (600, 300)])
        m.wait_for_function('board.lines.size === 3')
        m.wait_for_timeout(300)
        ok('the eraser works everywhere', m.evaluate(INK, [600, 200])[3] == 0 and m.evaluate(INK, [300, 200])[3] > 200)
        m.click('#btn-board-undo')
        h.wait_for_function('board.lines.size === 2')
        ok('Undo takes back only my own line', h.evaluate('[...board.lines.values()].every((q) => q.mine)') and m.is_disabled('#btn-board-undo'))
        h.click('#btn-board-undo')
        m.wait_for_function('board.lines.size === 1')
        m.wait_for_timeout(200)
        ok('  an erased part comes back', m.evaluate(INK, [600, 200])[3] > 200)
        m.evaluate("state.rx.conn.send({ t: 'draw', op: 'undo', id: [...board.lines.keys()][0] })")
        m.evaluate("state.rx.conn.send({ t: 'draw', op: 'add', line: { id: [...board.lines.keys()][0], c: 0, w: 5, p: [1, 1] } })")
        for bad in ("{ id: 'x', c: 0, w: 5, p: [1, 1] }", "{ id: 'abcdef0123', c: 99, w: 5, p: [1, 1] }", "{ id: 'abcdef0123', c: 0, w: 5, p: [1, 'a'] }", "{ id: 'abcdef0123', c: 0, w: 1e9, p: [1, 1] }"):
            m.evaluate("state.rx.conn.send({ t: 'draw', op: 'add', line: %s })" % bad)
        h.wait_for_timeout(700)
        ok('nobody can change the lines of others', h.evaluate('board.lines.size === 1 && [...board.lines.values()][0].p.length > 4'))
        h.click('#btn-board-rubber')
        draw(h, [(100, 600), (500, 1000), (900, 500), (1100, 1000)])
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/extras3.png', full_page=True)
        # a newcomer sees the board as it is
        y = lab.page('Late')
        lab.join(h, y)
        y.wait_for_function('board.lines.size === 2')
        ok('a newcomer sees the drawing', y.evaluate('[...board.lines.values()].every((q) => !q.mine)'))
        # comes back after a break: own lines are still own
        x.click('#btn-board-rx')
        x.wait_for_function('board.lines.size === 2')
        draw(x, [(100, 100), (200, 100)])
        h.wait_for_function('board.lines.size === 3')
        x.evaluate("state.rx.conn.close()")
        x.wait_for_function('state.rx.reconnecting || !state.rx.conn.open', timeout=10000)
        x.wait_for_function('boardOnline() && board.lines.size === 3 && [...board.lines.values()].filter((q) => q.mine).length === 1', timeout=40000)
        ok('after a break the board is back, with my lines mine', True)
        ok('  photos and reactions too', x.evaluate('state.chat.filter((q) => q.photo && q.photo.data).length === 2 && state.chat[2].reacts.length === 1'))
        # to the chat, as a file, and clear
        with h.expect_download() as d:
            h.click('#btn-board-save')
        ok('saved as a picture', d.value.suggested_filename == 'DropNet drawing.png' and os.path.getsize(d.value.path()) > 3000)
        h.click('#btn-board-chat')
        m.wait_for_function('state.chat.length === 31 && state.chat[30].photo && state.chat[30].photo.data', timeout=15000)
        ok('sent to the chat', h.evaluate("currentScreen()") == 'chat')
        h.evaluate('Main.onClickBack(); Main.onClickBoard()')
        h.click('#btn-board-clear')
        ok('Clear asks first', 'everyone' in h.inner_text('#ask-text'))
        h.click('#btn-ask-yes')
        for g in (h, m, x, y):
            g.wait_for_function('board.lines.size === 0')
        ok('  cleared for everyone', True)
        for g in (h, m, x):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        for g in (x, y, m):
            g.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickBack(); Main.onClickStop(); Main.onClickHome()')
        ok('gone with the room', h.evaluate('state.chat.length === 0 && board.lines.size === 0'))

        # with one person
        know(h, 'Anthony', m, 'Mum')
        for g, n in ((h, 'Mum'), (m, 'Anthony')):
            g.wait_for_function(ONLINE, arg=n, timeout=45000)
        h.wait_for_timeout(6000)
        h.wait_for_function('chatHasExtras.call && dmLinks(readPeople()[0].id).some(linkHasExtras)', timeout=45000)
        m.wait_for_function('dmLinks(readPeople()[0].id).some(linkHasExtras)', timeout=45000)
        for g in (h, m):
            g.evaluate('openDm(readPeople()[0].id)')
        h.set_input_files('#chat-photo-input', [pics[1]])
        m.wait_for_function('dmLog(state.dm).length === 1 && !!dmLog(state.dm)[0].photo.data', timeout=15000)
        ok('photo to one person', True)
        last(m).get_by_role('button', name='React', exact=True).click()
        m.locator('.react-choice').nth(1).click()
        h.wait_for_function('(dmLog(state.dm)[0].reacts || []).length === 1')
        m.wait_for_function('!dmLog(state.dm)[0].reactNews')
        ok('  reaction comes back', last(h).locator('.react-chip').get_attribute('title') == 'Mum')
        last(m).get_by_role('button', name='Reply').click()
        m.fill('#chat-input', 'Lovely')
        m.click('#btn-chat-send')
        h.wait_for_function('dmLog(state.dm).length === 2')
        ok('  reply without my own name for them', h.evaluate('dmLog(state.dm)[1].quote') == 'Photo')
        m.screenshot(path=WORK + '/extras4.png')
        # closed and opened again
        m2 = lab.page('', m.context)
        m.close()
        m2.evaluate('openDm(readPeople()[0].id)')
        m2.wait_for_function("[...document.querySelectorAll('.chat-photo img')].some((i) => i.naturalWidth)", timeout=10000)
        ok('photo, reaction and reply are kept on this device', m2.evaluate("dmLog(state.dm)[0].reacts.length === 1 && dmLog(state.dm)[1].quote === 'Photo'"))
        m2.evaluate('forgetDms(readPeople()[0].id)')
        m2.wait_for_timeout(500)
        ok('and gone when the chat is deleted', m2.evaluate("(async () => (await (await caches.open('dropnet-chat-photos')).keys()).length)()") == 0)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
