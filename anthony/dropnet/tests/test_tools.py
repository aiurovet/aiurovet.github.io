import os, re
from PIL import Image
from common import *

SIZES = [(390, 800), (360, 640), (844, 390), (1280, 800)]


def put(name, data):
    path = os.path.join(WORK, name)
    with open(path, 'wb') as f:
        f.write(data if isinstance(data, bytes) else data.encode())
    return path


# A PDF with three pages, one line on each. The first page has a border that starts away from 0.
def pdf(name, words=('First page', 'Second page', 'Third page')):
    parts = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[%s]/Count %d>>' % (' '.join(f'{4 + i * 2} 0 R' for i in range(len(words))), len(words)), '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
    for i, x in enumerate(words):
        box = '[20 30 320 430]' if not i else '[0 0 300 400]'
        text = f'BT /F1 24 Tf 60 340 Td ({x}) Tj ET'
        parts += [f'<</Type/Page/Parent 2 0 R/MediaBox{box}/Resources<</Font<</F1 3 0 R>>>>/Contents {5 + i * 2} 0 R>>', f'<</Length {len(text)}>>stream\n{text}\nendstream']
    out, at = '%PDF-1.4\n', []
    for i, x in enumerate(parts):
        at.append(len(out))
        out += f'{i + 1} 0 obj{x}endobj\n'
    start = len(out)
    out += f'xref\n0 {len(parts) + 1}\n0000000000 65535 f \n' + ''.join(f'{x:010} 00000 n \n' for x in at) + f'trailer<</Size {len(parts) + 1}/Root 1 0 R>>\nstartxref\n{start}\n%%EOF'
    return put(name, out)


SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" onload="window.bad=1"><script>window.bad=1</script><rect width="200" height="100" fill="#2b3a8f"/><circle cx="50" cy="50" r="30" style="fill:red"/></svg>'


