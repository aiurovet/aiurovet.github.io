"""The thanks button above the list: after any pick-up, until it is used or the room is left."""
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.host([make('one.bin', 5000), make('two.bin', 6000)], name='PC')
        r = lab.page('Phone')
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 2', timeout=10000)
        ok('nothing to thank for yet', r.is_hidden('#rx-thanks') and h.is_hidden('#guest-thanks'))
        r.evaluate('Main.onSaveFile(state.rx.files[0].uid)')
        r.wait_for_selector('#rx-thanks:not([hidden])', timeout=10000)
        ok('there after one small file', r.is_hidden('#done-card') and r.inner_text('#rx-thanks').split('\n')[-1].strip().endswith('Say thanks'))
        r.wait_for_timeout(13000)
        ok('  and it stays', r.is_visible('#rx-thanks'))
        r.click('#rx-thanks')
        h.wait_for_function("!$('toast').hidden && $('toast').textContent.includes('Phone: Thanks!')", timeout=4000)
        ok('the sender sees it', True)
        ok('  then it goes', r.is_hidden('#rx-thanks'))
        r.evaluate('renderRxList()')
        ok('  and stays away', r.is_hidden('#rx-thanks'))
        r.evaluate('Main.onSaveFile(state.rx.files[1].uid)')
        r.wait_for_selector('#rx-thanks:not([hidden])', timeout=10000)
        ok('back after the next file', r.evaluate('thanks.uids.length') == 1)

        # The room picks up from a guest
        r.set_input_files('#file-input', [make('mine.bin', 7000)])
        h.wait_for_function('state.guestFiles.length === 1', timeout=10000)
        h.wait_for_timeout(600)
        h.evaluate('Main.onSaveFile(state.guestFiles[0].uid)')
        h.wait_for_selector('#guest-thanks:not([hidden])', timeout=10000)
        h.wait_for_timeout(2200)
        h.click('#guest-thanks')
        r.wait_for_function("!$('toast').hidden && $('toast').textContent.includes('PC: Thanks!')", timeout=4000)
        ok('the room can thank a guest', h.is_hidden('#guest-thanks'))

        # An older sender does not know it; leaving ends it
        r.evaluate('state.rx.hostHasThanks = false; renderRxList()')
        ok('hidden with an older sender', r.is_hidden('#rx-thanks'))
        r.evaluate('state.rx.hostHasThanks = true; renderRxList()')
        ok('  shown otherwise', r.is_visible('#rx-thanks'))
        r.evaluate('resetReceiver()')
        ok('gone with the room', r.evaluate('thanks.uids.length') == 0)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
