"""E-books and comics."""
import io
import zipfile

from PIL import Image

from common import *

WORDS = 'The moon lay on the water like a coin that someone had dropped and forgotten. '
CONTAINER = '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'


def page(title, body, lang='en', more=''):
    return f'<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="{lang}"><head><title>{title}</title><link rel="stylesheet" href="look.css"/></head><body{more}>{body}</body></html>'


def picture(color, size=(300, 420)):
    b = io.BytesIO()
    Image.new('RGB', size, color).save(b, 'JPEG')
    return b.getvalue()


def book(name, lang='en', old=False, lock=None, bad='', cover=True):
    """A book with three chapters; the old kind has an NCX list of chapters."""
    os.makedirs(WORK, exist_ok=True)
    path = os.path.join(WORK, name)
    word = WORDS if lang == 'en' else 'ذهبت نيا إلى البركة في المساء ورأت القمر على الماء. '
    z = zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED)
    z.writestr('mimetype', 'application/epub+zip', zipfile.ZIP_STORED)
    z.writestr('META-INF/container.xml', CONTAINER)
    if lock:
        z.writestr('META-INF/encryption.xml', f'<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><EncryptedData xmlns="http://www.w3.org/2001/04/xmlenc#"><CipherData><CipherReference URI="{lock}"/></CipherData></EncryptedData></encryption>')
    more = '' if old else '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
    if cover:
        more += f'<item id="cov" href="cover.jpg" media-type="image/jpeg"{"" if old else " properties=" + chr(34) + "cover-image" + chr(34)}/>'
    z.writestr('OEBPS/book.opf', f'<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="{"2.0" if old else "3.0"}" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">{name}</dc:identifier><dc:title>The Moon &amp; Pond</dc:title><dc:creator>Nia Marlow</dc:creator><dc:language>{lang}</dc:language>{"<meta name=" + chr(34) + "cover" + chr(34) + " content=" + chr(34) + "cov" + chr(34) + "/>" if old and cover else ""}</metadata><manifest><item id="a" href="text/one.xhtml" media-type="application/xhtml+xml"/><item id="b" href="text/two%20b.xhtml" media-type="application/xhtml+xml"/><item id="c" href="text/three.xhtml" media-type="application/xhtml+xml"/><item id="css" href="text/look.css" media-type="text/css"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>{more}</manifest><spine toc="ncx"{" page-progression-direction=" + chr(34) + "rtl" + chr(34) if lang != "en" else ""}><itemref idref="a"/><itemref idref="b"/><itemref idref="c"/></spine></package>')
    if old:
        z.writestr('OEBPS/toc.ncx', '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap><navPoint id="1"><navLabel><text>First</text></navLabel><content src="text/one.xhtml"/><navPoint id="2"><navLabel><text>Inside</text></navLabel><content src="text/one.xhtml#low"/></navPoint></navPoint><navPoint id="3"><navLabel><text>Second</text></navLabel><content src="text/two%20b.xhtml"/></navPoint></navMap></ncx>')
    else:
        z.writestr('OEBPS/nav.xhtml', page('Nav', '<nav epub:type="toc"><ol><li><a href="text/one.xhtml">First</a><ol><li><a href="text/one.xhtml#low">Inside</a></li></ol></li><li><a href="text/two%20b.xhtml">Second</a></li><li><a href="text/three.xhtml">Third</a></li></ol></nav>'))
    z.writestr('OEBPS/text/look.css', '@import "https://evil.test/x.css"; .mid { text-align: center; position: fixed; inset: 0; background: url(https://evil.test/a.png) } .gone { display: none } body { margin: 90px } .red { color: #ff0000 }')
    z.writestr('OEBPS/text/one.xhtml', page('One', f'<h1 class="mid">First</h1><img src="../cover.jpg" alt="Pond"/>{bad}' + f'<p>{word * 6}</p>' * 9 + f'<h2 id="low">Inside</h2><p>{word * 5}</p><p>See <a href="two%20b.xhtml#deep">the door</a> or <a href="https://example.com/x">a site</a>.</p>', lang))
    z.writestr('OEBPS/text/two b.xhtml', page('Two', '<h1>Second</h1>' + f'<p>{word * 6}</p>' * 9 + f'<p id="deep">A zanzibar is here.</p><p>{word * 4}</p>', lang))
    z.writestr('OEBPS/text/three.xhtml', page('Three', '<h1>Third</h1><p>A Zanzi<i>bar</i> again. The end.</p>', lang))
    if cover:
        z.writestr('OEBPS/cover.jpg', picture((20, 40, 90)))
    z.close()
    return path