# Opening, changing and saving files, shared and received.
def main():
    os.makedirs(WORK, exist_ok=True)
    photo = os.path.join(WORK, 'two_sides.png')
    im = Image.new('RGB', (600, 400), (200, 40, 40))
    im.paste((40, 60, 200), (300, 0, 600, 400))
    im.save(photo)
    files = [photo, pdf('contract.pdf'), put('hello.js', 'const name = 1;\r\n// name\r\nconsole.log(Name);\r\n'), put('trip.md', '# Trip\n\n- [ ] Pack **bags**\n- [x] Book\n\n<img src=x onerror="window.bad=1">\n'),
             put('film.srt', '1\n00:00:01,000 --> 00:00:03,000\nHello\n\n2\n00:00:04,500 --> 00:00:06,000\n<i>Bye</i>\n'), put('sign.svg', SVG), put('sun.gpl', 'GIMP Palette\nName: x\n#\n255 0 0\tred\n0 0 255\tblue\n'), put('data.json', '{"a":[1,2]}')]
    with Lab() as lab:
        ok = lab.check
        h = lab.host(files, name='Laptop')
        h.wait_for_function('state.files.length === 8')
        row = lambda g, name: g.locator('.file-row[data-uid]', has_text=name).locator('.file-name').first
        ready = "tool.on && !!document.querySelector('#tool .tl-main-btn')"
        go = lambda g, name: (row(g, name).click(), g.wait_for_function(ready, timeout=20000))
        act = lambda g, a: g.locator(f'#tool [data-act="{a}"]:visible').first.click()
        shown = lambda g: g.evaluate('tool.on.state()')
        entry = lambda g, name: g.evaluate("(n) => { const f = state.files.find((x) => x.name === n); return { uid: f.uid, size: f.size, before: !!f.before }; }", name)
        words = lambda g, name: g.evaluate("(n) => state.files.find((x) => x.name === n).file.text()", name)
        gone = "$('tool-overlay').hidden"

        def drag(g, sel, points):
            b = g.locator(sel).bounding_box()
            at = [(b['x'] + x * b['width'], b['y'] + y * b['height']) for x, y in points]
            g.mouse.move(*at[0])
            g.mouse.down()
            for x in at[1:]:
                g.mouse.move(*x, steps=4)
            g.mouse.up()

        # Photo
        row(h, 'two_sides').click()
        h.wait_for_function("$('preview-overlay').classList.contains('is-photo')")
        h.wait_for_timeout(700)
        box = h.locator('.preview-card').bounding_box()
        ok('a photo fills the screen', box['x'] == 0 and box['width'] == h.viewport_size['width'])
        h.click('#btn-edit-photo')
        h.wait_for_function(ready)
        act(h, 'crop')
        h.click('[data-shape="1"]')
        act(h, 'undo')
        ok('undo gives the whole photo back', shown(h)['box']['w'] == 1)
        h.wait_for_timeout(200)
        drag(h, '#tl-crop .is-se', [(.5, .5), (-4, .5)])
        act(h, 'flip')
        act(h, 'light')
        h.click('[data-filter="1"]')
        before = entry(h, 'two_sides.png')
        act(h, 'save')
        h.wait_for_function(gone)
        h.wait_for_function("(uid) => state.files[0].uid !== uid", arg=before['uid'])
        new = h.evaluate("createImageBitmap(state.files[0].file).then((b) => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); return [b.width, b.height, ...x.getImageData(b.width - 5, 50, 1, 1).data]; })")
        ok(f'cropped, mirrored and without color {new}', 250 < new[0] < 480 and new[1] > 380 and new[2] == new[3] == new[4])
        ok('the original can come back', entry(h, 'two_sides.png')['before'])

        # PDF
        go(h, 'contract.pdf')
        h.wait_for_function('tool.on.state().view')
        h.wait_for_timeout(300)
        ok('the page is large from the start', h.locator('#tl-page').bounding_box()['height'] > 300)
        act(h, 'mark')
        drag(h, '#tl-page', [(.1, .1), (.6, .11)])
        line = shown(h)['pages'][0]['art'][0]['lines'][0]
        ok('a highlight is straight', len(line) == 2 and abs(line[0][1] - line[1][1]) < .01)
        act(h, 'save')
        act(h, 'sign')
        ok('no signature yet: nothing to put on the page', h.locator('.tl-main-btn').inner_text() == 'Draw your name above')
        drag(h, '#tl-pad', [(.2, .5), (.4, .3), (.5, .7), (.8, .4)])
        act(h, 'save')
        h.wait_for_function('tool.on.state().picked === 1 && tool.on.state().mode === ""')
        h.wait_for_timeout(400)
        was = shown(h)['pages'][0]['art'][1]['lines'][0][0]
        spot = h.evaluate("(() => { const r = document.querySelector('.tl-picked').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")
        h.mouse.move(*spot)
        h.mouse.down()
        h.mouse.move(spot[0] + 40, spot[1] - 30, steps=5)
        h.mouse.up()
        now = shown(h)['pages'][0]['art'][1]['lines'][0][0]
        ok('the signature can be moved', now[0] > was[0] + 5 and now[1] > was[1] + 5)
        act(h, 'pages')
        h.click('[data-page="2"]')
        act(h, 'left')
        act(h, 'turn')
        h.click('[data-page="2"]')
        act(h, 'del')
        ok('moved, turned and deleted', [(p['n'], p['turn']) for p in shown(h)['pages']] == [(0, 0), (2, 90)])
        act(h, 'save')
        act(h, 'save')
        h.wait_for_function(gone, timeout=20000)
        go(h, 'contract.pdf')
        h.wait_for_function('tool.on.state().view')
        ok('the saved PDF opens again with two pages', len(shown(h)['pages']) == 2)
        h.wait_for_function("$('tl-words').textContent.includes('First page')")
        dark = "(() => { const c = document.querySelector('#tl-page canvas'), x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let yellow = 0, ink = 0; for (let i = 0; i < x.length; i += 4) { if (x[i] > 230 && x[i + 2] < 190) yellow++; if (x[i] < 60 && x[i + 2] > 50 && x[i + 2] < 90) ink++; } return [yellow, ink]; })()"
        seen = h.evaluate(dark)
        ok(f'with the highlight and the signature on it {seen}', min(seen) > 100)
        h.keyboard.press('ArrowRight')
        h.wait_for_function("$('tl-words').textContent.includes('Third page')")
        ok('the second one lies on its side', h.evaluate('tool.on.state().view.width > tool.on.state().view.height'))
        act(h, 'close')
        ok('nothing changed: closes at once', h.evaluate(gone))

        # Code
        go(h, 'hello.js')
        act(h, 'find')
        h.fill('#tl-find', 'name')
        ok('finds words and lights them up', h.locator('#tl-found').inner_text() == '1 / 3' and h.locator('#tl-marks mark').count() == 3)
        h.locator('#tl-find').press('Enter')
        ok('goes to the next one', h.locator('#tl-found').inner_text() == '2 / 3')
        h.evaluate("changeToolSetting('exact', true)")
        ok('only with the same capitals', h.locator('#tl-marks mark').count() == 2)
        h.fill('#tl-into', 'who')
        act(h, 'change')
        ok('changes one', shown(h)['words'].startswith('const who = 1;\n// name'))
        act(h, 'swap')
        act(h, 'unfind')
        h.locator('#tl-text').press('Control+End')
        h.keyboard.type('done')
        h.keyboard.press('Control+z')
        ok('undo with the keyboard', shown(h)['words'] == 'const who = 1;\n// who\nconsole.log(Name);\n')
        act(h, 'close')
        h.wait_for_function("!$('ask-overlay').hidden")
        h.click('#btn-ask-no')
        ok('asks before changes are lost', not h.evaluate(gone))
        act(h, 'save')
        h.wait_for_function(gone)
        ok('changed, with the line ends it had', words(h, 'hello.js') == 'const who = 1;\r\n// who\r\nconsole.log(Name);\r\n')
        go(h, 'data.json')
        act(h, 'tidy')
        ok('tidies up JSON', shown(h)['words'] == '{\n  "a": [\n    1,\n    2\n  ]\n}\n')
        h.keyboard.press('Escape')
        h.wait_for_function("!$('ask-overlay').hidden")
        h.click('#btn-ask-yes')
        h.wait_for_function(gone)

        # Notes
        go(h, 'trip.md')
        h.click('[data-todo="2"]')
        act(h, 'write')
        h.locator('#tl-text').press('Control+Home')
        h.keyboard.press('End')
        act(h, 'bold')
        act(h, 'save')
        h.wait_for_function(gone)
        ok('notes: a tick and a bold word', words(h, 'trip.md').startswith('# **Trip**\n\n- [x] Pack **bags**'))

        # Subtitles
        go(h, 'film.srt')
        ok('no codes to read', h.locator('.tl-sub textarea').nth(1).input_value() == 'Bye')
        for _ in range(4):
            act(h, 'later')
        act(h, 'sooner')
        h.locator('.tl-sub textarea').nth(1).fill('See you')
        act(h, 'save')
        h.wait_for_function(gone)
        ok('subtitles: later, with other words', words(h, 'film.srt') == '1\n00:00:02,500 --> 00:00:04,500\nHello\n\n2\n00:00:06,000 --> 00:00:07,500\n<i>See you</i>\n')

        # Settings and the tour
        for name in ('two_sides', 'contract', 'hello', 'trip', 'film', 'sign.svg', 'sun'):
            h.evaluate("(n) => { const f = state.files.find((x) => x.name.startsWith(n)); openTool(f, n === 'two_sides' ? 'photo' : undefined); }", name)
            h.wait_for_function(f"{ready} && tool.name.startsWith('{name}')")
            h.wait_for_timeout(500)
            act(h, 'help')
            seen, out = 0, []
            while h.locator('#tl-guide').count() and seen < 12:
                h.wait_for_timeout(450)
                seen += 1
                out += h.evaluate("(() => { const r = document.querySelector('.tl-say').getBoundingClientRect(), i = document.querySelector('.tl-guide > i').getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, i.width > 20 && i.height > 20 && i.top >= -1 && i.bottom <= innerHeight + 1]; })()")
                act(h, 'guide-next')
            ok(f'tour of {name}: {seen} steps, all on the screen', seen >= 5 and all(out))
            act(h, 'gear')
            many = h.locator('#tl-panel [data-set]').count()
            h.locator('#tl-panel [data-set]').nth(1).click()
            act(h, 'shut')
            ok('  its settings', many >= 3 and h.locator('#tl-panel').count() == 0 and h.evaluate("tool.on.history.now === tool.on.history.saved"))
        h.evaluate("closeTool(); state.settings.tools = {}")

        # Drawing and colors
        go(h, 'sign.svg')
        ok('finds the colors of a drawing', h.evaluate('tool.on.state().map && [...document.querySelectorAll("[data-color]")].map((x) => x.value)') == ['#2b3a8f', '#ff0000'])
        h.evaluate("(() => { const e = document.querySelector('[data-color=\"#ff0000\"]'); e.value = '#00ff00'; for (const x of ['input', 'change']) e.dispatchEvent(new Event(x, { bubbles: true })); })()")
        act(h, 'white')
        act(h, 'save')
        h.wait_for_function(gone)
        text = words(h, 'sign.svg')
        ok('another color and a white background, and no scripts', '#00ff00' in text and '#ffffff' in text and 'script' not in text and 'onload' not in text)
        go(h, 'sun.gpl')
        act(h, 'mix')
        act(h, 'save')
        h.wait_for_function(gone)
        ok('a mixed color', re.search(r'^128\s+0\s+128\t', words(h, 'sun.gpl'), re.M) is not None)
        ok('nothing in a file can run', not h.evaluate('window.bad'))

        # The other device
        p = lab.page('Phone')
        lab.join(h, p)
        p.wait_for_function('state.rx.files.length === 8')
        ok('not picked up yet: cannot be opened', p.evaluate("![...document.querySelectorAll('.file-main.can-preview')].some((x) => /hello/.test(x.textContent))"))
        p.click('#btn-pick-all')
        p.wait_for_function("state.rx.files.every((f) => fullBlob(f))", timeout=30000)
        p.wait_for_timeout(500)
        go(p, 'hello.js')
        ok('gets the changed file', shown(p)['words'].startswith('const who'))
        h_words = words(h, 'hello.js')
        p.locator('#tl-text').press('Control+Home')
        p.keyboard.type('// mine\n')
        with p.expect_download() as d:
            act(p, 'save')
        ok('a received file is saved as a copy', d.value.suggested_filename == 'hello edited.js' and open(d.value.path(), 'rb').read().startswith(b'// mine\r\nconst who') and words(h, 'hello.js') == h_words)
        act(p, 'close')
        ok('saved: closes without a question', p.evaluate(gone))

        # A phone with its keyboard open
        m = lab.page('Mobile', ctx=lab.browser.new_context(viewport={'width': 360, 'height': 780}, has_touch=True, is_mobile=True))
        m.evaluate('Main.onClickDrop()')
        m.set_input_files('#file-input', files)
        m.wait_for_function('state.files.length === 8')

        def keyboard(up):
            m.set_viewport_size({'width': 360, 'height': 440 if up else 780})
            m.wait_for_function(f"$('tool').classList.contains('is-typing') === {'true' if up else 'false'}")

        go(m, 'trip.md')
        m.locator('#tl-notes li [data-line]').first.click()
        ok('a tap on a line of a note: write there', shown(m)['mode'] == 'write' and m.evaluate("wordBox.words.slice(0, wordBox.field().selectionStart).endsWith('Pack **bags**')"))
        keyboard(True)
        ok('  most of the screen is for the words', m.locator('#tl-code').bounding_box()['height'] > 280 and m.locator('.tl-keys').is_visible() and not m.locator('.tl-main-btn').is_visible())
        m.keyboard.press('Enter')
        m.keyboard.type('Tent')
        m.keyboard.press('Enter')
        m.keyboard.press('Enter')
        ok('  the list goes on, and ends at an empty line', '- [ ] Pack **bags**\n- [ ] Tent\n\n- [x] Book' in shown(m)['words'])
        act(m, 'head')
        ok('  a button does not close the keyboard', m.evaluate("document.activeElement.id") == 'tl-text')
        for _ in range(30):
            m.keyboard.type('word ')
            m.keyboard.press('Enter')
        m.wait_for_timeout(200)
        spot = m.evaluate("(() => { const b = $('tl-code').getBoundingClientRect(), k = $('tl-code'); return [k.scrollTop > 100, k.scrollHeight - k.scrollTop - b.height]; })()")
        ok(f'  the cursor stays in sight {spot}', spot[0])
        act(m, 'done')
        keyboard(False)
        ok('  Done brings Save back', m.locator('.tl-main-btn').is_visible())
        m.evaluate('tool.on.history.saved = tool.on.history.now; closeTool()')
        go(m, 'hello.js')
        m.locator('#tl-text').click()
        keyboard(True)
        m.locator('#tl-text').press('Control+Home')
        m.keyboard.press('End')
        m.locator('#tool [data-key="{}"]').click()
        m.keyboard.press('Enter')
        ok('code: a pair of brackets, and the next line starts further in', shown(m)['words'].startswith('const name = 1;{\n  }'))
        size = m.evaluate("[$('tl-text').offsetWidth === $('tl-colored').offsetWidth, $('tl-text').offsetHeight === $('tl-colored').offsetHeight]")
        ok('  the letters lie exactly on each other', all(size))
        m.context.close()

        # Every tool on every screen
        bad = []
        for lang in ('en', 'de', 'ar'):
            h.evaluate(f"state.settings.lang = '{lang}'; applySettings()")
            for w, tall in SIZES:
                h.set_viewport_size({'width': w, 'height': tall})
                for name in ('two_sides', 'contract', 'hello', 'trip', 'film', 'sign.svg', 'sun'):
                    h.evaluate("(n) => { const f = state.files.find((x) => x.name.startsWith(n)); openTool(f, n === 'two_sides' ? 'photo' : undefined); }", name)
                    h.wait_for_function(f"{ready} && tool.name.startsWith('{name}')")
                    h.wait_for_timeout(120)
                    out = h.evaluate("""[...document.querySelectorAll('#tool :is(.tl-top, .tl-view, .tl-bar, .tl-foot, .tl-range)')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1 || r.height < 24); }).map((x) => x.className)
                      .concat([...document.querySelectorAll('#tool .has-words span')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent)).concat($('tool').querySelector('.tl-view').getBoundingClientRect().height < 90 ? ['small view'] : [])""")
                    if out:
                        bad.append((lang, w, name, out))
        ok(f'every tool fits every screen {bad[:6]}', not bad)
        h.evaluate('closeTool()')
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
