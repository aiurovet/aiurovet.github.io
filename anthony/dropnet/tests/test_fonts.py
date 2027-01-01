"""Font files. Needs the Python packages fonttools and brotli. REAL_FONTS=folder tries every font in that folder."""
import glob
import io

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTCollection, TTFont
from PIL import Image

from common import *


def box(x0, y0, x1, y1):
    p = TTGlyphPen(None)
    p.moveTo((x0, y0))
    p.lineTo((x0, y1))
    p.lineTo((x1, y1))
    p.lineTo((x1, y0))
    p.closePath()
    return p.glyph()


def make(name, kind=None, changes=False, title='Box Test'):
    """A font where every letter is a box: wide for capitals, low for small ones."""
    os.makedirs(WORK, exist_ok=True)
    text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?é'
    names = ['.notdef', 'space'] + [f'g{ord(c)}' for c in text]
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap({32: 'space', **{ord(c): f'g{ord(c)}' for c in text}, 0x1F600: 'g65'})
    wide = lambda c: 700 if c.isupper() else 450
    fb.setupGlyf({'.notdef': box(50, 0, 250, 700), 'space': TTGlyphPen(None).glyph(), **{f'g{ord(c)}': box(50, 0, wide(c) - 50, 700 if c.isupper() else 450) for c in text}})
    fb.setupHorizontalMetrics({'.notdef': (300, 50), 'space': (300, 0), **{f'g{ord(c)}': (wide(c), 50) for c in text}})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({'familyName': title, 'styleName': 'Regular', 'fullName': title + ' Regular', 'version': 'Version 1.5', 'designer': 'Nia Marlow', 'licenseDescription': 'Free for all'})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200)
    fb.setupPost()
    if changes:
        from fontTools.ttLib.tables.TupleVariation import TupleVariation
        fb.setupFvar([('wght', 100, 400, 900, 'Weight'), ('wdth', 50, 100, 200, 'Width')], [])
        more = {g: [TupleVariation({'wdth': (0, 1, 1)}, [(0, 0), (0, 0), (600, 0), (600, 0), (0, 0), (600, 0), (0, 0), (0, 0)])] for g in names[2:]}
        fb.setupGvar(more)
    path = os.path.join(WORK, name)
    fb.font.flavor = kind
    fb.font.save(path)
    return path


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone')
        state_ = lambda: h.evaluate('fileTools.font.state()')
        quiet = lambda ms=300: h.wait_for_timeout(ms)
        act = lambda a: (h.locator(f'#tool [data-act="{a}"]:visible').first.click(), quiet())

        def put(path):
            h.evaluate("if (tool.on) { tool.run++; closeCard('tool-overlay'); leaveTool(); } Main.onClickDrop(); state.files = []; onHostFilesChanged(); $('toast').textContent = ''")
            h.set_input_files('#file-input', path)
            h.wait_for_function('state.files.length === 1')

        def open_(path):
            put(path)
            h.evaluate('openTool(state.files[0])')
            h.wait_for_selector('#fn-view', timeout=9000)
            quiet()

        def slide(id_, v):
            h.evaluate("([id, v]) => { const r = $(id); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }", [id_, v])
            quiet(150)

        # How wide the browser draws a word with the font of the tool
        wide = lambda text: h.evaluate("(x) => { const s = document.createElement('span'); s.textContent = x; s.style.cssText = `position:fixed;white-space:pre;font:100px ${getComputedStyle($('fn-words')).fontFamily};font-variation-settings:${getComputedStyle($('fn-words')).fontVariationSettings}`; document.body.append(s); const w = s.getBoundingClientRect().width; s.remove(); return Math.round(w); }", text)

        plain = make('Box.ttf')
        for name, kind in (('Box.ttf', None), ('Box.woff', 'woff'), ('Box.woff2', 'woff2')):
            path = make(name, kind)
            put(path)
            h.wait_for_function('!!state.files[0].thumb', timeout=9000)
            h.evaluate('openTool(state.files[0])')
            h.wait_for_selector('#fn-words', timeout=9000)
            quiet()
            s = state_()
            ok(f'{name}: {s["name"]}, {s["many"]} letters, AB is {wide("AB")} wide', s['name'] == 'Box Test Regular' and s['many'] == 68 and wide('AB') == 140 and s['web'] == (kind is not None))
            ok('  with a small picture, and words it can write', s['words'].startswith('The quick'))
            if kind:
                h.locator('.tl-main-btn').click()
                h.wait_for_function('!tool.on', timeout=9000)
                data = bytes(h.evaluate('state.files[0].file.arrayBuffer().then((x) => [...new Uint8Array(x)])'))
                a, b = TTFont(io.BytesIO(data)), TTFont(plain)
                ok(f'  saved as {h.evaluate("state.files[0].name")}', a.flavor is None and h.evaluate('state.files[0].name') == 'Box.ttf' and a.getBestCmap() == b.getBestCmap() and all(a['glyf'][g] == b['glyf'][g] for g in b.getGlyphOrder()))
            else:
                ok('  a plain font has nothing to save', h.locator('.tl-main-btn').count() == 0)

        open_(plain)
        h.fill('#fn-words', 'Hey YOU')
        slide('fn-size', 90)
        ok('own words, and larger', state_()['words'] == 'Hey YOU' and h.evaluate("getComputedStyle($('fn-words')).fontSize") == '90px')
        h.dl.clear()
        act('shoot')
        quiet(700)
        im = Image.open(h.dl[0].path()).convert('L') if h.dl else None
        ok(f'a picture of the words: {h.dl and h.dl[0].suggested_filename} {im and im.size}', im is not None and im.size[0] > 800 and im.getextrema()[0] < 60 and im.getpixel((3, 3)) > 250)
        act('letters')
        ok('all letters', h.locator('[data-letter]').count() == 68 and h.inner_text('#fn-code') == 'U+0021')
        h.locator('[data-group="numbers"]').click()
        ok('  only the numbers', h.locator('[data-letter]').count() == 10)
        h.locator('[data-group="signs"]').click()
        h.locator('[data-letter="128512"]').click()
        ok('  tap one to see it large', h.inner_text('#fn-big') == '😀' and h.inner_text('#fn-code') == 'U+1F600')
        act('use')
        ok('  and add it to the words', h.input_value('#fn-words') == 'Hey YOU😀')
        act('info')
        words = h.inner_text('.fn-info')
        ok('what the font says about itself', all(x in words for x in ('Box Test', 'Nia Marlow', '1.5', 'Free for all', '68')))
        h.keyboard.press('Escape')
        quiet()
        ok('  Escape goes back to the words', h.locator('#fn-words').count() == 1)

        open_(make('Change.ttf', changes=True))
        was = wide('AB')
        slide('fn-axis-1', 1000)
        ok(f'a font that can be changed: {was} → {wide("AB")} wide', state_()['axes'] == ['wght', 'wdth'] and was == 140 and wide('AB') > 200)
        h.fill('#fn-words', 'AB')
        h.dl.clear()
        act('shoot')
        quiet(900)
        im = Image.open(h.dl[0].path()).convert('L')
        ink = im.point(lambda v: 255 if v < 128 else 0).getbbox()
        ok(f'  also in the picture: {ink}', ink is not None and abs((ink[2] - ink[0]) / 3 / state_()['size'] - 2.5) < 0.12)

        c = TTCollection()
        c.fonts = [TTFont(plain), TTFont(make('Second.ttf', title='Other Test'))]
        both = os.path.join(WORK, 'Both.ttc')
        c.save(both)
        open_(both)
        ok('a collection: ' + ' and '.join(h.locator('[data-font]').all_inner_texts()), state_()['fonts'] == 2 and wide('AB') == 140)
        h.locator('[data-font]').nth(1).click()
        quiet()
        ok('  the other one', state_()['name'] == 'Other Test Regular' and wide('AB') == 140)

        for name, data in (('bad.ttf', open(plain, 'rb').read()[:300]), ('bad.woff2', b'wOF2' + b'\0' * 200), ('words.otf', b'hello there, no font')):
            path = os.path.join(WORK, name)
            open(path, 'wb').write(data)
            put(path)
            h.evaluate('openTool(state.files[0])')
            h.wait_for_function('!toolOpen()', timeout=9000)
            ok(f'{name} says it cannot be opened', 'cannot be opened' in h.inner_text('#toast'))

        bad = 0
        real = [x for x in sorted(glob.glob(os.path.join(os.environ.get('REAL_FONTS', '/none'), '**', '*.*'), recursive=True)) if x.lower().endswith(('.ttf', '.otf', '.ttc', '.woff', '.woff2'))]
        for path in real:
            f = TTFont(path, fontNumber=0, lazy=True)
            want = {x for x, g in (f.getBestCmap() or {}).items() if x > 32 and not 0x7f <= x < 0xa1 and f.getGlyphID(g)}
            put(path)
            h.evaluate('openTool(state.files[0])')
            try:
                h.wait_for_function("tool.on || $('toast').textContent.includes('cannot')", timeout=20000)
                s = state_() if h.evaluate('!!tool.on') else None
            except Exception as err:
                s = None
            if not s or (want and abs(s['many'] - len(want)) > 2):
                bad += 1
                print('   real:', path[-70:], s and s['many'], len(want), flush=True)
        if real:
            ok(f'{len(real)} real fonts, {bad} odd', bad < len(real) * 0.02)

        for w, t in ((360, 640), (740, 360), (1280, 800)):
            h.set_viewport_size({'width': w, 'height': t})
            open_(os.path.join(WORK, 'Change.ttf'))
            act('letters')
            ok(f'{w}x{t}: everything fits', h.evaluate("document.documentElement.scrollWidth <= innerWidth && $('fn-view').clientHeight > 150 && $('fn-all').clientHeight > 30 && [...document.querySelectorAll('#tool .tl-top button, #tool .tl-bar button')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })"))
    finish(lab)


main()
