"""iPhone photos (HEIC), and the hidden details in a photo: seeing them and taking them out."""
import io
import tempfile

import pillow_heif
from PIL import Image, ImageChops, PngImagePlugin
from PIL.TiffImagePlugin import IFDRational

from common import *

TMP = tempfile.mkdtemp()
COLORS = [(220, 30, 30), (30, 170, 60), (40, 80, 220), (240, 200, 30)]


def details(way=1):
    exif = Image.Exif()
    exif[0x010e] = 'SECRET-PLACE'
    exif[0x010f], exif[0x0110] = 'Apple', 'iPhone 15 Pro'
    exif[0x0112] = way
    exif.get_ifd(0x8769).update({0x9003: '2026:12:25 14:05:09', 0x829a: IFDRational(1, 120), 0x829d: IFDRational(18, 10), 0x8827: 64})
    exif.get_ifd(0x8825).update({1: 'S', 2: (37.0, 48.0, 49.0), 3: 'E', 4: (144.0, 57.0, 47.2)})
    return exif


def photo(name, kind, way=1, w=1600, h=1200, **more):
    img = Image.new('RGB', (w, h))
    for i, c in enumerate(COLORS):
        img.paste(c, (i % 2 * w // 2, i // 2 * h // 2, (i % 2 + 1) * w // 2, (i // 2 + 1) * h // 2))
    path = os.path.join(TMP, name)
    img.save(path, kind, exif=details(way), **more)
    return path


def heic(name, way=1):
    """An iPhone photo. Needs pillow-heif from pip."""
    path = os.path.join(TMP, name)
    img = Image.open(photo('for-' + name + '.jpg', 'JPEG', way, quality=95))
    pillow_heif.from_pillow(img).save(path, quality=80, exif=img.info['exif'])
    return path


def near(a, b):
    return all(abs(x - y) < 40 for x, y in zip(a, b))


def corners(img):
    w, h = img.size
    return [img.convert('RGB').getpixel((x, y)) for y in (h // 8, h - h // 8) for x in (w // 8, w - w // 8)]


def same(a, b):
    return ImageChops.difference(a.convert('RGB'), b.convert('RGB')).getbbox() is None


def back(page, code):
    """The bytes of a file that the page has"""
    return bytes(page.evaluate(f'(async () => [...new Uint8Array(await ({code}).arrayBuffer())])()'))


def edit(page, lst, name, button):
    options(page, lst, name)
    page.click(f'#file-sheet [data-part="edit-{button}"]')


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Computer')
        h.evaluate('Main.onClickDrop()')
        one = heic('IMG_1.HEIC')
        h.set_input_files('#file-input', one)
        h.wait_for_function('state.files.length === 1 && state.files[0].thumb', timeout=20000)
        thumb = h.evaluate("(async () => { const b = await createImageBitmap(await (await fetch(state.files[0].thumb)).blob()); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); return [b.width, b.height, [...x.getImageData(20, 20, 1, 1).data]]; })()")
        ok(f'a HEIC photo has a small picture {thumb}', thumb[:2] == [240, 180] and near(thumb[2], COLORS[0]))
        ok('  this browser needed help, and it knows when it was taken', h.evaluate("heic.needed && state.files[0].category === 'images'") and h.evaluate("new Date(state.files[0].taken).getFullYear()") == 2026)
        h.click('#drop-file-list .file-icon')
        h.wait_for_function("(() => { const x = $('preview-body').querySelector('img'); return x && x.src.startsWith('blob:') && x.naturalWidth === 1600; })()", timeout=20000)
        ok('it opens as large as it is', h.evaluate("$('preview-body').querySelector('img').naturalHeight") == 1200 and h.is_hidden('#preview-note'))
        ok('  with its buttons', h.is_visible('#btn-photo-info') and h.is_visible('#btn-save-jpg') and h.is_visible('#btn-edit-photo'))

        # What is hidden in it
        h.click('#btn-photo-info')
        h.wait_for_function("$('details-list').textContent.includes('1600')", timeout=20000)
        ok('names the city', 'Near Melbourne, Australia' in h.inner_text('#details-list'))
        places = h.evaluate("""(async () => { const out = []; for (const x of [[-33.857, 151.215], [-38.15, 144.36], [37.8, -122.27], [48.858, 2.294], [1.29, 103.85], [-17.75, 177.45], [-40, -120], [0, 0], [-16.8, -179.99]]) out.push(await cityNear(x)); return out; })()""")
        ok(f'  all over the world {places}', places[:5] == ['Near Sydney, Australia', 'Near Geelong, Australia', 'Near Oakland, United States', 'Near Paris, France', 'Near Singapore'] and places[6:8] == ['', ''])
        text = h.inner_text('#details-list')
        ok('shows when, where and how: ' + text.replace('\n', ' | '), all(x in text for x in ['25', 'December', '2026', '37.8136° S', '144.9631° E', 'Apple iPhone 15 Pro', 'ƒ/1.8', '1/120 s', 'ISO 64', '1600 × 1200']))
        ok('  says who can see it', 'where it was taken' in h.inner_text('#details-note') and h.get_attribute('#details-list a', 'href').startswith('https://www.openstreetmap.org/?mlat=-37.81361&mlon=144.96311'))
        h.wait_for_timeout(500)
        h.screenshot(path=WORK + '/details-card.png')
        h.keyboard.press('Escape')
        ok('Escape closes only this', h.is_hidden('#details-overlay') and h.is_visible('#preview-overlay'))
        h.click('#btn-photo-info')
        h.wait_for_selector('#btn-details-clean:visible')
        h.click('#btn-details-clean')
        h.wait_for_function('state.files[0].before')
        got = back(h, 'state.files[0].file')
        was = open(one, 'rb').read()
        ok(f'taken out: {len(was)} to {len(got)}', b'SECRET' in was and b'SECRET' not in got and b'iPhone' not in got and h.evaluate("state.files[0].name") == 'IMG_1.HEIC' and h.is_hidden('#preview-overlay'))
        pixels = "(async (f) => { const b = await heicBitmap(f); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', x.getImageData(0, 0, b.width, b.height).data))].join(); })"
        ok('  the picture is the same', h.evaluate(f'{pixels}(state.files[0].file)') == h.evaluate(f'{pixels}(state.files[0].before)'))
        h.click('#drop-file-list .file-icon')
        h.click('#btn-photo-info')
        h.wait_for_function("$('details-note').textContent")
        ok('  and nothing is left', 'Nothing is hidden' in h.inner_text('#details-note') and h.is_hidden('#btn-details-clean') and h.locator('#details-list [data-row]').evaluate_all('(x) => x.map((y) => y.dataset.row).join()') == 'Size')
        h.click('#btn-details-close')
        h.keyboard.press('Escape')
        edit(h, '#drop-file-list', 'IMG_1.HEIC', 'Back to the original')
        ok('it can be put back', h.evaluate('state.files[0].size') == len(was))
        edit(h, '#drop-file-list', 'IMG_1.HEIC', 'Turn into JPG')
        h.wait_for_function("state.files[0].name === 'IMG_1.jpg'", timeout=20000)
        jpg = Image.open(io.BytesIO(back(h, 'state.files[0].file')))
        exif = jpg.getexif()
        ok('turned into JPG, with its details', jpg.format == 'JPEG' and jpg.size == (1600, 1200) and all(map(near, corners(jpg), COLORS)) and exif[0x0110] == 'iPhone 15 Pro' and exif[0x0112] == 1 and exif.get_ifd(0x8825)[3] == 'E')
        h.evaluate('state.files = []; onHostFilesChanged()')

        # Every kind, without opening the picture
        more = PngImagePlugin.PngInfo()
        more.add_text('Comment', 'SECRET-TEXT')
        lab.files = {
            'turned.jpg': photo('turned.jpg', 'JPEG', 6, quality=90, comment=b'SECRET-COMMENT', icc_profile=b'the colors ' * 30),
            'steps.jpg': photo('steps.jpg', 'JPEG', progressive=True, xmp=b'<x>SECRET-XMP</x>'),
            'text.png': photo('text.png', 'PNG', 3, pnginfo=more),
            'small.webp': photo('small.webp', 'WEBP', 8, lossless=True, xmp=b'<x>SECRET-XMP</x>'),
        }
        with open(lab.files['steps.jpg'], 'ab') as f:
            f.write(b'SECRET-FILM' * 100)
        h.set_input_files('#file-input', list(lab.files.values()))
        h.wait_for_function('state.files.length === 4')
        for i, (name, path) in enumerate(lab.files.items()):
            new = back(h, f'withoutDetails(state.files[{i}].file)'.replace('withoutDetails', 'await withoutDetails'))
            old = Image.open(path)
            img = Image.open(io.BytesIO(new))
            exif = dict(img.getexif())
            ok(f'{name}: nothing is left, and the picture is the same {exif}', b'SECRET' in open(path, 'rb').read() and b'SECRET' not in new and b'iPhone' not in new and same(img, old) and exif.get(0x0112, 1) == old.getexif()[0x0112] and len(exif) < 2)
            shown = h.evaluate(f'(async () => {{ const b = await createImageBitmap(await withoutDetails(state.files[{i}].file)); const c = await createImageBitmap(state.files[{i}].file); return [b.width, b.height, c.width, c.height]; }})()')
            ok(f'  it stands the same way {shown}', shown[:2] == shown[2:])
            ok('  once more changes nothing', h.evaluate(f'(async () => {{ const a = await withoutDetails(state.files[{i}].file); return a !== state.files[{i}].file && a === await withoutDetails(a); }})()'))
        ok('the colors stay', Image.open(io.BytesIO(back(h, 'await withoutDetails(state.files[0].file)'))).info.get('icc_profile') == b'the colors ' * 30)
        ok('odd files do no harm', h.evaluate("""(async () => { const out = []; for (const [b, n] of [[[0xff, 0xd8, 0xff], 'a.jpg'], [[1, 2, 3], 'b.jpg'], [[], 'c.heic'], [[0x89, 80, 78, 71, 0, 0, 0, 0, 255, 255], 'd.png'], [[82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80, 1, 1], 'e.webp'], [Array(5000).fill(0xff), 'f.jpg'], [[0xff, 0xd8, 0xff, 0xe1, 0, 20, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x49, 0x49, 42, 0, 255, 255, 255, 255], 'g.jpg']]) {
          const f = new File([new Uint8Array(b)], n); out.push(await takenAt(f).catch(() => 0), (await surelyClean(f).catch(() => null)) ? 1 : 0); } return out.join(''); })()""")[::2] == '0' * 7)
        ok('  and the next HEIC opens', h.evaluate(f"(async () => {{ const f = new File([new Uint8Array({list(was)})], 'x.heic'); return (await heicJpg(f)).size > 5000; }})()"))

        # Chosen in Settings
        h.evaluate("state.files = []; onHostFilesChanged(); $('set-clean').click(); $('set-jpg').click()")
        ok('both are remembered', h.evaluate("(() => { const s = JSON.stringify(localStorage); return s.includes('cleanPhotos\\\\\":true') && s.includes('photosToJpg\\\\\":true'); })()"))
        h.set_input_files('#file-input', [one, lab.files['turned.jpg'], lab.files['text.png']])
        h.wait_for_function('state.files.length === 3', timeout=20000)
        ok('says what it did: ' + h.inner_text('#toast'), 'Turned into JPG: 1' in h.inner_text('#toast') and 'Hidden details removed: 2' in h.inner_text('#toast'))
        got = [back(h, f'state.files[{i}].file') for i in range(3)]
        ok('all are clean before anyone gets them', h.evaluate('state.files[0].name') == 'IMG_1.jpg' and not any(b'SECRET' in x or b'iPhone' in x for x in got) and not dict(Image.open(io.BytesIO(got[0])).getexif()))
        h.evaluate(f"(async () => {{ const f = new File([new Uint8Array({list(was)})], 'in.heic'); await addFolder('Trip', [{{ path: 'Trip/in.heic', file: f }}, {{ path: 'Trip/a.txt', file: new File(['hi'], 'a.txt') }}]); }})()")
        h.wait_for_function('state.files.length === 4', timeout=20000)
        import zipfile
        with zipfile.ZipFile(io.BytesIO(back(h, 'state.files[3].file'))) as z:
            names = z.namelist()
            ok(f'in a folder too {names}', any(x.endswith('in.jpg') for x in names) and not any(b'iPhone' in z.read(x) for x in names))
        h.evaluate("state.files = []; onHostFilesChanged(); $('set-clean').click(); $('set-jpg').click()")

        # The other device
        h.set_input_files('#file-input', [one, lab.files['turned.jpg']])
        h.wait_for_function('state.files.length === 2 && state.files[0].size > 1000')
        bad = os.path.join(TMP, 'broken.heic')
        open(bad, 'wb').write(was[:600] + bytes(len(was) - 600))
        h.set_input_files('#file-input', bad)
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        r = lab.page('Phone', lab.context('allow', is_mobile=True, has_touch=True))
        r.set_viewport_size({'width': 392, 'height': 800})
        lab.join(h, r)
        r.wait_for_function("document.querySelectorAll('#rx-file-list .has-thumb').length >= 2", timeout=20000)
        r.locator('#rx-file-list .file-icon').first.click()
        r.wait_for_function("(() => { const x = $('preview-body').querySelector('img'); return x && x.naturalWidth === 1600; })()", timeout=30000)
        ok('opens from the other device, before it is picked up: ' + r.inner_text('#preview-note'), r.is_hidden('#btn-save-jpg') and r.is_hidden('#btn-photo-info') and 'other device' in r.inner_text('#preview-note'))
        r.keyboard.press('Escape')
        r.evaluate('Main.onClickPickUpAll()')
        r.wait_for_function("state.rx.files.every((f) => fullBlob(f))", timeout=30000)
        r.locator('#rx-file-list .file-icon').first.click()
        r.wait_for_function("(() => { const x = $('preview-body').querySelector('img'); return x && x.naturalWidth === 1600; })()", timeout=30000)
        r.wait_for_timeout(500)
        r.screenshot(path=WORK + '/details-phone.png')
        wide = r.evaluate("[...document.querySelectorAll('#preview-overlay .setting-info-head > *')].filter((x) => x.offsetWidth).map((x) => x.getBoundingClientRect()).every((x) => x.left >= 0 && x.right <= innerWidth)")
        ok('everything fits on a phone', wide and r.evaluate("$('preview-name').offsetWidth") > 80)
        with r.expect_download() as d:
            r.click('#btn-save-jpg')
        ok('saved as ' + d.value.suggested_filename, d.value.suggested_filename == 'IMG_1.jpg' and Image.open(d.value.path()).format == 'JPEG')
        r.click('#btn-photo-info')
        r.wait_for_selector('#btn-details-clean:visible')
        ok('offers a copy: ' + r.inner_text('#btn-details-clean'), 'copy' in r.inner_text('#btn-details-clean'))
        with r.expect_download() as d:
            r.click('#btn-details-clean')
        ok('  which is clean', d.value.suggested_filename == 'IMG_1.HEIC' and b'iPhone' not in open(d.value.path(), 'rb').read() and r.is_hidden('#details-overlay'))
        r.keyboard.press('Escape')
        r.evaluate("openPreview(state.rx.files.find((f) => f.name === 'broken.heic'))")
        r.wait_for_timeout(1500)
        ok('a broken one says so, or stays closed', r.is_hidden('#preview-overlay') or 'cannot show' in r.inner_text('#preview-note'))
        r.evaluate('closePreview(); 0')
        h.wait_for_function('heic.worker === null', timeout=15000)
        ok('the helper goes when it is not needed', True)
    finish(lab)


main()
