"""PowerPoint files, and new notes."""
import io
import subprocess
import zipfile

from PIL import Image

from common import *

from pptx import Presentation
from pptx.util import Inches as In, Pt, Emu
from pptx.dml.color import RGBColor as C
from pptx.enum.dml import MSO_THEME_COLOR as TC
from pptx.enum.shapes import MSO_SHAPE as S, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE as X, XL_LEGEND_POSITION

def make(path,pic,small=None):
    p=Presentation(); p.slide_width=In(13.333); p.slide_height=In(7.5)
    W,H=p.slide_width,p.slide_height
    def words(s,x,y,w,h,t,size,c,bold=False,al=None,font=None):
        b=s.shapes.add_textbox(In(x),In(y),In(w),In(h)); f=b.text_frame; f.word_wrap=True
        for i,l in enumerate(t.split('\n')):
            q=f.paragraphs[0] if i==0 else f.add_paragraph(); r=q.add_run(); r.text=l; r.font.size=Pt(size); r.font.bold=bold; r.font.color.rgb=C.from_string(c)
            if al: q.alignment=al
            if font: r.font.name=font
        return b
    def shape(s,k,x,y,w,h,c):
        b=s.shapes.add_shape(k,In(x),In(y),In(w),In(h)); b.fill.solid(); b.fill.fore_color.rgb=C.from_string(c); b.line.fill.background(); b.shadow.inherit=False; return b
    # 1
    s=p.slides.add_slide(p.slide_layouts[6]); s.background.fill.solid(); s.background.fill.fore_color.rgb=C.from_string('FFE3C2')
    shape(s,S.OVAL,8.4,-1.2,7,7,'FF9A5C'); shape(s,S.OVAL,9.6,0,4.6,4.6,'FFD36E')
    s.shapes.add_picture(pic,In(7.4),In(2.4),In(5.2),In(3.9))
    words(s,.8,2.2,6.4,1.8,'Summer trip',66,'5A2A12',True); words(s,.85,3.9,6,1,'Our plan for January',28,'8A4A25')
    # 2 placeholders
    s=p.slides.add_slide(p.slide_layouts[1]); s.shapes.title.text='What to pack'
    for sh in s.placeholders: 
        pass
    t=s.placeholders[1].text_frame; t.text='Hat and sunscreen'
    for l,x in ((0,'Water bottles'),(1,'One for everyone'),(0,'Snacks for the car'),(0,'A good book')): q=t.add_paragraph(); q.text=x; q.level=l
    s.notes_slide.notes_text_frame.text='Say hello first'
    # 3 table + shapes
    s=p.slides.add_slide(p.slide_layouts[5]); s.shapes.title.text='Who does what'
    tb=s.shapes.add_table(4,3,In(.9),In(2),In(7),In(2.6)).table
    for i,r in enumerate([('Who','What','When'),('Ana','Tent','Friday'),('Ben','Food','Saturday'),('Cleo','Music','Sunday')]):
        for j,x in enumerate(r): tb.cell(i,j).text=x
    for i,(k,c) in enumerate([(S.ROUNDED_RECTANGLE,'2E90FA'),(S.RIGHT_ARROW,'12B76A'),(S.STAR_5_POINT,'FDB022'),(S.HEXAGON,'7A5AF8')]):
        b=shape(s,k,8.6+(i%2)*2.2,2+(i//2)*1.9,1.9,1.5,c); b.text_frame.text=['Go','Next','Yay','Six'][i]; b.text_frame.paragraphs[0].runs[0].font.size=Pt(20)
    cn=s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT,In(1),In(6.2),In(12),In(6.2)); cn.line.color.rgb=C.from_string('5A2A12'); cn.line.width=Pt(4)
    # 4 charts
    s=p.slides.add_slide(p.slide_layouts[5]); s.shapes.title.text='The money'
    d=CategoryChartData(); d.categories=['Fuel','Food','Camp','Fun']; d.add_series('Plan',(120,200,150,80)); d.add_series('Paid',(90,140,150,40))
    c=s.shapes.add_chart(X.COLUMN_CLUSTERED,In(.8),In(1.8),In(7),In(5),d).chart; c.has_legend=True; c.legend.position=XL_LEGEND_POSITION.BOTTOM; c.legend.include_in_layout=False
    d=CategoryChartData(); d.categories=['Ana','Ben','Cleo']; d.add_series('Share',(5,3,2)); s.shapes.add_chart(X.PIE,In(8.2),In(1.8),In(4.5),In(4.5),d)
    # 5 group, link, number
    s=p.slides.add_slide(p.slide_layouts[6]); g=s.shapes.add_group_shape()
    for i,c_ in enumerate(('D92D20','F79009','12B76A')): b=g.shapes.add_shape(S.OVAL,In(3+i*2.2),In(2),In(2),In(2)); b.fill.solid(); b.fill.fore_color.rgb=C.from_string(c_); b.text_frame.text=str(i+1)
    b=words(s,3,5,7.5,1,'See you there!',44,'1B1B1F',True,PP_ALIGN.CENTER,'Georgia'); b.text_frame.paragraphs[0].runs[0].font.italic=True
    p.save(path)


def sizes(path):
    """LibreOffice opens it, and it has as many pages as slides."""
    out = os.path.join(WORK, 'out')
    os.makedirs(out, exist_ok=True)
    subprocess.run(['soffice', '-env:UserInstallation=file:///tmp/dropnet-office', '--headless', '--convert-to', 'pdf', '--outdir', out, path], capture_output=True, timeout=120)
    to = os.path.join(out, os.path.basename(path).rsplit('.', 1)[0] + '.pdf')
    if not os.path.exists(to):
        return 0
    n = subprocess.run(['pdfinfo', to], capture_output=True, text=True).stdout.split('Pages:')[1].split()[0]
    os.remove(to)
    return int(n)


def whole(data):
    """No part points at one that is not there, and every part has a kind."""
    import posixpath
    import re
    z = zipfile.ZipFile(io.BytesIO(data))
    names = set(z.namelist())
    types = z.read('[Content_Types].xml').decode()
    ends = set(re.findall(r'Extension="([^"]+)"', types))
    parts = re.findall(r'PartName="/([^"]+)"', types)
    bad = [x for x in parts if x not in names] + [x for x in names if x not in parts and x.rsplit('.', 1)[-1] not in ends and x != '[Content_Types].xml']
    if len(parts) != len(set(parts)) or len(names) != len(z.namelist()):
        bad.append('twice')
    for name in names:
        if name.endswith('.rels'):
            base = posixpath.dirname(posixpath.dirname(name))
            for tag in re.findall(r'<Relationship [^>]*>', z.read(name).decode()):
                if 'External' in tag:
                    continue
                to = re.search(r'Target="([^"]+)"', tag)[1]
                to = to[1:] if to.startswith('/') else posixpath.normpath(posixpath.join(base, to))
                if to not in names:
                    bad.append(name + ' > ' + to)
    return bad


def main():
    with Lab() as lab:
        ok = lab.check
        pic = os.path.join(WORK, 'pic.jpg')
        Image.new('RGB', (520, 390), (40, 120, 200)).save(pic)
        deck = os.path.join(WORK, 'Trip.pptx')
        make(deck, pic)
        h = lab.page('Computer')
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', deck)
        h.wait_for_function('state.files.length === 1')
        state_ = lambda: h.evaluate('fileTools.slides.state()')
        quiet = lambda ms=250: h.wait_for_timeout(ms)
        act = lambda a, side='.tl-side': h.locator(f'{side} [data-act="{a}"]:visible').first.click()

        def open_():
            h.evaluate('openTool(state.files[0])')
            h.wait_for_selector('#sd-stage .sd-slide', timeout=9000)
            quiet()

        def go(n):
            h.locator(f'[data-slide="{n}"]').click()
            quiet()

        def tap(n, twice=False, sel=''):
            b = h.locator(f'#sd-stage [data-n="{n}"] {sel}').first.bounding_box()
            for _ in range(2 if twice else 1):
                h.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
                quiet(120)

        place = {'at': 0}

        def save():
            place['at'] = state_()['at']
            act('save')
            h.wait_for_function('!tool.on', timeout=20000)
            data = bytes(h.evaluate('(async () => [...new Uint8Array(await state.files[0].file.arrayBuffer())])()'))
            with open(os.path.join(WORK, 'out.pptx'), 'wb') as f:
                f.write(data)
            bad = whole(data)
            ok(f'  the file is whole {bad}', not bad)
            at_ = place['at']
            open_()
            if at_:
                go(at_)
            return Presentation(io.BytesIO(data))

        open_()
        ok('opens with all slides', state_()['many'] == 5 and h.locator('.sd-mini').count() == 5)
        h.wait_for_function("document.querySelectorAll('.sd-mini .sd-slide').length === 5")
        shown = h.evaluate("(() => { const a = $('sd-stage').getBoundingClientRect(), b = $('sd-view').getBoundingClientRect(); return a.width > 300 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.bottom <= b.bottom + 1 && Math.abs(a.width / a.height - 16 / 9) < 0.01; })()")
        ok('  the slide fits', shown)

        # Words
        things = state_()['things']
        at = [x[1] for x in things].index('Summer trip')
        tap(at)
        ok('a tap chooses', state_()['pick'] == at and h.is_visible('#sd-pick') and h.is_visible('#sd-for-thing') and not state_()['writing'])
        tap(at)
        ok('  once more writes', state_()['writing'])
        h.keyboard.press('Control+A')
        h.keyboard.type('Winter')
        h.keyboard.press('Enter')
        h.keyboard.type('fun')
        quiet()
        ok('typing changes the slide', state_()['things'][at][1] == 'Winter\nfun')
        h.keyboard.press('Shift+Home')
        act('ital')
        ok('  the button shows it', h.locator('.tl-side [data-act="ital"]:visible').first.get_attribute('aria-pressed') == 'true')
        h.keyboard.press('Escape')
        quiet()
        ok('Escape stops writing', not state_()['writing'] and state_()['pick'] == at)
        h.keyboard.press('Control+z')
        quiet()
        h.keyboard.press('Control+z')
        quiet()
        ok('undo takes it back: ' + repr(state_()['things'][at][1]), state_()['things'][at][1] != 'Winter\nfun')
        while state_()['steps']:
            h.keyboard.press('Control+z')
            quiet(150)
        ok('  to the start', state_()['things'][at][1] == 'Summer trip')
        tap(at, True)
        h.keyboard.press('End')
        h.keyboard.type(' 2027')
        h.keyboard.press('Escape')
        quiet()
        for a in ('under', 'more', 'color'):
            act(a)
        h.locator('#sd-inks [data-ink="d92d20"]').click()
        quiet()
        ok('the colors are shown', h.is_visible('#sd-inks'))
        act('color')
        p = save()
        t = [x for x in p.slides[0].shapes if x.has_text_frame and x.text_frame.text.startswith('Summer')][0]
        r = t.text_frame.paragraphs[0].runs[0]
        ok(f'saved: {t.text_frame.text} {r.font.size.pt} {r.font.color.rgb} {r.font.underline} {r.font.bold}', t.text_frame.text == 'Summer trip 2027' and 74 < r.font.size.pt < 78 and str(r.font.color.rgb) == 'D92D20' and r.font.underline and r.font.bold and len(t.text_frame.paragraphs[0].runs) == 1)
        ok('  the rest is as it was', p.slides[1].notes_slide.notes_text_frame.text == 'Say hello first' and len(p.slides) == 5)

        # Lists, tables and only some words
        go(1)
        body = [i for i, x in enumerate(state_()['things']) if x[1].startswith('Hat')][0]
        tap(body, True, 'p:nth-child(2)')
        h.keyboard.press('End')
        h.keyboard.press('Enter')
        h.keyboard.type('Towel & <soap>')
        h.keyboard.press('Shift+Home')
        act('bold')
        act('more')
        h.keyboard.press('Escape')
        go(2)
        frame_ = [i for i, x in enumerate(state_()['things']) if x[0] == 'graphicFrame'][0]
        b = h.locator('.sd-table td').nth(4).bounding_box()
        for _ in range(2):
            h.mouse.click(b['x'] + 12, b['y'] + b['height'] / 2)
            quiet(120)
        h.keyboard.press('Control+A')
        h.keyboard.type('Big tent')
        h.keyboard.press('Escape')
        quiet()
        p = save()
        f = p.slides[1].placeholders[1].text_frame
        ok(f'a new line in a list {[(x.text, x.level) for x in f.paragraphs]}', [x.text for x in f.paragraphs] == ['Hat and sunscreen', 'Water bottles', 'Towel & <soap>', 'One for everyone', 'Snacks for the car', 'A good book'] and f.paragraphs[2].runs[0].font.bold and f.paragraphs[2].runs[0].font.size.pt > 30 and not f.paragraphs[1].runs[0].font.bold and f.paragraphs[3].level == 1)
        ok('a cell of a table', [x for x in p.slides[2].shapes if x.has_table][0].table.cell(1, 1).text == 'Big tent')

        # Moving, sizes, fill, taking away
        star = [i for i, x in enumerate(state_()['things']) if x[1] == 'Yay'][0]
        tap(star)
        was = state_()['place']
        b = h.locator(f'#sd-stage [data-n="{star}"]').bounding_box()
        k = h.evaluate("$('sd-stage').getBoundingClientRect().width / 1280")
        h.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        h.mouse.down()
        h.mouse.move(b['x'] + b['width'] / 2 - 100 * k, b['y'] + b['height'] / 2 + 60 * k, steps=5)
        h.mouse.up()
        quiet()
        now = state_()['place']
        ok(f'dragged {was} {now}', abs(now['x'] - was['x'] + 100) < 3 and abs(now['y'] - was['y'] - 60) < 3)
        b = h.locator('#sd-pick i').bounding_box()
        h.mouse.move(b['x'] + 12, b['y'] + 12)
        h.mouse.down()
        h.mouse.move(b['x'] + 12 + 50 * k, b['y'] + 12 + 20 * k, steps=5)
        h.mouse.up()
        quiet()
        ok('  and larger', abs(state_()['place']['w'] - now['w'] - 50) < 3 and abs(state_()['place']['h'] - now['h'] - 20) < 3)
        act('fill')
        h.locator('#sd-inks [data-ink="2e90fa"]').click()
        quiet()
        h.keyboard.press('ArrowUp')
        quiet()
        many = len(state_()['things'])
        six = [i for i, x in enumerate(state_()['things']) if x[1] == 'Six'][0]
        h.keyboard.press('Escape')
        tap(six)
        h.keyboard.press('Delete')
        quiet()
        ok('Delete takes one away', len(state_()['things']) == many - 1 and state_()['pick'] == -1)
        act('words')
        quiet()
        h.keyboard.type('Hello')
        h.keyboard.press('Escape')
        h.keyboard.press('Escape')
        quiet()
        with h.expect_file_chooser() as c:
            act('pic')
        c.value.set_files(pic)
        h.wait_for_function("fileTools.slides.state().kind === 'pic'", timeout=9000)
        p = save()
        shapes = {x.text_frame.text if x.has_text_frame else x.shape_type: x for x in p.slides[2].shapes}
        ok('saved: moved, filled, new words, a new picture', abs(shapes['Yay'].left / 9525 - state_()['things'].__len__() * 0 - was['x'] + 100) < 3 and str(shapes['Yay'].fill.fore_color.rgb) == '2E90FA' and 'Hello' in shapes and 'Six' not in shapes and any(x.shape_type == 13 and Image.open(io.BytesIO(x.image.blob)).size == (520, 390) for x in p.slides[2].shapes))
        go(0)
        photo = [i for i, x in enumerate(state_()['things']) if x[0] == 'pic'][0]
        tap(photo)
        ok('a picture has its own button', h.locator('#sd-for-thing [data-act="swap"]').is_visible() and not h.locator('#sd-for-thing .tl-bar:not(.has-words)').is_visible())
        wide = os.path.join(WORK, 'wide.png')
        Image.new('RGB', (800, 200), (200, 40, 40)).save(wide)
        with h.expect_file_chooser() as c:
            act('swap')
        c.value.set_files(wide)
        h.wait_for_function("live => [...document.querySelectorAll('#sd-stage .sd-pic img')].some((x) => x.naturalWidth === 800)", timeout=9000)
        quiet()

        # Slides
        h.keyboard.press('Escape')
        go(3)
        act('copy')
        quiet(400)
        ok('a copy of a slide with charts', state_()['many'] == 6 and state_()['at'] == 4 and h.locator('#sd-stage svg rect').count() > 6)
        act('new')
        quiet(400)
        ok('a new slide asks for words', state_()['many'] == 7 and h.locator('#sd-stage [data-say]').count() == 2)
        tap(0, True)
        h.keyboard.type('New one')
        h.keyboard.press('Escape')
        h.keyboard.press('Escape')
        quiet()
        act('left')
        quiet(400)
        go(1)
        act('del')
        quiet(400)
        ok('moved and deleted', state_()['many'] == 6)
        p = save()
        titles = [next((x.text_frame.text for x in s.shapes if x.has_text_frame and x.text_frame.text), '') for s in p.slides]
        ok(f'saved in this order {titles}', titles == ['Summer trip 2027', 'Who does what', 'The money', 'New one', 'The money', 'See you there!'] or titles[1:5] == ['Who does what', 'The money', 'New one', 'The money'])
        charts = [[x.chart.part.partname for x in s.shapes if x.has_chart] for s in p.slides]
        ok(f'  each has its own charts {charts}', len(set(sum(charts, []))) == 4)
        pages = sizes(os.path.join(WORK, 'out.pptx'))
        ok(f'  LibreOffice opens it: {pages} pages', pages == 6)
        act('del')
        quiet(300)
        h.keyboard.press('Control+z')
        quiet(400)
        ok('undo brings a slide back', state_()['many'] == 6)

        # Showing them
        go(0)
        act('play')
        h.wait_for_selector('#sd-play .sd-slide')
        box = h.locator('#sd-play')
        ok('play fills the screen', h.evaluate("(() => { const a = document.querySelector('#sd-play .sd-slide').getBoundingClientRect(); return a.width >= innerWidth - 2 || a.height >= innerHeight - 2; })()") and '1 / ' in box.inner_text())
        box.click(position={'x': 300, 'y': 300})
        quiet(300)
        h.keyboard.press('ArrowRight')
        quiet(300)
        ok('  on with a tap and a key', box.locator('> b').inner_text().startswith('3 / '))
        h.keyboard.press('ArrowLeft')
        quiet(300)
        ok('  and back', box.locator('> b').inner_text().startswith('2 / '))
        h.evaluate('document.exitFullscreen ? document.exitFullscreen().catch(() => 0) : 0')
        quiet(300)
        if h.locator('#sd-play').count():
            h.keyboard.press('Escape')
        quiet(300)
        ok('  then the editor is there again', h.locator('#sd-play').count() == 0 and state_()['at'] == 1)
        h.evaluate('tool.on.history.saved = tool.on.history.now; closeTool()')
        quiet()
        ok('closed, and nothing is left behind', h.is_hidden('#tool-overlay') and h.evaluate('fileTools.slides.state().many') == 0)
        h.evaluate("state.files = [{ uid: 991, name: 'bad.pptx', size: 9, file: new File(['not one'], 'bad.pptx') }]; openTool(state.files[0]); 0")
        h.wait_for_function("$('toast').textContent.includes('cannot be opened')")
        ok('a broken file says so', h.is_hidden('#tool-overlay'))
        h.evaluate('state.files = []; onHostFilesChanged()')

        # A phone
        m = lab.page('Phone', lab.context('allow', is_mobile=True, has_touch=True))
        for w, high in ((392, 850), (360, 640), (844, 390)):
            m.set_viewport_size({'width': w, 'height': high})
            m.evaluate('Main.onClickDrop(); state.files = []; onHostFilesChanged()')
            m.set_input_files('#file-input', deck)
            m.evaluate('openTool(state.files[0])')
            m.wait_for_selector('#sd-stage .sd-slide', timeout=9000)
            m.wait_for_timeout(400)
            for what in ('nothing', 'words'):
                if what == 'words':
                    b = m.locator('#sd-stage [data-n]').last.bounding_box()
                    m.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
                    m.wait_for_timeout(300)
                out = m.evaluate("[...document.querySelectorAll('#tool button, #sd-stage')].filter((x) => x.getClientRects().length && !x.closest('.tl-strip')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || (r.bottom > innerHeight + 1 && !x.closest('.tl-side')); }).map((x) => x.dataset.act || x.id)")
                ok(f'{w}x{high} {what}: all fits {out}', not out and m.evaluate("$('sd-stage').offsetWidth") > 200)
            m.evaluate('closeTool()')
        m.set_viewport_size({'width': 392, 'height': 850})

        # A new note
        m.evaluate("state.files = []; onHostFilesChanged()")
        m.click('#btn-add-text')
        m.fill('#text-draft', 'Shopping')
        m.click('#btn-write-note')
        m.wait_for_selector('#tool.is-notes')
        m.wait_for_timeout(300)
        ok('a new note opens, ready to write', m.evaluate('fileTools.notes.state().mode') == 'write' and m.evaluate('state.files[0].name') == 'Note.md')
        m.keyboard.press('End')
        m.keyboard.press('Enter')
        bar = m.locator('.tl-styles [data-act="count"]')
        bar.click()
        m.keyboard.type('Milk')
        m.keyboard.press('Enter')
        m.keyboard.type('Bread')
        m.keyboard.press('Enter')
        m.keyboard.press('Enter')
        m.locator('.tl-styles [data-act="todo"]').click()
        m.keyboard.type('Pay')
        m.locator('.tl-styles [data-act="strike"]').click()
        words_ = m.evaluate('wordBox.words')
        ok('lists with numbers, a to-do and crossed out: ' + repr(words_).replace('~', '-'), '1. Milk\n2. Bread\n' in words_ and '- [ ] ~~Pay~~' in words_)
        m.locator('.tl-main-btn').click()
        m.wait_for_timeout(500)
        ok('  saved', '~~Pay~~' in m.evaluate('state.files[0].file.text()') and m.evaluate("state.files[0].name").endswith('.md'))
    finish(lab)


main()
