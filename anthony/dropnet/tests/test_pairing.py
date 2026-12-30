"""Trusting with a QR code, clear messages when something fails, languages apart, and resting."""
import sys
from common import *

TOAST = "(x) => document.getElementById('toast').textContent.includes(x)"
ONLINE = "trustedPairs().length === 1 && pairStatus(trustedPairs()[0]) === 'online'"


def trusted(g):
    g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('trusted')")


def main():
    a = make('a.bin', 300_001)
    with Lab() as lab:
        ok = lab.check
        h, m = lab.page('Computer'), lab.page('Phone')
        trusted(h)
        h.click('#btn-show-trust')
        h.wait_for_function('pairing.peer && pairing.peer.open', timeout=20000)
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/pairing1.png')
        read = h.evaluate("""async () => { await loadScript('ux/scripts/vendor/jsqr.min.js'); const c = $('pairing-qr'); const i = c.getContext('2d').getImageData(0, 0, c.width, c.height); return jsQR(i.data, i.width, i.height).data; }""")
        ok('the code can be read', read == h.evaluate('pairingLink(pairing.ticket)') and m.evaluate('(x) => ticketFrom(x)', read) == h.evaluate('pairing.ticket'))
        # someone with another secret, at the same place
        x = lab.page('Thief')
        bad = x.evaluate("""async (place) => { const real = pairingPlace; pairingPlace = async () => place; const r = await scanSide('ab'.repeat(16)).then(() => 'in', () => 'out'); pairingPlace = real; return r; }""", h.evaluate('pairing.peer.id'))
        ok('without the secret nobody gets in', bad == 'out' and h.evaluate('trustedPairs().length') == 0 and x.evaluate('trustedPairs().length') == 0)
        # the phone's own camera: a link
        ticket = h.evaluate('pairing.ticket')
        m.evaluate("(t) => { location.hash = '#trust=' + t; }", ticket)
        m.wait_for_selector('#ask-overlay.open')
        ok('a link asks first, and leaves the address', m.evaluate('trustedPairs().length === 0 && !location.hash') and 'Trust the device' in m.inner_text('#ask-title'))
        m.wait_for_timeout(400)
        m.screenshot(path=WORK + '/pairing2.png')
        m.click('#btn-ask-yes')
        for g in (h, m):
            g.wait_for_function('trustedPairs().length === 1', timeout=25000)
        ok('both trust each other, no room needed', all(g.evaluate('trustedPairs()[0].admit && !state.live && !state.peer') for g in (h, m)) and h.evaluate('trustedPairs()[0].key') == m.evaluate('trustedPairs()[0].key'))
        ok('  by name', h.evaluate('pairName(trustedPairs()[0])') == 'Phone' and m.evaluate('pairName(trustedPairs()[0])') == 'Computer')
        ok('  the card is closed and the list is open', h.is_hidden('#pairing-overlay') and m.is_visible('#trusted-list'))
        x.evaluate('(t) => { useTicket(t); }', ticket)
        x.wait_for_selector('#ask-overlay.open', timeout=30000)
        ok('the code works once, and says so', x.inner_text('#ask-title') == 'Could not connect to the other device' and x.evaluate('trustedPairs().length') == 0)
        x.click('#btn-ask-no')
        for g in (h, m):
            g.wait_for_function(ONLINE, timeout=45000)
        ok('online', True)
        # scanning again: one entry, and the name stays
        h.evaluate("changePair(trustedPairs()[0].id, { label: 'Mum' })")
        h.click('#btn-show-trust')
        h.wait_for_function('pairing.peer && pairing.peer.open', timeout=20000)
        m.evaluate('(t) => { useTicket(t); }', h.evaluate('pairing.ticket'))
        h.wait_for_function('!pairing.ticket', timeout=25000)
        h.wait_for_timeout(1500)
        ok('the same device again is still one, with its name', h.evaluate('trustedPairs().map(pairName).join()') == 'Mum' and m.evaluate('trustedPairs().length') == 1)
        for g in (h, m):
            g.wait_for_function(ONLINE, timeout=45000)
        h.wait_for_timeout(3000)
        h.wait_for_function(ONLINE, timeout=45000)

        # sending works, and says why when it does not
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [a])
        m.evaluate('Main.onClickDrop()')  # busy with something of its own
        m.set_input_files('#file-input', [a])
        h.locator('.nearby-device').click()
        m.wait_for_selector('#invite-overlay.open', timeout=20000)
        m.evaluate('answerInvite(false)')
        h.wait_for_selector('#ask-overlay.open', timeout=10000)
        ok('says why: ' + h.inner_text('#ask-text'), h.inner_text('#ask-title') == 'Could not send to Mum' and 'busy or said no' in h.inner_text('#ask-text') and h.inner_text('#btn-ask-yes') == 'Try again')
        h.wait_for_timeout(400)
        h.screenshot(path=WORK + '/pairing3.png')
        m.evaluate('Main.onClickHome()')
        h.click('#btn-ask-yes')
        m.wait_for_function('state.rx.files.length === 1', timeout=30000)
        ok('  Try again sends it', True)
        # the file is gone on the sender
        h.evaluate("state.files[0].file = { slice: () => ({ arrayBuffer: () => Promise.reject(new DOMException('gone', 'NotFoundError')) }) }")
        m.evaluate('Main.onClickPickUpAll()')
        m.wait_for_selector('#ask-overlay.open', timeout=15000)
        ok('a file that cannot be read: ' + m.inner_text('#ask-text'), m.inner_text('#ask-title') == 'Could not pick up a.bin' and 'could not read the file' in m.inner_text('#ask-text'))
        h.set_input_files('#file-input', [a])
        h.evaluate('state.files[0].file = state.files[1].file')
        m.click('#btn-ask-yes')
        ok('  Try again gets it', sha(a) in downloads(m, 1))
        # no space
        m.evaluate("pickUpFailed(state.rx.files[0].uid, whyNotKept(new DOMException('x', 'QuotaExceededError')))")
        ok('no space left says so', 'not enough storage' in m.inner_text('#ask-text'))
        m.click('#btn-ask-no')
        # offline
        m.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')
        ctx = m.context
        m.close()
        h.wait_for_function("pairStatus(trustedPairs()[0]) !== 'online'", timeout=45000)
        trusted(h)
        h.locator('.person-share').click()
        h.wait_for_selector('#ask-overlay.open', timeout=5000)
        ok('offline: says what to do', 'Mum is offline. Open DropNet there' in h.inner_text('#ask-text'))
        m = lab.page('', ctx)
        m.wait_for_timeout(1500)
        h.click('#btn-ask-yes')
        h.wait_for_function("state.share && state.share.name === 'Mum'", timeout=40000)
        ok('  Try again finds it once it is back', True)
        h.evaluate('Main.onClickHome()')

        # Learn, and older versions
        h.evaluate('Main.onClickLearn()')
        ok('Learn starts closed', h.locator('#screen-learn details[open]').count() == 0)
        h.click('#learn-add summary')
        h.click('#learn-privacy summary')
        h.wait_for_timeout(300)
        ok('one topic at a time', h.locator('#screen-learn details[open]').count() == 1 and h.evaluate("$('learn-privacy').open"))
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('about')")
        h.locator('summary', has_text='What’s new').click()
        shown = h.locator('.version-details:visible')
        ok('five versions, the older ones not loaded yet', shown.count() == 5 and h.locator('.version-details').count() == 5)
        h.click('.older-news > summary')
        h.wait_for_function("document.querySelectorAll('.older-list .version-details').length > 80")
        ok('  a small drop-down with all of them', shown.count() > 85 and h.locator('.older-list').bounding_box()['height'] < 480)
        h.locator('.older-list .version-summary').first.click()
        ok('  that open', h.locator('.older-list .about-list:visible').count() == 1)
        h.click('.older-news > summary')
        h.wait_for_timeout(200)
        ok('  and closed again', shown.count() == 5)

        # languages
        ok('English loads no other language', h.evaluate("performance.getEntriesByType('resource').filter((r) => r.name.includes('languages/')).length") == 0)
        h.evaluate("Main.onChangeLang('de')")
        h.wait_for_function("document.documentElement.lang === 'de'")
        ok('another language is loaded when chosen', h.evaluate("renderSettingsMenu(), document.querySelector('#settings-menu [data-page=general] b').textContent") == 'Allgemein')
        h2 = lab.page('', h.context)
        ok('  and there from the start next time', h2.evaluate("I18N.current === 'de' && !!I18N_DICT.de && Object.keys(I18N_DICT).length === 1") and h2.inner_text('#screen-home .action-card').startswith('Dateien ablegen'))
        h2.context.route('**/languages/fr.js*', lambda r: r.abort())
        h2.evaluate("Main.onChangeLang('fr')")
        h2.wait_for_function(TOAST, arg='Sprache konnte nicht geladen werden')
        ok('  one that cannot be loaded changes nothing', h2.evaluate("I18N.current === 'de' && state.settings.lang === 'de'"))

        # rest
        ok('the background moves while in use', x.evaluate("getComputedStyle(document.body, '::before').animationPlayState") == 'running' if x.evaluate('wakeFlow() || true') else False)
        x.wait_for_function("document.documentElement.dataset.rest === 'on'", timeout=25000)
        ok('  and rests after a while', x.evaluate("getComputedStyle(document.body, '::before').animationPlayState") == 'paused')
        x.mouse.move(50, 50)
        x.wait_for_timeout(100)
        ok('  until it is touched', x.evaluate("getComputedStyle(document.body, '::before').animationPlayState") == 'running')
        for g in (h, h2, x):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
