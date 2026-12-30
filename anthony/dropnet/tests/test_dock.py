"""The bar of an open room, its menu, and the groups in Settings."""
from common import *


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        ok('no bar without a room', h.is_hidden('#dock'))
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [make('a.jpg', 9000), make('b.pdf', 9000)])
        ok('  nor while choosing', h.is_hidden('#dock') and h.is_visible('#dropzone'))
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        ok('a room has it', h.is_visible('#dock') and h.is_hidden('#dropzone'))
        r = lab.page('Phone')
        lab.join(h, r)
        r.wait_for_timeout(500)
        ok('guests too, with no dot yet', r.is_visible('#dock') and h.locator('.has-news').count() + r.locator('.has-news').count() == 0)
        with r.expect_file_chooser() as fc:
            r.click('#btn-dock-add')
        fc.value.set_files(make('c.jpg', 8000))
        h.wait_for_selector('#btn-dock-more.has-news', timeout=5000)
        ok('a photo from someone else: a dot', r.locator('.has-news').count() == 0)
        h.click('#btn-dock-more')
        h.wait_for_timeout(450)
        ok('the menu', h.locator('#dock-menu button:visible').count() == 5 and h.evaluate("document.activeElement.id === 'btn-copy-code'"))
        h.keyboard.press('Escape')
        h.wait_for_selector('#dock-menu', state='hidden', timeout=3000)
        ok('  Escape closes only the menu', h.is_hidden('#dock-menu') and h.evaluate("currentScreen() === 'drop' && document.activeElement.id === 'btn-dock-more'"))
        h.click('#btn-dock-more')
        h.wait_for_timeout(450)
        h.locator('.live-head').click()
        h.wait_for_selector('#dock-menu', state='hidden', timeout=3000)
        ok('  so does a tap beside it', h.is_hidden('#dock-menu') and h.locator('.has-news').count() == 0)
        from_more(h, '#btn-lock')
        ok('  Lock room', h.evaluate('state.locked') and h.is_hidden('#dock-menu'))
        h.click('#live-code')
        h.wait_for_timeout(300)
        ok('the code can be tapped', 'Code copied' in h.inner_text('#toast') and h.evaluate('navigator.clipboard.readText()') == h.evaluate('state.code'))
        r.click('#btn-chat-rx')
        r.fill('#chat-input', 'Hi')
        r.click('#btn-chat-send')
        h.wait_for_function("$('btn-chat-host').textContent.includes('1')", timeout=5000)
        ok('unread messages', h.locator('#btn-chat-host.filled .icon svg').count() == 1)
        ok('  no bar in the chat', r.is_hidden('#dock'))
        for g in (h, r):
            g.set_viewport_size({'width': 360, 'height': 600})
        r.evaluate('Main.onClickBack()')
        h.mouse.wheel(0, 300)
        h.wait_for_timeout(400)
        small = h.locator('.dock.is-small').count()
        h.mouse.wheel(0, -300)
        h.wait_for_timeout(400)
        ok('it makes room while scrolling down', small == 1 and h.locator('.dock.is-small').count() == 0)
        wide = []
        for lang in ('de', 'ru', 'ja', 'fr', 'ar'):
            h.evaluate('(l) => Main.onChangeLang(l)', lang)
            h.wait_for_timeout(600)
            b = h.locator('#dock').bounding_box()
            wide.append(b['x'] >= 0 and b['x'] + b['width'] <= 360)
        ok('it fits a small phone in every language', all(wide))
        h.evaluate("Main.onChangeLang('en')")
        h.evaluate('Main.onClickStop()')
        h.wait_for_timeout(200)
        ok('gone with the room', h.is_hidden('#dock') and h.is_visible('#dropzone'))

        # Settings
        s = lab.page('Tablet')
        s.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('general')")
        groups = '.settings-group:visible'
        ok('groups are closed', s.locator(groups).count() == 5 and s.locator(groups + '[open]').count() == 0)
        s.locator(groups).nth(1).locator('summary').click()
        s.fill('#settings-search', 'screen awake')
        s.wait_for_timeout(200)
        ok('searching opens the right one', s.evaluate("$('set-wake').checkVisibility()") and s.locator(groups).count() == 1)
        s.fill('#settings-search', '')
        s.wait_for_timeout(200)
        ok('  and leaves them as they were', s.locator(groups + '[open]').count() == 1 and s.evaluate("$('set-notify').checkVisibility()"))
        ok('every setting is still there', s.evaluate("""['set-lang', 'set-name', 'sort-seg', 'set-autojoin', 'set-autocopy', 'set-remcode', 'set-autodl', 'set-notify', 'set-notify-transfers',
          'set-notify-chat', 'set-toasts', 'set-wake', 'icon-menu-list', 'btn-check', 'btn-backup', 'btn-restore', 'theme-seg', 'swatch-row', 'wallpaper-row', 'size-seg', 'start-seg',
          'set-intro', 'set-intro-style', 'font-seg', 'corners-seg', 'set-motion', 'set-compact', 'set-blobs', 'flow-seg', 'glow-seg', 'glass-seg'].every((id) => $(id))"""))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
