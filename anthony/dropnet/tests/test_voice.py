"""Voice messages and disappearing files."""
import sys
from common import *


def main():
    a, b, big = make('a.bin', 3_000_001), make('b.bin', 2_500_003), make('big.bin', 90 * MB)
    with Lab() as lab:
        ok = lab.check
        h = lab.host([a, b])
        r, q = lab.page('Phone A'), lab.page('Phone B')
        lab.join(h, r)
        lab.join(h, q)
        # hold to talk
        for g in (h, r):
            g.evaluate('Main.onClickChat()')
        r.wait_for_timeout(500)

        def spot():
            box = r.locator('#btn-voice').bounding_box()
            return box['x'] + 10, box['y'] + 10
        x, y = spot()
        r.mouse.move(x, y)
        r.mouse.down()
        r.wait_for_timeout(2300)
        r.screenshot(path=WORK + '/voice-hold.png')
        moved = spot()[1] - y
        ok('says what letting go does', 'Let go to send' in r.inner_text('#voice-bar'))
        r.mouse.up()
        for g in (h, q, r):
            g.wait_for_function('state.chat.length === 1 && !!state.chat[0].voice && !!state.chat[0].voice.data')
        ok('voice reaches the room and the other guest', h.evaluate('state.chat[0].name') == 'Phone A' and q.evaluate('state.chat[0].voice.secs') in (1, 2, 3))
        ok(f'  the button stays under the finger ({moved:.1f})', abs(moved) < 4)
        ok('  same sound everywhere: ' + str(h.evaluate('[state.chat[0].voice.type, state.chat[0].voice.data.byteLength]')), h.evaluate('state.chat[0].voice.data.byteLength') == q.evaluate('state.chat[0].voice.data.byteLength'))
        ok('  sent, microphone off', r.evaluate('state.chat[0].sent && !voice.stream && !voice.step') and r.is_hidden('#voice-bar'))
        ok('  shown as unread', q.evaluate('state.chatUnread') == 1)
        h.click('.voice-play')
        h.wait_for_function('state.chat[0].audio && state.chat[0].audio.currentTime > .4')
        r.fill('#chat-input', 'did you hear that?')
        r.click('#btn-chat-send')
        h.wait_for_function('state.chat.length === 2')
        ok('  keeps playing when a message comes', h.evaluate('!state.chat[0].audio.paused'))
        h.wait_for_function('state.chat[0].audio.ended', timeout=8000)
        h.screenshot(path=WORK + '/voice-chat.png')
        # slide away
        r.wait_for_timeout(400)
        x, y = spot()
        r.mouse.move(x, y)
        r.mouse.down()
        r.wait_for_timeout(900)
        r.mouse.move(x, y - 200)
        r.mouse.up()
        r.wait_for_timeout(500)
        ok('sliding away cancels', r.evaluate('state.chat.length === 2 && !voice.stream && !voice.step'))
        # tap, then Send; tap, then Cancel
        r.wait_for_timeout(300)
        r.mouse.click(*spot())
        r.wait_for_timeout(1500)
        ok('a tap records on', r.evaluate("voice.step === 'recording'") and r.is_visible('#btn-voice-send'))
        r.click('#btn-voice-send')
        h.wait_for_function('state.chat.length === 3 && !!state.chat[2].voice')
        r.wait_for_timeout(300)
        r.mouse.click(*spot())
        r.wait_for_timeout(700)
        r.click('#btn-voice-cancel')
        ok('Cancel throws it away', r.evaluate('state.chat.length === 3 && !voice.stream'))
        r.wait_for_timeout(300)
        r.mouse.click(*spot())
        r.wait_for_timeout(1200)
        r.evaluate('history.length; showScreen("browse")')
        r.wait_for_timeout(900)
        ok('leaving the chat stops the microphone but keeps the message', r.evaluate("voice.step === 'ready' && !voice.stream"))
        r.evaluate('Main.onClickChat()')
        r.click('#btn-voice-send')
        h.wait_for_function('state.chat.length === 4')
        # the sender talks, B lost its log
        h.evaluate("cancelVoice(); postChat('Voice message', { voice: state.chat[0].voice })")
        q.wait_for_function('state.chat.length === 5 && !!state.chat[4].voice.data')
        ok('from the sender too', q.evaluate('state.chat[4].name') == 'Host')
        q.evaluate('state.chat = []; state.rx.conn.close()')
        q.wait_for_function('state.chat.length === 5 && state.chat.filter((x) => x.voice).every((x) => x.voice.data)', timeout=30000)
        ok('a returning device gets the sound again', True)
        ok('odd voice data is refused', h.evaluate("cleanVoice({ type: 'text/html', secs: 1, data: new ArrayBuffer(5) }) === null && cleanVoice({ type: 'audio/mp4', secs: 1, data: new ArrayBuffer(4e6) }) === null"))
        # an older version gets a text
        ok('older versions get a text', h.evaluate("(() => { const m = chatFor({ metadata: { version: '0.2.70' } }, state.chat[0]); return !m.voice && m.text.includes('Update DropNet'); })()"))

        # one pick-up
        for g in (h, r, q):
            g.evaluate("showScreen(state.live ? 'drop' : 'browse')")
        h.locator('.file-more').first.click()
        h.locator('.file-life').first.select_option('once')
        h.click('#btn-sheet-close')
        r.wait_for_function('state.rx.files[0].once === true')
        ok('others see it', 'Gone after one pick-up' in r.inner_text('#rx-file-list') and r.evaluate('!state.rx.files[0].play && state.rx.files[1].play'))
        h.wait_for_timeout(800)
        h.screenshot(path=WORK + '/vanish-sender.png')
        ok('fits on a phone', h.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#drop-file-list .file-x')].every((x) => x.getBoundingClientRect().right <= innerWidth)"))
        r.locator('#rx-file-list .file-btn').first.click()
        got = downloads(r, 1)
        h.wait_for_function('state.files.length === 1')
        ok('gone after one pick-up, and it arrived whole', got == [sha(a)] and 'was picked up and is gone' in h.inner_text('#toast'))
        q.wait_for_function('state.rx.files.length === 1')
        ok('who has it can still save it again', r.evaluate("state.rx.files.length === 2 && state.rx.files[1].gone") and 'Save again' in r.inner_text('#rx-file-list'))
        # two at once
        h.set_input_files('#file-input', big)
        h.evaluate("state.files[1].life = 'once'; onHostFilesChanged()")
        r.wait_for_function("state.rx.files.some((f) => f.name === 'big.bin' && f.once)")
        r.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'big.bin').uid)")
        r.wait_for_function('state.rx.active && state.rx.active.received > 1e6', timeout=20000)
        q.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'big.bin').uid)")
        q.wait_for_function("document.getElementById('toast').textContent === 'Someone else is picking up this file'", timeout=20000)
        ok('only one device can have it', True)
        r.evaluate('state.rx.conn.close()')
        r.wait_for_function('state.rx.active && state.rx.active.received > 2e6', timeout=40000)
        ok('  it survives a connection drop', h.evaluate("state.files.some((f) => f.name === 'big.bin')"))
        got = downloads(r, 2, 120)
        ok('  and arrives whole', got[1:] == [sha(big)])
        h.wait_for_function("!state.files.some((f) => f.name === 'big.bin')")
        # cancelled: stays
        h.set_input_files('#file-input', big)
        h.evaluate("state.files[1].life = 'once'; onHostFilesChanged()")
        q.wait_for_function("state.rx.files.some((f) => f.name === 'big.bin' && f.once)")
        q.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'big.bin').uid)")
        q.wait_for_function('state.rx.active && state.rx.active.received > 1e6', timeout=20000)
        q.evaluate('Main.onCancelFile(state.rx.active.uid)')
        q.wait_for_function('!state.rx.active')
        h.wait_for_timeout(800)
        ok('cancelled: still there for the next', h.evaluate("(state.files.find((f) => f.name === 'big.bin') || {}).takenBy") == '')
        h.evaluate('state.files.splice(1); onHostFilesChanged()')
        # time
        h.evaluate("state.files[0].life = '10'; startLife(state.files[0]); onHostFilesChanged()")
        q.wait_for_function('state.rx.files.length === 1 && state.rx.files[0].goesAt > Date.now() + 500000')
        ok('shows until when', 'Available until' in q.inner_text('#rx-file-list') and 'Available until' in h.inner_text('#drop-file-list'))
        h.evaluate('state.files[0].goesAt = Date.now() + 1500')
        q.wait_for_function('state.rx.files.length === 0', timeout=8000)
        ok('gone when the time is over', h.evaluate('state.files.length') == 0)
        # a guest's file, picked up by the other guest and by the sender
        for g, name in ((q, 'guest'), (h, 'sender')):
            r.set_input_files('#file-input', b)
            r.wait_for_function('state.offers.length === 1')
            r.evaluate("state.offers[0].life = 'once'; onSharesChanged()")
            g.wait_for_function("state.rx.files.some((f) => f.name === 'b.bin' && f.once)")
            before = len(g.dl)
            g.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'b.bin' && f.once).uid)")
            ok(f"guest's file goes to the {name}", downloads(g, before + 1)[before:] == [sha(b)])
            r.wait_for_function('state.offers.length === 0', timeout=10000)
            h.wait_for_function('state.guestFiles.length === 0')
            ok('  and is gone', True)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