def comic(name, many=12):
    path = os.path.join(WORK, name)
    with zipfile.ZipFile(path, 'w') as z:
        for i in range(many, 0, -1):
            z.writestr(f'Book/page {i}.jpg', picture((i * 20, 100, 50)))
        z.writestr('__MACOSX/page 1.jpg', b'x')
        z.writestr('Book/Info.xml', '<x/>')
    return path


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone', has_touch=True)
        asks = []
        h.on('request', lambda r: asks.append(r.url))
        state_ = lambda k='book': h.evaluate(f'fileTools.{k}.state()')
        quiet = lambda ms=450: h.wait_for_timeout(ms)
        act = lambda a: h.locator(f'#tool [data-act="{a}"]:visible').first.click()

        def put(path):
            h.evaluate("if (tool.on) { tool.run++; closeCard('tool-overlay'); leaveTool(); } Main.onClickDrop(); state.files = []; onHostFilesChanged()")
            h.set_input_files('#file-input', path)
            h.wait_for_function('state.files.length === 1')
            h.evaluate('openTool(state.files[0])')

        def open_(path, k='book'):
            put(path)
            h.wait_for_function(f"tool.on === fileTools.{k} && $('{'bk-page' if k == 'book' else 'cm-pic'}')", timeout=9000)
            quiet(700)

        def tap(part):
            b = h.locator('.bk-view, .cm-view').first.bounding_box()
            h.touchscreen.tap(b['x'] + b['width'] * part, b['y'] + b['height'] * 0.6)
            quiet()

        bad = '<script>window.hacked = 1</script><img src="x" onerror="window.hacked = 2"/><iframe src="https://evil.test/"></iframe><p onclick="window.hacked = 3" style="position:fixed">Hi</p><img src="https://evil.test/spy.png"/><a href="javascript:window.hacked=4">bad</a><svg xmlns="http://www.w3.org/2000/svg"><script>window.hacked = 5</script></svg><form action="https://evil.test"><input name="a"/></form><p class="gone">Hidden</p>'
        one = book('Moon.epub', bad=bad)
        open_(one)
        s = state_()
        ok(f'a book opens: {s["title"]}, {s["author"]}, {s["parts"]} parts', (s['title'], s['author'], s['parts']) == ('The Moon & Pond', 'Nia Marlow', 3))
        ok('  with its chapters, also those inside', s['toc'] == [['First', 0], ['Inside', 1], ['Second', 0], ['Third', 0]])
        ok('  and its pictures', h.evaluate("[...document.querySelectorAll('#bk-page img')].filter((x) => x.naturalWidth === 300).length") == 1)
        ok('  nothing bad in it runs or stays', h.evaluate("window.hacked === undefined && !document.querySelector('#bk-page :is(script, iframe, form, input, [onclick], [onerror], [style])') && ![...document.querySelectorAll('#bk-page a')].some((x) => /^javascript/i.test(x.href))"))
        ok('  nothing came from the internet', not [x for x in asks if 'evil' in x])
        ok('  the looks of the book count, but cannot cover the app', h.evaluate("(() => { const x = getComputedStyle(document.querySelector('#bk-page h1')); return x.textAlign === 'center' && x.position === 'static' && x.backgroundImage === 'none'; })()") and not h.evaluate("document.querySelector('#bk-page .gone').offsetHeight"))
        many = s['many']
        ok(f'  in {many} pages, none cut at the side', many >= 4 and h.evaluate("(() => { const v = $('bk-view').getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents($('bk-page').querySelector('p')); return [...r.getClientRects()].every((x) => x.left >= v.left && (x.right <= v.right || x.left >= v.right)); })()"))
        tap(0.85)
        ok('a tap on the right turns the page', state_()['page'] == 1)
        tap(0.1)
        ok('  on the left it goes back', state_()['page'] == 0)
        h.keyboard.press('ArrowRight')
        h.keyboard.press(' ')
        quiet()
        ok('  arrows and space work too', state_()['page'] == 2)
        b = h.locator('#bk-view').bounding_box()
        cdp = h.context.new_cdp_session(h)
        spot = lambda x: [{'x': b['x'] + x, 'y': b['y'] + 200}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': spot(300)})
        for x in range(280, 80, -40):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': spot(x)})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        quiet()
        ok('  and a swipe', state_()['page'] == 3)
        for _ in range(many - 3):
            tap(0.85)
        ok(f'after the last page comes the next chapter: {state_()}'[:150], state_()['at'][0] == 1 and state_()['page'] == 0 and state_()['head'] == 'Second')
        tap(0.1)
        ok('  and back to the last page', state_()['at'][0] == 0 and state_()['page'] == many - 1)
        h.locator('#bk-page a', has_text='the door').click()
        quiet()
        s = state_()
        ok('a link inside the book goes to its place', s['at'][0] == 1 and s['page'] > 0 and h.evaluate("(() => { const a = document.querySelector('[data-id=\"deep\"]').getBoundingClientRect(), v = $('bk-view').getBoundingClientRect(); return a.left >= v.left && a.left < v.right; })()"))
        act('mark')
        quiet()
        ok('a bookmark', state_()['marks'] == 1 and h.locator('#tool [data-act="mark"]').get_attribute('aria-pressed') == 'true')
        kept = state_()

        act('find')
        h.fill('#bk-ask', 'zanzibar')
        quiet(700)
        ok('search finds a word, also when it is half slanted', state_()['found'] == 2)
        h.locator('[data-found="1"]').click()
        quiet(700)
        ok('  goes there and marks it', state_()['at'][0] == 2 and state_()['panel'] == '' and h.evaluate("[...CSS.highlights.get('bk-found')].map(String)[0]") == 'Zanzibar')
        act('find')
        h.fill('#bk-ask', 'qqqq')
        quiet(700)
        ok('  says when there is nothing', h.inner_text('#bk-found') == 'Nothing found')
        h.keyboard.press('Escape')
        quiet()
        ok('  Escape closes the search, not the book', state_()['panel'] == '' and h.evaluate('!!tool.on'))

        act('list')
        quiet()
        ok('the list shows bookmarks and chapters', h.locator('[data-mark]').count() == 1 and h.locator('[data-toc]').count() == 4)
        h.locator('[data-toc="1"]').click()
        quiet(700)
        ok('  a chapter inside a page opens at its place', state_()['at'][0] == 0 and state_()['page'] >= many - 2)
        act('list')
        h.locator('[data-mark="0"]').click()
        quiet(700)
        ok('  and the bookmark at its page', (state_()['at'][0], state_()['page']) == (1, kept['page']))

        was = state_()
        act('more')
        act('more')
        quiet()
        ok('larger words make more pages', state_()['many'] > was['many'] and abs(state_()['at'][1] - was['at'][1]) < 0.25)
        h.locator('[data-paper="night"]').click()
        quiet()
        ok('dark paper', h.evaluate("getComputedStyle($('bk-view')).backgroundColor") == 'rgb(22, 21, 15)')
        act('less')
        act('less')
        h.evaluate("(() => { const r = $('bk-range'); r.value = 1000; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
        quiet(900)
        ok('the slider goes to the end', state_()['at'][0] == 2)
        act('list')
        h.locator('[data-mark="0"]').click()
        quiet(900)
        h.evaluate('closeTool()')
        quiet()
        ok('a book closes without a question', not h.evaluate('!!tool.on'))
        open_(one)
        s = state_()
        ok('next time it opens where you were', (s['at'][0], s['page'], s['marks']) == (1, kept['page'], 1))

        act('info')
        quiet()
        h.fill('#bk-title', 'Night <Pond>')
        h.fill('#bk-author', 'N. M.')
        cover = os.path.join(WORK, 'new cover.png')
        Image.new('RGB', (500, 700), (250, 60, 60)).save(cover)
        h.set_input_files('#bk-file', cover)
        quiet(900)
        h.evaluate("$('bk-page').dataset.test = 1")
        h.locator('.bk-panel .tl-main-btn').click()
        h.wait_for_function('!tool.on', timeout=9000)
        data = bytes(h.evaluate('state.files[0].file.arrayBuffer().then((x) => [...new Uint8Array(x)])'))
        z = zipfile.ZipFile(io.BytesIO(data))
        opf = z.read('OEBPS/book.opf').decode()
        ok('title and author are saved', '<dc:title>Night &lt;Pond&gt;</dc:title>' in opf and '<dc:creator>N. M.</dc:creator>' in opf)
        first = z.infolist()[0]
        ok('  the file is still a good book', z.testzip() is None and first.filename == 'mimetype' and first.compress_type == 0 and not first.extra and len(z.namelist()) == len(zipfile.ZipFile(one).namelist()))
        img = Image.open(io.BytesIO(z.read('OEBPS/cover.jpg')))
        ok('  with the new cover', img.format == 'JPEG' and img.size == (500, 700) and img.convert('RGB').getpixel((9, 9))[0] > 230)
        ok('  and the pages as they were', z.read('OEBPS/text/one.xhtml') == zipfile.ZipFile(one).read('OEBPS/text/one.xhtml'))
        h.evaluate('openTool(state.files[0])')
        h.wait_for_selector('#bk-page')
        quiet(700)
        ok('  it opens again', state_()['title'] == 'Night <Pond>')

        bare = book('Bare.epub', old=True, cover=False)
        open_(bare)
        ok('an older kind of book, with its chapters', state_()['toc'] == [['First', 0], ['Inside', 1], ['Second', 0]])
        act('info')
        h.set_input_files('#bk-file', cover)
        quiet(900)
        h.locator('.bk-panel .tl-main-btn').click()
        h.wait_for_function('!tool.on', timeout=9000)
        z = zipfile.ZipFile(io.BytesIO(bytes(h.evaluate('state.files[0].file.arrayBuffer().then((x) => [...new Uint8Array(x)])'))))
        new = [x for x in z.namelist() if 'dropnet' in x]
        ok(f'  gets a first cover: {new}', len(new) == 1 and 'content="dropnet-cover"' in z.read('OEBPS/book.opf').decode())

        open_(book('Qamar.epub', lang='ar'))
        ok('an Arabic book goes the other way', h.evaluate("$('bk-page').dir") == 'rtl')
        tap(0.1)
        ok('  the left side is the next page', state_()['page'] == 1 and h.evaluate("(() => { const v = $('bk-view').getBoundingClientRect(); return [...document.querySelectorAll('#bk-page p')].some((p) => [...p.getClientRects()].some((r) => r.left >= v.left && r.right <= v.right)); })()"))

        for name, words in ((book('Locked.epub', lock='OEBPS/text/one.xhtml'), 'locked'), (os.path.join(WORK, 'Broken.epub'), 'cannot be opened')):
            if 'Broken' in name:
                open(name, 'wb').write(b'PK\x03\x04 nothing')
            put(name)
            quiet(900)
            ok(f'{os.path.basename(name)} says why: ' + h.inner_text('#toast').strip(), words in h.inner_text('#toast') and not h.evaluate('!!tool.on'))
        open_(book('Fonts.epub', lock='OEBPS/f.otf'))
        ok('a book with only mixed up fonts still opens', state_()['parts'] == 3)

        open_(comic('Blob.cbz'), 'comic')
        ok('a comic opens, with its pages in order', state_('comic')['many'] == 12 and abs(h.evaluate("(() => { const c = document.createElement('canvas').getContext('2d'); c.drawImage($('cm-pic'), 0, 0); return c.getImageData(5, 5, 1, 1).data[0]; })()") - 20) < 6)
        for _ in range(9):
            tap(0.85)
        ok('  page 10 comes after 9', state_('comic')['at'] == 9 and abs(h.evaluate("(() => { const c = document.createElement('canvas').getContext('2d'); c.drawImage($('cm-pic'), 0, 0); return c.getImageData(5, 5, 1, 1).data[0]; })()") - 200) < 6)
        h.evaluate("changeToolSetting('back', true)")
        tap(0.1)
        ok('  from right to left', state_('comic')['at'] == 10)
        act('zoom')
        ok('  as wide as the screen', h.evaluate("$('cm-pic').clientWidth === $('cm-view').clientWidth"))
        h.evaluate('closeTool()')
        quiet()
        h.evaluate('openTool(state.files[0])')
        quiet(900)
        ok('  keeps the page', state_('comic')['at'] == 10)
        h.evaluate("closeTool(); delete state.settings.tools")
        empty = os.path.join(WORK, 'Empty.cbz')
        with zipfile.ZipFile(empty, 'w') as z:
            z.writestr('a.txt', 'x')
        put(empty)
        quiet(900)
        ok('  one without pictures says so', 'no pictures' in h.inner_text('#toast'))

        for w, t in ((360, 640), (740, 360), (1280, 800)):
            h.set_viewport_size({'width': w, 'height': t})
            open_(one)
            s = state_()
            act('info')
            quiet()
            ok(f'{w}x{t}: everything fits', h.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#tool button')].filter((x) => x.offsetParent && !x.closest('.bk-panel')).every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })") and s['many'] > 0)
    finish(lab)


main()
