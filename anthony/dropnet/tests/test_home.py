"""The home screen: sharing and chatting with people, own devices, and offers to add someone."""
import sys
from common import *

STATUS = "(name) => personStatus(readPeople().find((p) => p.name === name).id)"
ONLINE = "(name) => { const p = readPeople().find((x) => x.name === name); return p && personStatus(p.id) === 'online'; }"
TOAST = "(x) => document.getElementById('toast').textContent.includes(x)"


def know(a, an, b, bn):
    """Both have added each other earlier, without having swapped addresses."""
    for g, name in ((a, bn), (b, an)):
        g.evaluate("([key, name]) => { savePairs([...trustedPairs(), { id: secureToken(), key, name, at: Date.now(), admit: true }]); sortOldPairs(); lookForInvited(); }", [(an + bn).encode().hex().ljust(48, 'a')[:48], name])


def row(g, name):
    return g.locator('#people-list .person-row', has_text=name)


def main():
    a, b, c = make('a.bin', 3_000_001), make('b.bin', 2_500_003), make('c.bin', 20_001)
    with Lab() as lab:
        ok = lab.check
        h, m = lab.page('Computer'), lab.page('Phone')
        for g, n in ((h, 'Anthony'), (m, 'Mum')):
            g.evaluate('(n) => Main.onChangeProfileName(n)', n)
        # older devices become people by themselves
        h.evaluate("savePairs([{ id: 'old', key: 'cd'.repeat(24), name: 'Old laptop', at: 1, admit: true }]); sortOldPairs()")
        ok('devices trusted before become people', row(h, 'Old laptop').count() == 1)
        row(h, 'Old laptop').locator('.person-share').click()
        ok('  offline: says so', h.evaluate(TOAST, 'Old laptop is offline') and h.evaluate('currentScreen()') == 'home')
        row(h, 'Old laptop').locator('.file-x').click()
        ok('  removing asks first', h.inner_text('#ask-title') == 'Remove Old laptop?')
        h.click('#btn-ask-yes')
        ok('  removed', h.evaluate('trustedPairs().length === 0 && readPeople().length === 0') and h.is_visible('#people-empty'))

        know(h, 'Anthony', m, 'Mum')
        for g, n in ((h, 'Mum'), (m, 'Anthony')):
            g.wait_for_function(ONLINE, arg=n, timeout=45000)
        h.wait_for_function("trustedPairs()[0].plat && (linksOf(trustedPairs()[0].id)[0] || {}).network === 'same'", timeout=10000)
        h.wait_for_timeout(6000) # they have swapped addresses and moved to a lasting connection
        for g, n in ((h, 'Mum'), (m, 'Anthony')):
            g.wait_for_function(ONLINE, arg=n, timeout=45000)
        ok('online with a green dot', row(h, 'Mum').locator('.is-online').count() == 1 and row(h, 'Mum').locator('.settings-desc').inner_text() == 'Online')
        h.screenshot(path=WORK + '/home1.png', full_page=True)

        # share: straight to her, nobody else sees it
        row(h, 'Mum').locator('.person-share').click()
        ok('Share opens the file list for her', h.inner_text('#share-bar-text') == 'Sharing with Mum' and h.is_hidden('#nearby'))
        h.set_input_files('#file-input', [a])
        m.wait_for_function('state.rx.files.length === 1', timeout=25000)
        ok('files go straight to her', h.evaluate('state.live && state.devices.size === 1') and h.is_hidden('#live-join'))
        h.wait_for_timeout(600)
        h.screenshot(path=WORK + '/home2.png', full_page=True)
        h.click('#btn-show-code')
        ok('the code is there when needed', h.is_visible('#live-join'))
        x = lab.page('Visitor')
        lab.join(h, x)
        ok('a visitor does not see her file', x.evaluate('state.rx.files.length') == 0)
        h.evaluate("addText('only for mum')")
        m.wait_for_function('state.rx.texts.length === 1')
        x.wait_for_timeout(500)
        ok('  nor her text', x.evaluate('state.rx.texts.length') == 0)
        x.evaluate("(u) => state.rx.conn.send({ t: 'get', uid: u, offset: 0 })", h.evaluate('state.files[0].uid'))
        x.wait_for_timeout(800)
        ok('  and cannot ask for it', h.evaluate('state.conns.size') == 2 and h.evaluate("(u) => ![...state.members.values()].some((q) => q.name === 'Visitor' && canSee(state.files.find((f) => f.uid === u), q.id))", h.evaluate('state.files[0].uid')))
        m.evaluate('Main.onClickPickUpAll()')
        ok('it arrives whole', sha(a) in downloads(m, 1))
        m.evaluate('Main.onClickHome()')
        x.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')
        ok('afterwards everything is as before', h.evaluate('state.share === null'))

        # chat with one person
        for g, n in ((h, 'Mum'), (m, 'Anthony')):
            g.wait_for_function(ONLINE, arg=n, timeout=45000)
        h.wait_for_function('dmLinks(readPeople()[0].id).length === 1')
        row(h, 'Mum').locator('.person-chat').click()
        ok('chat is with her', h.inner_text('#app-bar-title').strip() == 'Mum' and h.is_visible('#dm-note') and h.is_hidden('#chat-note'))
        h.fill('#chat-input', 'Hello Mum')
        h.click('#btn-chat-send')
        m.wait_for_function('dm.unread.size === 1', timeout=8000)
        ok('she sees that something came', 'Chat · 1' in row(m, 'Anthony').inner_text() and m.evaluate(TOAST, 'Hello Mum'))
        h.wait_for_function('dmLog(state.dm)[0].sent')
        row(m, 'Anthony').locator('.person-chat').click()
        m.fill('#chat-input', 'Hello!')
        m.click('#btn-chat-send')
        h.wait_for_function('dmLog(state.dm).length === 2')
        ok('and answers', m.evaluate('dm.unread.size') == 0 and h.locator('#chat-list .chat-head').count() == 2)
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/home3.png')
        # a recording stays with its own chat
        h.evaluate("voice.step = 'ready'; voice.dm = state.dm; voice.made = { type: 'audio/webm', secs: 1, data: new ArrayBuffer(9) }; Main.onClickBack(); openDm(readPeople()[0].id)")
        ok('a voice message waits in her chat', h.evaluate('voice.step') == 'ready')
        h.evaluate("openDm('me')")
        ok('  and never ends up in another one', h.evaluate("voice.step === '' && !voice.made"))
        h.evaluate("showScreen('home'); openDm(readPeople()[0].id)")
        # she goes offline
        m.evaluate('nearby.keep = nearbyWanted; nearbyWanted = () => false; startNearby()')
        h.wait_for_function('personStatus(state.dm) === "offline"', timeout=40000)
        ok('offline: nothing can be sent', 'offline' in h.inner_text('#chat-status') and h.evaluate("$('btn-chat-send').disabled"))
        h.evaluate("postDm('are you there')")
        m.evaluate('nearbyWanted = nearby.keep; lookForInvited()')
        m.wait_for_function("dmLog(state.dm).some((x) => x.text === 'are you there')", timeout=45000)
        m.wait_for_timeout(500)
        ok('what did not arrive comes later, once', m.evaluate('dmLog(state.dm).length') == 3)
        h.evaluate('Main.onClickBack()')
        ok('back to the people', h.evaluate("currentScreen() === 'home' && state.dm === ''"))
        ok('chats are kept on this device', h.evaluate("JSON.parse(localStorage.getItem('dropnet-chats'))[readPeople()[0].id].length") == 3)

        # my second device
        h.wait_for_function(ONLINE, arg='Mum', timeout=45000)
        h.wait_for_function('trustedPairs()[0].inbox')
        h.click('#home-me')
        h.click('#btn-my-device')
        h.wait_for_timeout(600)
        h.screenshot(path=WORK + '/home4.png')
        link = h.evaluate('inviteLink(adding.shown)')
        t = lab.page('Tablet', settle=2500)
        t.evaluate('(l) => { location.hash = l.split("#")[1]; }', link)
        t.wait_for_selector('#offer-overlay.open')
        ok('asks whether it is my device', t.inner_text('#offer-title') == 'Is this your device too?' and t.is_hidden('#offer-name'))
        t.wait_for_timeout(400)
        t.screenshot(path=WORK + '/home5.png')
        t.click('#btn-offer-yes')
        t.wait_for_function("trustedPairs().some((p) => p.person === 'me')", timeout=45000)
        ok('no second question on the first device', h.is_hidden('#newcomer-overlay'))
        t.wait_for_function("readPeople().length === 1 && state.settings.profileName === 'Anthony'", timeout=30000)
        ok('my name and people come along', t.evaluate('readPeople()[0].name') == 'Mum')
        m.wait_for_function('readNotices().length === 1', timeout=30000)
        if m.evaluate("currentScreen() !== 'home'"):
            m.evaluate('Main.onClickBack()')
        ok('she is told: ' + m.inner_text('#home-notices p'), m.inner_text('#home-notices p') == 'Anthony added a device: Tablet' and m.evaluate('pairsOf(readPeople()[0].id).length') == 2)
        m.screenshot(path=WORK + '/home6.png', full_page=True)
        t.wait_for_function(ONLINE, arg='Mum', timeout=45000)
        ok('the new device reaches her by itself', True)
        ok('no key was copied', t.evaluate('trustedPairs().map((p) => p.key)').count(h.evaluate('trustedPairs()[0].key')) == 0)
        row(t, 'Mum').locator('.person-share').click()
        t.set_input_files('#file-input', [b])
        m.wait_for_function("state.rx.files.some((f) => f.name === 'b.bin')", timeout=25000)
        ok('  and can share with her', True)
        m.evaluate('Main.onClickHome()')
        t.evaluate('Main.onClickStop(); Main.onClickHome()')
        # someone added later is known on both; someone removed stays removed
        k = lab.page('Kims phone')
        k.evaluate("Main.onChangeProfileName('Kim')")
        know(h, 'Anthony', k, 'Kim')
        h.wait_for_function(ONLINE, arg='Kim', timeout=45000)
        h.wait_for_function("trustedPairs().find((p) => p.name === 'Kim').inbox")
        h.evaluate('tellMyDevices()')
        t.wait_for_function("readPeople().some((p) => p.name === 'Kim')", timeout=20000)
        ok('someone added later appears on both', True)
        t.evaluate("removePerson(readPeople().find((p) => p.name === 'Kim').id)")
        h.evaluate('tellMyDevices()')
        t.evaluate('tellMyDevices()')
        t.wait_for_timeout(1500)
        ok('removed on one, it does not come back', t.evaluate('readPeople().length') == 1 and h.evaluate('readPeople().length') == 2)
        m.click('.notice-remove')
        ok('she can refuse the new device', m.evaluate('trustedPairs().length === 1 && readNotices().length === 0'))
        # a friend cannot take over the device of another friend
        ok('nobody can replace a device of someone else', h.evaluate("""() => { const [mum, kim] = ['Mum', 'Kim'].map((n) => trustedPairs().find((p) => personOf(p.person).name === n));
          onVouch({ pair: kim, conn: { open: false } }, { key: 'ef'.repeat(24), device: { name: 'x', inbox: mum.inbox } });
          return trustedPairs().some((p) => p.key === mum.key) && !trustedPairs().some((p) => p.key === 'ef'.repeat(24)); }"""))

        # open, but the network is in the way
        h.evaluate("PEER_CONFIG.iceTransportPolicy = 'relay'; for (const l of [...nearby.links.values()]) closeLink(l); 0")
        k.evaluate("PEER_CONFIG.iceTransportPolicy = 'relay'; for (const l of [...nearby.links.values()]) closeLink(l); nearby.peer.destroy(); startNearby(); 0")
        h.evaluate('nearby.peer.destroy(); lookForInvited()')
        h.wait_for_function("(n) => personStatus(readPeople().find((p) => p.name === n).id) === 'blocked'", arg='Kim', timeout=60000)
        ok('yellow when a network blocks it', row(h, 'Kim').locator('.is-blocked').count() == 1)
        row(h, 'Kim').locator('.person-share').click()
        ok('  Share explains what to do', h.inner_text('#blocked-title') == 'Can’t connect to Kim' and 'hotspot' in h.inner_text('#blocked-overlay'))
        h.wait_for_timeout(400)
        h.screenshot(path=WORK + '/home7.png')
        h.evaluate('delete PEER_CONFIG.iceTransportPolicy; nearby.peer.destroy(); 0')
        k.evaluate('delete PEER_CONFIG.iceTransportPolicy; nearby.peer.destroy(); startNearby(); 0')
        k.wait_for_timeout(1500)
        h.click('#btn-blocked-retry')
        h.wait_for_function(ONLINE, arg='Kim', timeout=45000)
        ok('  Try again', True)

        # which network
        same = [({'candidateType': 'host', 'address': '192.168.1.2'}, {'candidateType': 'host', 'address': 'x.local'}), ({'candidateType': 'srflx', 'address': '1.2.3.4'}, {'candidateType': 'srflx', 'address': '1.2.3.4'}),
                ({'candidateType': 'host', 'address': '192.168.1.2'}, {'candidateType': 'prflx', 'address': '192.168.1.9'}), ({'candidateType': 'host', 'address': '2001:db8:1:2::5'}, {'candidateType': 'srflx', 'address': '2001:db8:1:2::9'})]
        other = [({'candidateType': 'srflx', 'address': '1.2.3.4'}, {'candidateType': 'srflx', 'address': '5.6.7.8'}), ({'candidateType': 'host', 'address': '192.168.1.2'}, {'candidateType': 'prflx', 'address': '5.6.7.8'}), ({'candidateType': 'relay', 'address': ''}, {'candidateType': 'host', 'address': ''})]
        ok('knows another network', all(h.evaluate('(p) => networkFrom(...p)', list(p)) == 'same' for p in same) and all(h.evaluate('(p) => networkFrom(...p)', list(p)) == 'other' for p in other))
        h.evaluate("window.realNetwork = networkOf; networkOf = async () => 'other'; 0")
        x.evaluate("networkOf = async () => 'other'; 0")
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [c])
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        lab.join(h, x)
        h.wait_for_selector('.net-label', timeout=8000)
        x.wait_for_selector('#net-note:not([hidden])', timeout=8000)
        ok('both are told about different networks', h.evaluate(TOAST, 'Visitor is on another network') and x.evaluate(TOAST, 'is on another network'))
        x.screenshot(path=WORK + '/home8.png')
        h.evaluate('networkOf = realNetwork; 0')
        x.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')

        # the third time, an offer
        for i in range(3):
            h.evaluate('Main.onClickDrop()')
            h.set_input_files('#file-input', [c])
            h.evaluate('Main.onClickGoLive()')
            h.wait_for_function('state.live')
            lab.join(h, x)
            h.wait_for_function('[...state.conns.values()].some((y) => y._met)', timeout=10000)
            n = len(x.dl)
            x.evaluate('Main.onClickPickUpAll()')
            downloads(x, n + 1)
            h.wait_for_function('(n) => readMet().length === 1 && readMet()[0].count === n', arg=i + 1, timeout=10000)
            if i < 2:
                h.wait_for_timeout(3200)
                ok('no question after %d' % (i + 1), h.is_hidden('#ask-overlay'))
                x.evaluate('Main.onClickHome()')
                h.evaluate('Main.onClickStop(); Main.onClickHome()')
        h.wait_for_selector('#ask-overlay.open', timeout=10000)
        ok('after three: ' + h.inner_text('#ask-title'), h.inner_text('#ask-title') == 'Add Visitor to your people?' and '3 times' in h.inner_text('#ask-text'))
        h.wait_for_timeout(400)
        h.screenshot(path=WORK + '/home9.png')
        h.click('#btn-ask-yes')
        x.wait_for_selector('#trust-offer:not([hidden])')
        ok('the other one is asked too', x.evaluate('trustedPairs().some((p) => !p.admit)'))
        x.locator('#trust-offer .btn.filled').click()
        h.wait_for_function(TOAST, arg='Visitor is now in your people')
        ok('both have each other', h.evaluate("readPeople().some((p) => p.name === 'Visitor')") and x.evaluate("readPeople().some((p) => p.name === 'Anthony')") and h.evaluate('readMet().length') == 0)
        x.evaluate('Main.onClickHome()')
        h.evaluate('Main.onClickStop(); Main.onClickHome()')

        # learn and about
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('about')")
        h.click('#btn-learn')
        ok('Learn has eight parts', h.locator('#screen-learn details').count() == 8 and h.inner_text('#app-bar-title') == 'Learn')
        h.locator('#learn-dots summary').click()
        h.wait_for_timeout(300)
        h.screenshot(path=WORK + '/home10.png', full_page=True)
        h.evaluate('Main.onClickBack()')
        ok('closing it leads back to About', h.is_visible('#btn-learn') and h.evaluate('currentScreen()') == 'settings')
        h.evaluate('Main.onClickBack()')
        ok('  and then home', h.evaluate('currentScreen()') == 'home')
        for g in (h, m, t, x):
            ok('nothing sticks out', g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
