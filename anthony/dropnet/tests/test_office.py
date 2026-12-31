import io, os, subprocess, sys, zipfile
from PIL import Image
from common import *

SIZES = [(390, 800), (360, 640), (844, 390), (1280, 800)]


# LibreOffice opens it and gives the words or the table: then it is no broken file.
def convert(path, kind):
    out = os.path.join(WORK, 'out')
    os.makedirs(out, exist_ok=True)
    subprocess.run(['soffice', '-env:UserInstallation=file:///tmp/dropnet-office', '--headless', '--convert-to', kind, '--outdir', out, path], capture_output=True, timeout=90)
    to = os.path.join(out, os.path.basename(path).rsplit('.', 1)[0] + '.' + kind.split(':')[0])
    if not os.path.exists(to):
        return ''
    with open(to, encoding='utf-8-sig') as f:
        text = f.read()
    os.remove(to)
    return text


def make_word(path):
    import docx
    from docx.shared import Pt, RGBColor, Inches
    d = docx.Document()
    d.add_heading('Holiday plan', 1)
    p = d.add_paragraph('We leave on ')
    p.add_run('Friday').bold = True
    r = p.add_run(' at nine.')
    r.font.size = Pt(16)
    r.font.color.rgb = RGBColor(0xC0, 0x20, 0x20)
    r.font.name = 'Georgia'
    d.add_paragraph('Hat', style='List Bullet')
    d.add_paragraph('Towel', style='List Bullet')
    d.add_paragraph('First', style='List Number')
    d.add_paragraph('Second', style='List Number')
    pic = os.path.join(WORK, 'blue.png')
    Image.new('RGB', (120, 80), (30, 60, 200)).save(pic)
    d.add_paragraph('A picture: ').add_run().add_picture(pic, width=Inches(1))
    t = d.add_table(2, 2)
    for i, x in enumerate(('Who', 'What', 'Ana', 'Tent')):
        t.cell(i // 2, i % 2).text = x
    d.add_paragraph('The end.')
    d.sections[0].header.paragraphs[0].text = 'Top of the page'
    d.save(path)


def make_sheet(path):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    from openpyxl.chart import BarChart, Reference
    import datetime
    w = Workbook()
    s = w.active
    s.title = 'Money'
    for r in [['Trip', 'Plan', 'Paid', 'Left'], ['Flights', 240, 240, '=B2-C2'], ['Hotel', 380, 190, '=B3-C3'], ['Food', 150.5, 64, '=B4-C4'], ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)']]:
        s.append(r)
    for c in s[1]:
        c.font = Font(bold=True)
        c.fill = PatternFill('solid', fgColor='FFD98A')
    for row in s['B2:D5']:
        for c in row:
            c.number_format = '"$"#,##0.00'
    s['A7'] = 'Day'
    s['B7'] = datetime.date(2027, 3, 14)
    s['B7'].number_format = 'd mmm yyyy'
    s['A8'] = 'Done'
    s['B8'] = '=C5/B5'
    s['B8'].number_format = '0%'
    s['A9'] = 'Odd'
    s['B9'] = '=NORM.S.INV(0.9)'
    s.merge_cells('A11:C11')
    s['A11'] = 'One long line over three cells'
    s.column_dimensions['A'].width = 16
    o = w.create_sheet('Other one')
    o['A1'] = "=Money!B5*2"
    o['A2'] = '=IF(Money!C5>400,"much","little")'
    o['A3'] = '=VLOOKUP("Hotel",Money!A2:D4,3,FALSE)'
    w.save(path)
    c = w['Money']
    chart = BarChart()
    chart.add_data(Reference(c, min_col=2, min_row=1, max_row=4), titles_from_data=True)
    c.add_chart(chart, 'F2')
    w.save(path.replace('.xlsx', ' chart.xlsx'))


# Word, Excel and ZIP: what is saved is read by other programs.
def main():
    import docx
    import openpyxl
    os.makedirs(WORK, exist_ok=True)
    at = lambda name: os.path.join(WORK, name)
    make_word(at('Plan.docx'))
    make_sheet(at('Budget.xlsx'))
    with zipfile.ZipFile(at('inner.zip'), 'w') as z:
        z.writestr('deep.txt', 'deep words')
    with zipfile.ZipFile(at('Trip.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('readme.txt', 'Hello there\n' * 50)
        z.write(at('Plan.docx'), 'papers/Plan.docx')
        z.write(at('blue.png'), 'photos/blue.png')
        z.write(at('inner.zip'), 'inner.zip')
        z.writestr('data.bin', bytes(range(256)) * 40)
        z.writestr('../../evil.txt', 'x')
    # Excel writes a formula once for a whole column.
    openpyxl.Workbook().save(at('empty.xlsx'))
    with zipfile.ZipFile(at('empty.xlsx')) as z, zipfile.ZipFile(at('Column.xlsx'), 'w') as to:
        for n in z.namelist():
            x = z.read(n).decode()
            if n.endswith('sheet1.xml'):
                rows = ''.join(f'<row r="{i}"><c r="A{i}"><v>{i}</v></c><c r="B{i}">' + ('<f t="shared" ref="B1:B4" si="0">A1*$A$2</f>' if i == 1 else '<f t="shared" si="0"/>') + f'<v>{i * 2}</v></c></row>' for i in range(1, 5))
                x = x.replace('<sheetData/>', '<sheetData>' + rows + '</sheetData>').replace('<sheetData></sheetData>', '<sheetData>' + rows + '</sheetData>')
            to.writestr(n, x)
    with open(at('old.docx'), 'wb') as f:
        f.write(bytes.fromhex('D0CF11E0A1B11AE1') + b'\0' * 600)
    with Lab() as lab:
        ok = lab.check
        h = lab.host([at(x) for x in ('Plan.docx', 'Budget.xlsx', 'Budget chart.xlsx', 'Trip.zip', 'old.docx', 'Column.xlsx')], name='Laptop')
        h.wait_for_function('state.files.length === 6')
        ready = "tool.on && !!document.querySelector('#tool .tl-main-btn')"
        go = lambda name: (h.evaluate("(n) => openPreview(state.files.find((x) => x.name === n))", name), h.wait_for_function(ready, timeout=20000))
        act = lambda a: h.locator(f'#tool [data-act="{a}"]:visible').first.click()
        shown = lambda: h.evaluate('tool.on.state()')
        gone = "$('tool-overlay').hidden"

        def out(name):
            with h.expect_download(timeout=30000) as d:
                h.evaluate('saveTool(true)')
            d.value.save_as(at(name))
            return at(name)

        def leave():
            h.evaluate('tool.on.history.saved = tool.on.history.now; closeTool()')
            h.wait_for_function(gone)

        # Word
        h.locator('.file-row[data-uid]', has_text='Plan').locator('.file-name').first.click()
        h.wait_for_function(ready)
        s = shown()
        ok('Word: opens from the list, with headings and lists', s['blocks'][0] == ['h1', 'Holiday plan'] and [x[0] for x in s['blocks']].count('li') == 4)
        ok('  numbers and dots in front', h.evaluate("[...document.querySelectorAll('#wd-page p[data-k=li]')].map((p) => p.dataset.mark).join()") == '\u2022,\u2022,1.,2.')
        ok('  the picture is there', h.wait_for_function("(document.querySelector('#wd-page img') || {}).naturalWidth === 120") is not None)
        same = out('same.docx')
        a, b = zipfile.ZipFile(at('Plan.docx')), zipfile.ZipFile(same)
        ok('  saved without a change: every other part is the same', a.namelist() == b.namelist() and all(a.read(n) == b.read(n) for n in a.namelist() if n != 'word/document.xml') and [p.text for p in docx.Document(same).paragraphs] == [p.text for p in docx.Document(at('Plan.docx')).paragraphs])

        def select(words):
            h.evaluate("""(words) => { const w = document.createTreeWalker($('wd-page'), NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const i = n.data.indexOf(words); if (i < 0) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + words.length); $('wd-page').focus(); getSelection().removeAllRanges(); getSelection().addRange(r); syncTool(); return; } throw new Error('not there: ' + words); }""", words)
        on = lambda a: h.evaluate("(a) => tool.on.isOn(a)", a)
        select('Friday')
        ok('  the B is lit on bold words', on('bold') is True and h.get_attribute('.tl-side .tl-bar [data-act="bold"]', 'aria-pressed') == 'true')
        select('leave')
        ok('  and not on others', on('bold') is False)
        act('bold')
        act('mark')
        ok('  bold and marker', on('bold') is True and on('mark') is True)
        select('nine')
        act('ital')
        act('under')
        select('Towel')
        h.keyboard.press('ArrowRight')
        h.keyboard.press('Enter')
        h.keyboard.type('Sun & <cream>')
        h.keyboard.press('Enter')
        h.keyboard.press('Enter')
        h.keyboard.type('After the list')
        s = shown()['blocks']
        i = [x[1] for x in s].index('Sun & <cream>')
        ok('  Enter goes on with the list, twice ends it', s[i][0] == 'li' and s[i + 1] == ['p', 'After the list'])
        act('head')
        ok('  a line becomes a heading', shown()['blocks'][i + 1][0] == 'h1')
        act('head')
        select('Tent')
        h.keyboard.type('Big tent')
        select('The end.')
        act('list')
        path = out('changed.docx')
        d = docx.Document(path)
        run = lambda words: next(r for p in d.paragraphs for r in p.runs if words in r.text)
        ok('  saved: bold and marker', run('leave').bold and run('leave').font.highlight_color is not None and run('Friday').bold)
        r = run('nine')
        ok('  saved: slanted and underlined, and the font, size and color stay', r.italic and r.underline and r.font.name == 'Georgia' and r.font.size.pt == 16 and str(r.font.color.rgb) == 'C02020')
        by = {p.text: p.style.name for p in d.paragraphs}
        ok('  saved: list and headings', by['Sun & <cream>'] == 'List Bullet' and by['After the list'] == 'Heading 2' and by['Hat'] == 'List Bullet' and by['Holiday plan'] == 'Heading 1')
        last = d.paragraphs[-1]
        ok('  saved: a new list item', last.text == 'The end.' and last._p.pPr.numPr is not None)
        ok('  saved: table, picture and header', d.tables[0].cell(1, 1).text == 'Big tent' and d.tables[0].cell(0, 0).text == 'Who' and len(d.inline_shapes) == 1 and d.sections[0].header.paragraphs[0].text == 'Top of the page')
        text = convert(path, 'txt:Text')
        ok('  LibreOffice reads it', 'We leave on Friday at nine.' in text and 'After the list' in text and 'Big tent' in text)
        while h.evaluate('tool.on.history.list.length'):
            act('undo')
        ok('  undo takes all of it back', h.evaluate("$('wd-page').innerText.includes('The end.')") and not h.evaluate("$('wd-page').innerText.includes('cream')"))
        select('Hat')
        h.keyboard.press('Control+a')
        h.keyboard.press('Delete')
        h.keyboard.type('All new')
        d = docx.Document(out('new.docx'))
        ok('  everything deleted and written anew', [p.text for p in d.paragraphs if p.text] == ['All new'] and not d.tables and d.sections[0].header.paragraphs[0].text == 'Top of the page')
        while h.evaluate('tool.on.history.list.length'):
            act('undo')
        select('Hat')
        h.keyboard.type('Cap')
        act('save')
        h.wait_for_function(gone)
        ok('  Save puts it in the place of the shared file', h.evaluate("!!state.files.find((f) => f.name === 'Plan.docx').before"))
        h.evaluate("openPreview(state.files.find((x) => x.name === 'old.docx'))")
        h.wait_for_function(gone + " && /password/.test(document.body.innerText)")
        ok('  a file with a password says so', True)

        # Excel
        go('Budget.xlsx')
        look = lambda a: h.evaluate("(a) => tool.on.look(a)", a)
        pick = lambda a: h.evaluate("(a) => tool.on.pickCell(a)", a)
        ok('Excel: formulas are worked out', [look(x) for x in ('D3', 'B5', 'D5', 'B8')] == ['$190.00', '$770.50', '$276.50', '64%'])
        ok('  dates', look('B7') == '14 Mar 2027')
        h.locator('#xl-cells .xl-cell', has_text='$150.50').click()
        ok('  a tap picks a cell', shown()['cell'] == 'B4' and h.input_value('#xl-in') == '150.5')
        h.keyboard.type('200')
        h.keyboard.press('Enter')
        ok('  a new number, and the sums follow', look('B4') == '$200.00' and look('B5') == '$820.00' and look('D5') == '$326.00' and shown()['cell'] == 'B5')
        for cell, text, want in (('E2', '=B2*2', '480'), ('E3', '=round(b3/7; 2)', '54.29'), ('E4', '=B2/0', '#DIV/0!'), ('E5', '=E5', '#LOOP'), ('F2', '=IF(B2>200,"big","small")&"!"', 'big!'), ('F3', '=AVERAGE(B2:B4)', '273.33333333'), ('F4', '=COUNTIF(A2:A4,"*o*")', '2'), ('F6', '=maxifs(B2:B4,A2:A4,"<>Hotel")', '240'), ('F5', '=TEXTJOIN("-",TRUE,A2:A4)', 'Flights-Hotel-Food'), ('G2', '12%', '12%'), ('G3', '2027-02-28', None), ('G4', "'007", '007'), ('G5', '1,234.5', '1234.5'), ('G6', '-3^2+10', '-3^2+10'), ('G7', '=-3^2+MOD(-7,3)', '11'), ('G8', '=SUMIF(A2:A4,"Hotel",B2:B4)', '380'), ('G9', '=XLOOKUP("Food",A2:A4,C2:C4)', '64')):
            pick(cell)
            h.evaluate("$('xl-box').focus()")
            h.keyboard.press('Enter')
            h.fill('#xl-in', text)
            h.keyboard.press('Enter')
            if want is not None:
                ok(f'  {text} is {look(cell)}', look(cell) == want)
        pick('H2')
        act('sum')
        ok('  the sum button adds up what is there', h.evaluate("tool.on.pickCell('H2') || $('xl-in').value").startswith('=SUM('))
        pick('A3')
        act('bold')
        act('fill')
        ok('  bold and color light up', h.get_attribute('#tool [data-act="bold"]', 'aria-pressed') == 'true' and h.get_attribute('#tool [data-act="fill"]', 'aria-pressed') == 'true')
        pick('E2')
        act('money')
        ok('  money', look('E2') == '$480.00')
        pick('A2')
        act('rowin')
        ok('  a new row moves the rest and its formulas', shown()['cell'] == 'A3' and look('A4') == 'Hotel' and look('B6') == '$820.00')
        h.keyboard.type('Bus')
        h.keyboard.press('Tab')
        h.keyboard.type('30')
        h.keyboard.press('Enter')
        ok('  and the sum takes in the new row', look('B6') == '$850.00')
        h.click('#xl-tabs [data-tab="1"]')
        ok('  the other sheet follows', [look(x) for x in ('A1', 'A2', 'A3')] == ['1700', 'much', '190'])
        path = out('changed.xlsx')
        w = openpyxl.load_workbook(path)
        s = w['Money']
        ok('  saved: values, formulas and looks', s['A3'].value == 'Bus' and s['B3'].value == 30 and s['B6'].value == '=SUM(B2:B5)' and s['A4'].font.b and s['A4'].fill.fgColor.rgb == 'FFFFD98A' and s['A1'].font.b and s['B5'].number_format == '"$"#,##0.00')
        ok('  saved: merged cells move too', [str(x) for x in s.merged_cells.ranges] == ['A12:C12'] and s['A12'].value.startswith('One long'))
        ok('  saved: words stay words, and dates dates', s['G5'].value == '007' and s['G4'].value.year == 2027 and s['G4'].is_date and w['Other one']['A1'].value == '=Money!B6*2')
        ok('  a formula that is not known here is kept', s['B10'].value == '=NORM.S.INV(0.9)' or 'NORM' in str(s['B10'].value))
        ok('  newer functions get the name that Excel wants', s['F6'].value.startswith('=_xlfn.TEXTJOIN(') and s['F7'].value.startswith('=_xlfn.MAXIFS('))
        v = openpyxl.load_workbook(path, data_only=True)
        ok('  results are in the file for other apps', v['Money']['B6'].value == 850 and v['Other one']['A2'].value == 'much')
        rows = convert(path, 'csv').splitlines()
        ok('  LibreOffice works out the same', rows[5].startswith('Total,850,494,326') and 'Flights-Bus-Hotel-Food' in ''.join(rows) and rows[1].startswith('Flights,240,240,0,480'))
        n = h.evaluate('tool.on.history.list.length')
        for _ in range(n):
            act('undo')
        ok('  undo takes all of it back', look('B5') == '$770.50' if h.evaluate("tool.on.pickCell('A1') || tool.on.state().sheets.length") and not h.click('#xl-tabs [data-tab="0"]') else False)
        pick('A2')
        act('del')
        ok('  a row can go', look('A2') == 'Hotel' and look('B4') == '$530.50')
        act('undo')
        path = out('back.xlsx')
        s, s0 = openpyxl.load_workbook(path)['Money'], openpyxl.load_workbook(at('Budget.xlsx'))['Money']
        ok('  after that the file is as it was', [[c.value for c in r] for r in s] == [[c.value for c in r] for r in s0])
        leave()
        go('Budget chart.xlsx')
        pick('A2')
        act('rowin')
        ok('  with a chart, rows stay where they are', look('A2') == 'Flights' and look('A3') == 'Hotel')
        pick('B2')
        h.evaluate("$('xl-box').focus()")
        h.keyboard.type('99')
        h.keyboard.press('Enter')
        path = out('chart.xlsx')
        ok('  and the chart is still there', any('charts/chart' in x for x in zipfile.ZipFile(path).namelist()) and openpyxl.load_workbook(path)['Money']['B2'].value == 99)
        leave()

        go('Column.xlsx')
        pick('B1')
        h.keyboard.press('Control+a')
        h.evaluate("$('xl-box').focus()")
        h.keyboard.press('Delete')
        pick('A3')
        act('rowin')
        path = out('column.xlsx')
        s = openpyxl.load_workbook(path).active
        ok('  one formula for a whole column is taken apart well', [s[f'B{i}'].value for i in range(1, 6)] == [None, '=A2*$A$2', '=A3*$A$2', None, '=A5*$A$2'] and look('B5') == '8')
        leave()

        # ZIP
        go('Trip.zip')
        s = shown()
        ok('ZIP: shows what is inside', sorted(s['paths']) == sorted(['readme.txt', 'papers/Plan.docx', 'photos/blue.png', 'inner.zip', 'data.bin', 'evil.txt']))
        row = lambda name: h.locator('.zp-row', has_text=name)
        row('blue.png').locator('[data-open]').click()
        h.wait_for_function("!$('preview-overlay').hidden && document.querySelector('#preview-body img').naturalWidth === 120")
        ok('  a photo opens on top', h.evaluate("document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('#preview-overlay') !== null"))
        h.keyboard.press('Escape')
        ok('  and closes back to the ZIP', h.evaluate("$('preview-overlay').hidden && tool.id === 'zip'"))
        row('readme.txt').locator('[data-open]').click()
        h.wait_for_function("tool.id === 'code'")
        h.evaluate("$('tl-text').focus()")
        h.keyboard.type('New words. ')
        act('save')
        h.wait_for_function("tool.id === 'zip' && tool.on && tool.on.state().under === 0")
        ok('  a changed file goes back into the ZIP', h.evaluate('tool.on.history.list.length') == 1)
        row('Plan.docx').locator('[data-open]').click()
        h.wait_for_function("tool.id === 'word' && tool.on")
        act('close')
        h.wait_for_function("tool.id === 'zip' && tool.on")
        ok('  Word inside a ZIP opens and closes', h.evaluate('tool.on.history.list.length') == 1)
        row('inner.zip').locator('[data-open]').click()
        h.wait_for_function("tool.on && tool.name === 'inner.zip'")
        row('deep.txt').locator('[data-open]').click()
        h.wait_for_function("tool.on && tool.id === 'code'")
        h.evaluate("$('tl-text').focus()")
        h.keyboard.type('Very ')
        act('save')
        h.wait_for_function("tool.on && tool.name === 'inner.zip'")
        act('save')
        h.wait_for_function("tool.on && tool.name === 'Trip.zip'")
        ok('  even a ZIP in a ZIP', shown()['under'] == 0 and h.evaluate('tool.on.history.list.length') == 2)
        row('data.bin').locator('[data-pick]').click()
        h.fill('#zp-name', 'numbers.bin')
        row('evil.txt').locator('[data-pick]').click()
        row('numbers.bin').locator('[data-pick]').click()
        with h.expect_download() as d:
            act('down')
        d.value.save_as(at('evil.txt'))
        ok('  take one out', open(at('evil.txt')).read() == 'x')
        act('del')
        h.set_input_files('#zp-files', [at('blue.png')])
        path = out('packed.zip')
        z = zipfile.ZipFile(path)
        ok('  saved: changed, renamed, added and removed', z.testzip() is None and z.read('readme.txt').startswith(b'New words. Hello') and sorted(z.namelist()) == sorted(['readme.txt', 'papers/Plan.docx', 'photos/blue.png', 'inner.zip', 'numbers.bin', 'blue.png']) and z.read('numbers.bin') == bytes(range(256)) * 40)
        ok('  and the ZIP inside of it too', zipfile.ZipFile(io.BytesIO(z.read('inner.zip'))).read('deep.txt') == b'Very deep words')
        act('close')
        h.wait_for_function(gone)

        # Everything can be reached
        for name in ('Plan.docx', 'Budget.xlsx', 'Trip.zip'):
            for w, tall in SIZES:
                h.set_viewport_size({'width': w, 'height': tall})
                go(name)
                h.wait_for_timeout(200)
                bad = h.evaluate("""() => [...document.querySelectorAll('#tool .tl-top button, #tool .tl-side button, #tool .xl-bar input')].filter((x) => x.offsetParent).filter((x) => { const r = x.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || Math.min(r.width, r.height) < 34; }).map((x) => x.dataset.act || x.id)""")
                room = h.evaluate("(document.querySelector('.wd-paper, .xl-box, .zp-list') || {}).clientHeight")
                ok(f'{name} {w}x{tall}: all in view {bad} {room}', not bad and room > 90)
                leave()
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
