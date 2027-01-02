"""Your own buttons, what a tap does, left-handed, favourite settings and resetting one page."""
from PIL import Image

from common import *

ORDER = "() => [...document.querySelectorAll('.tiles')[0].children].filter((x) => x.offsetHeight).map((x) => x.textContent.trim())"


def main():
    os.makedirs(WORK, exist_ok=True)
    pic = os.path.join(WORK, 'Lake.png')
    Image.new('RGB', (300, 200), (40, 120, 200)).save(pic)
    with Lab() as lab:
        ok = lab.check
        h = lab.page('PC')
        page = lambda x: h.evaluate("(x) => { if (currentScreen() !== 'settings') Main.onClickSettings(); openSettingsPage(x); }", x)

        # Buttons
        h.evaluate('Main.onClickDrop()')
        first = h.evaluate(ORDER)
        page('buttons')
        names = h.locator('.tile-row b').all_inner_texts()
        ok(f'All buttons this device has are in the list {names}', names == first)
        h.locator('.tile-row', has_text='Text or link').locator('button[data-by="-1"]').click()
        ok('The button that was pressed keeps the focus', h.evaluate("document.activeElement.closest('[data-tile]').dataset.tile") == 'text')
        h.locator('.tile-row', has_text='Paste').locator('label').click()
        h.evaluate('Main.onClickDrop()')
        want = [x for x in first if x != 'Paste']
        i = want.index('Text or link')
        want[i - 1], want[i] = want[i], want[i - 1]
        now = h.evaluate(ORDER)
        ok(f'Moved and hidden {now}', 'Paste' not in now and now.index('Text or link') < len(first) - 1 and len(now) == len(first) - 1)
        h.reload()
        h.wait_for_timeout(1500)
        h.evaluate('Main.onClickDrop()')
        ok('Kept', h.evaluate(ORDER) == now)
        h.evaluate("for (const id of Object.keys(TILES)) if (!state.settings.tilesOff.includes(id)) switchTile(id, false)")
        ok('Without any there is no gap', h.evaluate("document.querySelector('.tiles').offsetHeight") == 0)

        # Taps
        h.set_input_files('#file-input', [pic, make('Box.bin', 4000)])
        h.wait_for_timeout(900)
        row = lambda n: h.locator('#drop-file-list .file-row', has_text=n).locator('.file-main')
        row('Lake').click()
        h.wait_for_timeout(500)
        ok('A tap shows the preview at first', h.evaluate("!$('preview-overlay').hidden && !toolOpen()"))
        h.evaluate('closePreview()')
        page('buttons')
        h.click('#tapown-seg [data-value="edit"]')
        h.evaluate('Main.onClickDrop()')
        row('Lake').click()
        h.wait_for_function("tool.on && tool.id === 'photo'", timeout=9000)
        ok('or the editor', True)
        h.evaluate('closeTool()')
        h.evaluate("Main.onClickSetting('tapOwn', 'options')")
        for n in ('Lake', 'Box'):
            row(n).click()
            h.wait_for_timeout(400)
            ok(f'or the options: {n}', h.evaluate("!$('file-sheet').hidden") and n in h.inner_text('#file-sheet'))
            h.click('#btn-sheet-close')
            h.wait_for_timeout(400)

        # Left-handed
        side = "(() => { const r = document.querySelector('#drop-file-list .file-row'); const at = (x) => r.querySelector(x).getBoundingClientRect().left; return [at('.file-x'), at('.file-more'), at('.file-icon')]; })()"
        a = h.evaluate(side)
        h.evaluate("Main.onClickSetting('leftHand', true)")
        b = h.evaluate(side)
        ok('The buttons move to the left', a[2] < a[1] < a[0] and b[0] < b[1] < b[2])
        ok('also at the top', h.evaluate("$('btn-settings').getBoundingClientRect().left < $('app-bar-title').getBoundingClientRect().left"))

        # Files from others
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        g = lab.page('Guest')
        g.evaluate("state.settings.tapGot = 'edit'; saveSettings()")
        lab.join(h, g)
        g.wait_for_function('state.rx.files.length === 2', timeout=9000)
        g.evaluate("Main.onSaveFile(state.rx.files.find((x) => x.name === 'Lake.png').uid)")
        g.wait_for_function('state.rx.saves.size === 1', timeout=9000)
        g.wait_for_timeout(600)
        g.locator('#rx-file-list .file-row', has_text='Lake').locator('.file-main').click()
        g.wait_for_function("tool.on && tool.id === 'photo'", timeout=9000)
        ok('A file from someone else can open in the editor', True)

        # Favourites
        p = lab.page('Phone')
        p.set_viewport_size({'width': 390, 'height': 800})
        p.evaluate('Main.onClickSettings()')
        ok('It says how to pin', p.is_visible('.pin-tip'))
        p.click('[data-page=notify]')
        p.locator('.settings-row', has=p.locator('#set-toasts')).click(button='right', position={'x': 30, 'y': 12})
        p.wait_for_timeout(700)
        ok('Hold or right-click offers it', 'Show toasts' in p.inner_text('#btn-pin'))
        p.click('#btn-pin')
        p.wait_for_timeout(400)
        p.evaluate("state.settings.pins.push(keyOf(unitFor('set-volume')), 'no-such-thing'); saveSettings(); openSettingsPage('menu')")
        ok('They are at the top of the list', p.locator('.fav-row').count() == 2 and p.evaluate("$('settings-menu').firstChild.className.includes('fav-card')"))
        was = p.evaluate('state.settings.toasts')
        p.locator('.fav-row .switch').first.click()
        ok('A switch works right there', p.evaluate('state.settings.toasts') == (not was))
        p.locator('.fav-go').nth(1).click()
        p.wait_for_timeout(600)
        ok('The others lead to their place', p.evaluate("state.settingsTab") == 'sounds' and p.is_visible('#set-volume') and p.locator('.is-found').count() == 1)
        p.evaluate("openSettingsPage('menu')")
        p.click('.fav-head button')
        p.locator('.fav-row .file-x').first.click()
        ok('Edit takes one away', p.evaluate("state.settings.pins.includes('set-toasts')") is False and p.locator('.fav-row').count() == 1)
        ok('Every setting that can be held knows itself', p.evaluate("[...document.querySelectorAll('#settings-pages :is(.settings-row, .settings-part)')].filter((x) => keyOf(x)).every((x) => unitFor(keyOf(x)))"))

        # One page
        p.evaluate("Object.assign(state.settings, { sort: 'size', volume: 90, font: 'serif', lang: 'auto' }); state.settings.looks = [{ id: 'a', name: 'A', set: cleanLook(state.settings) }]; saveSettings(); openSettingsPage('look')")
        p.click('#btn-page-reset')
        p.click('#btn-ask-yes')
        p.wait_for_timeout(400)
        ok('Only that page starts again, and saved looks stay', p.evaluate("[state.settings.font, state.settings.sort, state.settings.volume, state.settings.looks.length].join()") == 'system,size,90,1')
        ok('Then there is nothing more to reset', p.is_disabled('#btn-page-reset') and p.is_visible('#btn-look-back'))
        p.evaluate("openSettingsPage('about')")
        ok('No button where nothing can be reset', p.is_hidden('#btn-page-reset'))
        ok('All of these are real settings', p.evaluate("Object.keys(PAGE_KEYS).every((id) => settingsPage(id) && pageKeys(id).every((k) => k in DEFAULT_SETTINGS))"))
        p.evaluate("state.settings.tiles = ['x', 'text']; state.settings.pins = [7, '<b>']; state.settings.tapOwn = 'boom'; saveSettings(); loadSettings()")
        ok('Odd values do no harm', p.evaluate("state.settings.tiles.join() === 'text,camera,paste,folder' && !state.settings.pins.length && state.settings.tapOwn === 'preview'"))
        for w, t_ in ((320, 640), (1280, 800)):
            p.set_viewport_size({'width': w, 'height': t_})
            p.evaluate("openSettingsPage('buttons')")
            p.wait_for_timeout(300)
            ok(f'{w}: everything fits', p.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#buttons-card button')].every((x) => x.scrollWidth <= x.clientWidth + 1)"))
    finish(lab)


main()
