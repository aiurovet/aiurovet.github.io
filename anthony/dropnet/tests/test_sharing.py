import sys, zipfile
from common import *


def main():
    a, b, big = make('a.bin', 3_000_001), make('b.bin', 2_500_003), make('big.bin', 90 * MB)
    names = 'state.rx.files.map((f) => f.name).sort().join()'
    with Lab() as lab:
        ok = lab.check
        h = lab.host()
        ok('an empty room can be opened', h.evaluate('state.live && state.files.length === 0'))
        r, q = lab.page('Phone A'), lab.page('Phone B')
        lab.join(h, r)
        lab.join(h, q)
        r.set_input_files('#file-input', [a, big])
        q.wait_for_function('state.rx.files.length === 2')
        h.wait_for_function('state.rx.files.length === 2')
        ok('own files are marked', r.evaluate('state.rx.files.every((f) => f.own)') and r.locator('#rx-file-list .file-x').count() == 2)
        ok('others see who shared: ' + q.locator('.file-sub').first.inner_text(), 'from Phone A' in q.locator('.file-sub').first.inner_text())
        # room device and another guest both pick up, at the same time
        h.evaluate('(u) => Main.onSaveFile(u)', uid(h, 'big.bin'))
        q.evaluate('(u) => Main.onSaveFile(u)', uid(q, 'a.bin'))
        q.evaluate('(u) => Main.onSaveFile(u)', uid(q, 'big.bin'))
        h.wait_for_function('!!state.rx.active && state.rx.active.received > 5e6', timeout=20000)
        h.wait_for_timeout(300)
        h.locator('#guest-files').scroll_into_view_if_needed()
        h.screenshot(path=WORK + '/share1.png')
        ok('uploader sees progress: ' + r.locator('.file-sub').nth(1).inner_text(), '%' in r.locator('.file-sub').nth(1).inner_text())
        ok('guest to room', downloads(h, 1) == [sha(big)])
        ok('guest to guest', downloads(q, 2) == [sha(a), sha(big)])
        ok('nothing piles up in memory', h.evaluate('![...state.conns.values()].some((c) => c._relay)'))
        # cancelling while it passes through
        q.evaluate('(u) => { state.rx.saves.delete(u); Main.onSaveFile(u); }', uid(q, 'big.bin'))
        q.wait_for_function('!!state.rx.active && state.rx.active.received > 3e6', timeout=20000)
        q.evaluate('(u) => Main.onCancelFile(u)', uid(q, 'big.bin'))
        q.wait_for_function('!state.rx.active && !state.rx.cancelling', timeout=10000)
        q.evaluate('(u) => { state.rx.saves.delete(u); Main.onSaveFile(u); }', uid(q, 'a.bin'))
        ok('cancel, then another file', downloads(q, 3)[2] == sha(a))
        # one device only
        h.set_input_files('#file-input', [b])
        q.wait_for_function('state.rx.files.length === 3')
        h.click('#drop-file-list .file-more')
        h.locator('#sheet-options .file-to .chip', has_text='Phone A').click()
        h.click('#btn-sheet-close')
        q.wait_for_function('state.rx.files.length === 2')
        r.wait_for_function('state.rx.files.length === 3')
        ok('only the chosen device sees it', r.evaluate(names) == 'a.bin,b.bin,big.bin' and q.evaluate(names) == 'a.bin,big.bin')
        hidden = h.evaluate('state.files[0].uid')
        q.evaluate("(u) => state.rx.conn.send({ t: 'get', uid: u })", hidden)
        q.wait_for_timeout(800)
        ok('asking for it anyway fails', q.evaluate('!state.rx.active'))
        ok('tokens never reach others', not q.evaluate("JSON.stringify([state.rx.people, state.rx.files])").count(h.evaluate("[...state.members.keys()][0]")))
        q.set_input_files('#file-input', [b])
        q.click('#rx-file-list .file-more')
        q.locator('#sheet-options .file-to .chip', has_text='Phone A').click()
        q.click('#btn-sheet-close')
        h.wait_for_function('state.rx.files.length === 2')
        ok('guest shares with one guest', r.evaluate('state.rx.files.filter((f) => f.forYou).length') == 2)
        # several at once
        ok('no selection buttons until asked', r.is_hidden('#select-bar'))
        r.click('#btn-select')
        r.locator('.file-check').first.click()
        r.locator('.file-row', has=r.locator('.file-check')).nth(1).locator('.file-name').click()
        r.wait_for_timeout(300)
        r.screenshot(path=WORK + '/share2.png')
        r.click('#btn-zip-selected')
        downloads(r, 1)
        z = zipfile.ZipFile(r.dl[0].path())
        ok('selection as one ZIP: ' + str(z.namelist()), z.testzip() is None and z.namelist() == ['b.bin', 'b (2).bin'])
        # coming and going
        q.evaluate('state.rx.conn.close()')
        q.wait_for_function('!state.rx.reconnecting && state.rx.conn && state.rx.files.length === 3', timeout=20000)
        ok('offers return after a hiccup', h.evaluate('state.guestFiles.length') == 3)
        r.evaluate('Main.onClickHome()')
        h.wait_for_function('state.guestFiles.length === 1')
        ok("files leave with their owner", q.evaluate(names) == 'b.bin')
        h.evaluate('Main.onClickStop()')
        ok('private file stays private', h.evaluate("state.files[0].to !== ''"))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
