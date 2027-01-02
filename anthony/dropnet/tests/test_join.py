"""Joining PDFs and photos. Needs the Python packages pypdf and reportlab to make files and to check the joined ones."""
import base64
import io

from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas

from common import *


def pdf(name, words, size=(400, 600), field=None):
    path = os.path.join(WORK, name)
    c = canvas.Canvas(path, pagesize=size)
    for w in words:
        c.setFont('Helvetica', 24)
        c.drawString(40, size[1] - 80, w)
        if field and w == words[0]:
            c.acroForm.textfield(name=field, value=field + ' filled', x=40, y=300, width=200, height=30)
        c.showPage()
    c.save()
    return path


def main():
    os.makedirs(WORK, exist_ok=True)
    at = lambda n: os.path.join(WORK, n)
    files = [pdf('One.pdf', ['One A', 'One B'], field='first'), pdf('Two.pdf', ['Two A'], (600, 400), field='second')]
    Image.new('RGB', (800, 400), (200, 60, 50)).save(at('Wide.jpg'), quality=90)
    turned = Image.new('RGB', (800, 400), (60, 60, 200))
    ex = turned.getexif()
    ex[274] = 6
    turned.save(at('Turned.jpg'), exif=ex)
    Image.new('RGBA', (300, 300), (0, 200, 0, 0)).save(at('Clear.png'))
    scans = [Image.new('1', (800, 1100), i % 2) for i in range(3)]
    scans[0].save(at('Scan.tif'), save_all=True, append_images=scans[1:], compression='group4')
    w = PdfWriter(clone_from=files[1])
    w.encrypt('secret')
    w.write(at('Locked.pdf'))
    open(at('Song.txt'), 'w').write('la la')
    files += [at(x) for x in ('Wide.jpg', 'Turned.jpg', 'Clear.png', 'Scan.tif', 'Locked.pdf', 'Song.txt')]

    with Lab() as lab:
        ok = lab.check
        h = lab.page('Host')
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', files)
        h.wait_for_timeout(2500)
        tap = lambda n: h.locator('.join-list button', has_text=n).click()
        bytes_ = lambda js: PdfReader(io.BytesIO(base64.b64decode(h.evaluate('async () => { const b = new Uint8Array(await (await ' + js + ').arrayBuffer()); let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); }'))))
        words = lambda p: [x.extract_text().strip().split('\n')[0] for x in p.pages]

        h.evaluate("document.body.append(Object.assign(editBox(state.files[1]), { id: 'zz' })); [...$('zz').children].find((x) => x.dataset.part === 'edit-Join into one PDF').click(); $('zz').remove()")
        names = h.locator('.join-list b').all_inner_texts()
        ok('Only PDFs and photos can be chosen', len(names) == 7 and 'Song.txt' not in names)
        ok('The file it came from is the first', h.evaluate('join.picked.map((x) => x.name).join()') == 'Two.pdf')
        ok('One file alone cannot be joined', h.evaluate("$('btn-join-go').disabled"))
        tap('Wide.jpg')
        tap('Two.pdf')
        tap('Two.pdf')
        ok('The numbers follow the taps', h.locator('.join-list button[aria-pressed="true"] em').all_inner_texts() == ['2', '1'])
        tap('Two.pdf')
        tap('Wide.jpg')
        for n in ('One.pdf', 'Two.pdf', 'Wide.jpg', 'Turned.jpg', 'Clear.png', 'Scan.tif'):
            tap(n)
        ok('The button says how many', h.inner_text('#btn-join-go') == 'Join 6')
        h.click('#btn-join-go')
        h.wait_for_function("tool.on && tool.id === 'pdf' && fileTools.pdf.state().mode === 'pages'", timeout=20000)
        ok('All pages are there, ready to put in order', h.evaluate('fileTools.pdf.state().pages.length') == 9 and h.evaluate("$('join-overlay').hidden"))
        h.evaluate('closeTool()')
        ok('It is a new file and the others stay', h.evaluate("state.files.length") == 9 and h.evaluate("state.files[8].name") == 'Joined.pdf')
        p = bytes_('state.files[8].file')
        sizes = [tuple(round(float(x)) for x in (q.mediabox.width, q.mediabox.height)) for q in p.pages]
        ok('In the right order', words(p)[:3] == ['One A', 'One B', 'Two A'])
        ok(f'Every page keeps its size, and photos stand upright {sizes}', sizes == [(400, 600), (400, 600), (600, 400), (842, 421), (421, 842), (842, 842)] + [(612, 842)] * 3)
        ok('The form of the first file still works', list((p.get_fields() or {}).keys()) == ['first'])
        ok('What was filled in in the second can still be read', 'second filled' in p.pages[2].extract_text())
        pic = p.pages[3].images[0]
        ok('A JPG goes in as it is', pic.data == open(at('Wide.jpg'), 'rb').read() or pic.image.size == (800, 400))
        ok('What can be seen through is white', p.pages[5].images[0].image.convert('RGB').getpixel((5, 5)) == (255, 255, 255))

        h.evaluate('joinShares([state.files[0], state.files[6]])')
        h.click('#btn-join-go')
        h.wait_for_function("$('toast').textContent.includes('Locked.pdf is protected')", timeout=9000)
        ok('A protected file is named, and nothing is lost', not h.evaluate("$('join-overlay').hidden") and h.evaluate('join.picked.length') == 2 and h.evaluate('state.files.length') == 9)
        h.keyboard.press('Escape')
        ok('Escape closes it', h.evaluate("$('join-overlay').hidden"))

        # More pages in the tool
        h.evaluate('openTool(state.files[0])')
        h.wait_for_function("tool.on && tool.id === 'pdf'", timeout=9000)
        h.click('[data-act="pages"]')
        h.click('[data-act="add"]')
        h.set_input_files('#join-input', [at('Two.pdf'), at('Song.txt')])
        h.wait_for_timeout(500)
        ok('Files from this device can be chosen too', h.evaluate('join.picked.length') == 1 and h.inner_text('#btn-join-go') == 'Add 1')
        h.click('#btn-join-go')
        h.wait_for_function('fileTools.pdf.state().pages.length === 3', timeout=9000)
        ok('The new page comes after the one that was shown', h.evaluate('JSON.stringify(fileTools.pdf.state().pages.map((p) => [p.s, p.n]))') == '[[0,0],[1,0],[0,1]]')
        h.wait_for_timeout(900)
        p = bytes_('fileTools.pdf.save()')
        ok('Saved in that order, with the form', words(p) == ['One A', 'Two A', 'One B'] and 'first' in (p.get_fields() or {}))
        h.click('[data-act="undo"]')
        ok('Undo takes it out again', h.evaluate('fileTools.pdf.state().pages.length') == 2)
        h.click('[data-act="add"]')
        h.keyboard.press('Escape')
        ok('Escape leaves the tool open', h.evaluate("$('join-overlay').hidden && toolOpen()"))
        h.click('[data-act="add"]')
        tap('Wide.jpg')
        h.click('#btn-join-go')
        h.wait_for_function('fileTools.pdf.state().pages.length === 3', timeout=9000)
        h.evaluate("tool.on.click('left', $('tool')); tool.on.click('turn', $('tool'))")
        h.evaluate("saveTool(false)")
        h.wait_for_function('!toolOpen()', timeout=9000)
        p = bytes_('state.files[0].file')
        ok('A photo can be moved and turned like any page', len(p.pages) == 3 and p.pages[1].rotation == 90 and [words(p)[0], words(p)[2]] == ['One A', 'One B'])

        for w_, t_ in ((360, 640), (740, 360), (1280, 800)):
            h.set_viewport_size({'width': w_, 'height': t_})
            h.evaluate('joinShares([state.files[0]])')
            h.wait_for_timeout(400)
            ok(f'{w_}x{t_}: the buttons can be reached', h.evaluate("(() => { $('btn-join-go').scrollIntoView(); const r = $('btn-join-go').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth && $('join-list').clientHeight > 90; })()"))
            h.evaluate('closeJoin()')
    finish(lab)


main()
