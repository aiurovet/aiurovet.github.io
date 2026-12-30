"""Settings: the list, its pages, the way back, and searching."""
from common import *

PAGES = ['general', 'trusted', 'sharing', 'notify', 'sounds', 'look', 'device', 'iconmenu', 'history', 'backup', 'about']
CARDS = "[...document.querySelectorAll('#settings-pages .settings-card')].filter((x) => x.checkVisibility()).length"


def main():
    with Lab() as lab:
        ok = lab.check
        g = lab.page('Phone')
        g.set_viewport_size({'width': 390, 'height': 780})
        g.click('#nav-settings')
        ok('Settings opens as a list', g.evaluate("[...document.querySelectorAll('.menu-row')].map((x) => x.dataset.page)") == PAGES and g.evaluate(CARDS) == 0)
        ok('  each line says what is there', g.evaluate("[...document.querySelectorAll('.menu-row small')].every((x) => x.textContent.length > 4)"))
        seen = []
        for id in PAGES:
            g.click(f'[data-page={id}]')
            g.wait_for_timeout(330)
            seen.append(g.evaluate(CARDS) > 0 and g.is_hidden('#settings-menu') and g.evaluate("document.activeElement.id") == 'settings-page-title' and g.evaluate('scrollY') == 0
                        and g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            g.click('#btn-settings-up')
            seen.append(g.is_visible('#settings-menu') and g.evaluate("document.activeElement.dataset.page") == id)
        ok('every line opens its page, and Settings leads back to it', all(seen))
        g.click('[data-page=notify]')
        ok('only its own things are there', g.is_visible('#set-notify') and g.is_hidden('#set-lang') and g.is_hidden('#set-wake') and g.evaluate(CARDS) == 1)
        g.keyboard.press('Escape')
        ok('Escape goes one step up', g.is_visible('#settings-menu'))
        g.click('[data-page=look]')
        g.evaluate('Main.onClickShortcuts()')
        ok('the shortcuts belong to Appearance', g.inner_text('#settings-back-text') == 'Appearance' and g.is_visible('#shortcut-list'))
        g.click('#btn-settings-up')
        ok('  and lead back there', g.inner_text('#settings-page-title') == 'Appearance' and g.is_visible('#theme-seg'))
        g.click('#nav-settings')
        ok('the button in the bar leads to the list', g.is_visible('#settings-menu'))

        # Searching
        g.fill('#settings-search', 'screen awake')
        g.wait_for_timeout(200)
        ok('searching finds it on any page', g.evaluate("$('set-wake').checkVisibility()") and g.evaluate(CARDS) == 1 and g.is_hidden('#settings-menu'))
        g.fill('#settings-search', 'theme')
        g.wait_for_timeout(200)
        ok('  also in Appearance', g.is_visible('#theme-seg'))
        g.fill('#settings-search', 'zzzz')
        g.wait_for_timeout(200)
        ok('  or says that there is nothing', g.is_visible('#settings-search-empty') and g.evaluate(CARDS) == 0)
        g.fill('#settings-search', '')
        g.wait_for_timeout(200)
        ok('  and then the list is back', g.is_visible('#settings-menu') and g.evaluate(CARDS) == 0 and g.is_hidden('#settings-search-empty'))

        # Changing something keeps the page
        g.click('[data-page=sounds]')
        g.evaluate('renderSettings()')
        ok('a change does not leave the page', g.inner_text('#settings-page-title') == 'Sounds' and g.evaluate(CARDS) == 1)
        g.click('#nav-learn')
        g.click('#nav-settings')
        ok('coming again starts with the list', g.is_visible('#settings-menu'))
        g.click('[data-page=about]')
        g.click('#btn-learn')
        g.evaluate('Main.onClickBack()')
        ok('Learn more leads back to About', g.inner_text('#settings-page-title') == 'About')
        g.evaluate('Main.onClickBack()')
        ok('the cross closes Settings', g.evaluate("currentScreen()") == 'home')

        # From right to left
        g.evaluate("Main.onChangeLang('ar')")
        g.wait_for_timeout(700)
        g.click('#nav-settings')
        g.wait_for_timeout(700)
        box = lambda q: g.evaluate("(q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.right]; }", q)
        a, b = box('#dock-pill'), box('#nav-settings')
        ok('Arabic: the mark is under the chosen one', abs(a[0] - b[0]) < 3 and abs(a[1] - b[1]) < 3)
        g.click('[data-page=notify]')
        g.wait_for_timeout(400)
        a, b = box('#set-notify + .switch-track .switch-thumb'), box('#set-notify + .switch-track')
        ok('  the knob is inside its switch', a[0] >= b[0] - 1 and a[1] <= b[1] + 1)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
