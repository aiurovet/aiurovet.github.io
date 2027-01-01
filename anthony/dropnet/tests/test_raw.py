"""Camera photos (RAW). Small ones are made here; with REAL_RAW=folder it also tries every photo in that folder."""
import glob
import io
import struct

import numpy as np
from PIL import Image

from common import *

COLORS = [(200, 60, 50), (60, 170, 70), (50, 80, 200), (230, 230, 225)]


def picture(w=800, h=600):
    """Four colors, one in each corner."""
    im = Image.new('RGB', (w, h))
    for i, c in enumerate(COLORS):
        im.paste(c, (i % 2 * w // 2, i // 2 * h // 2, (i % 2 + 1) * w // 2, (i // 2 + 1) * h // 2))
    return im


def tiff(tags, tail=b''):
    """A little-endian list of numbers, as in the files of a camera. `tail`: what T('tail') points at."""
    size = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 10: 8}
    at = 8 + 2 + len(tags) * 12 + 4
    more = b''
    sheet = {k: v for k, v in tags.items()}
    total = at + sum((len(d) + 1) // 2 * 2 for d in (pack(*v) for v in sheet.values()) if len(d) > 4)
    out = b'II*\0' + struct.pack('<IH', 8, len(tags))
    for k in sorted(sheet):
        kind, values = sheet[k]
        if values == 'tail':
            values = [total]
        d = pack(kind, values)
        n = len(d) // size[kind]
        if len(d) > 4:
            out += struct.pack('<HHII', k, kind, n, at + len(more))
            more += d + b'\0' * (len(d) % 2)
        else:
            out += struct.pack('<HHI', k, kind, n) + d.ljust(4, b'\0')
    return out + b'\0\0\0\0' + more + tail


def pack(kind, values):
    if kind == 2:
        return values.encode() + b'\0'
    if values == 'tail':
        values = [0]
    if kind in (5, 10):
        return b''.join(struct.pack('<iI', round(x * 10000), 10000) for x in values)
    return struct.pack('<' + {1: 'B', 3: 'H', 4: 'I'}[kind] * len(values), *values)


ABOUT = {0x010f: (2, 'Testcam'), 0x0110: (2, 'Testcam X1'), 0x0132: (2, '2026:03:04 05:06:07')}


def camera_file(name, way):
    """Like the files of most cameras: a finished JPG inside, and only the outside knows which way is up."""
    b = io.BytesIO()
    picture().save(b, 'JPEG', quality=92)
    path = os.path.join(WORK, name)
    open(path, 'wb').write(tiff({**ABOUT, 0x0112: (3, [way])}, b'\0' * 50 + b.getvalue() + b'\0' * 300))
    return path, b.getvalue()


def phone_file(name, way=1):
    """Like a DNG of a phone: only what the sensor saw, red, green, green and blue in turns."""
    w, h = 640, 480
    light = (np.asarray(picture(w, h)) / 255.0) ** 2.2
    see = np.zeros((h, w))
    gains = (0.5, 1.0, 0.7)                 # this sensor sees less red and blue
    for y, x, c in ((0, 0, 0), (0, 1, 1), (1, 0, 1), (1, 1, 2)):
        see[y::2, x::2] = light[y::2, x::2, c] * gains[c]
    raw = np.clip(see * (4000 - 64) + 64, 0, 4095).astype('<u2')
    xyz = [3.2406, -1.5372, -0.4986, -0.9689, 1.8758, 0.0415, 0.0557, -0.2040, 1.0570]
    matrix = [x * gains[i // 3] for i, x in enumerate(xyz)]
    tags = {**ABOUT, 0x0112: (3, [way]), 254: (4, [0]), 256: (4, [w]), 257: (4, [h]), 258: (3, [16]), 259: (3, [1]), 262: (3, [32803]), 273: (4, 'tail'), 277: (3, [1]), 278: (4, [h]), 279: (4, [w * h * 2]),
            33421: (3, [2, 2]), 33422: (1, [0, 1, 1, 2]), 0xc612: (1, [1, 4, 0, 0]), 0xc61a: (5, [64]), 0xc61d: (4, [4000]), 0xc621: (10, matrix), 0xc628: (5, list(gains))}
    path = os.path.join(WORK, name)
    open(path, 'wb').write(tiff(tags, raw.tobytes()))
    return path


def main():
    os.makedirs(WORK, exist_ok=True)
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone')

        def put(path):
            h.evaluate("if (tool.on) { tool.run++; closeCard('tool-overlay'); leaveTool(); } closePreview(); Main.onClickDrop(); state.files = []; onHostFilesChanged(); $('toast').textContent = ''")
            h.set_input_files('#file-input', path)
            h.wait_for_function('state.files.length === 1')

        def data():
            return bytes(h.evaluate('state.files[0].file.arrayBuffer().then((x) => [...new Uint8Array(x)])'))

        near = lambda a, b, by=14: all(abs(int(x) - y) <= by for x, y in zip(a, b))
        corners = lambda im: [im.convert('RGB').getpixel((im.width * (1 + 2 * (i % 2)) // 4, im.height * (1 + 2 * (i // 2)) // 4)) for i in range(4)]

        path, inside = camera_file('IMG_1.CR2', 6)
        put(path)
        h.wait_for_function('!!state.files[0].thumb', timeout=9000)
        size = h.evaluate("(async () => { const x = new Image(); x.src = state.files[0].thumb; await x.decode(); return [x.width, x.height]; })()")
        ok(f'a camera photo gets a small picture, the right way up: {size}', size[1] > size[0] and h.evaluate('state.files[0].category') == 'images')
        h.evaluate('openPreview(state.files[0])')
        h.wait_for_function("document.querySelector('#preview-body img') && document.querySelector('#preview-body img').naturalHeight === 800", timeout=9000)
        ok('  it opens in full', not h.is_visible('#preview-note'))
        h.evaluate('openDetails(state.files[0])')
        h.wait_for_function("$('details-list').textContent.includes('600')", timeout=9000)
        words = h.inner_text('#details-list')
        ok('  which camera and when', 'Testcam X1' in words and '2026' in words and not h.is_visible('#btn-details-clean'))
        h.evaluate('closeDetails(); closePreview()')
        taken = h.evaluate('new Date(state.files[0].taken).getMonth()')
        ok('  the date of the photo is known', taken == 2)
        h.evaluate('shareAsJpg(state.files[0])')
        h.wait_for_function("state.files[0].name === 'IMG_1.jpg'", timeout=9000)
        jpg = data()
        im = Image.open(io.BytesIO(jpg))
        ok('turned into a JPG without touching the picture', jpg.endswith(inside[2:]) and im.getexif().get(0x0112) == 6 and im.getexif().get(0x0110) == 'Testcam X1')
        h.evaluate('swapShare(state.files[0], state.files[0].before, true)')
        ok('  and back', h.evaluate('state.files[0].name') == 'IMG_1.CR2' and data() == open(path, 'rb').read())
        h.evaluate("openTool(state.files[0], 'photo')")
        h.wait_for_selector('#tl-canvas', timeout=9000)
        h.locator('[data-filter="1"]').click()
        h.locator('.tl-main-btn').click()
        h.wait_for_function('!tool.on', timeout=9000)
        im = Image.open(io.BytesIO(data()))
        r, g, b = im.convert('RGB').getpixel((9, 9))
        ok(f'the editor saves it as {h.evaluate("state.files[0].name")}', im.format == 'JPEG' and im.size == (600, 800) and abs(r - g) < 4 and abs(g - b) < 4)

        for way, size in ((1, (640, 480)), (6, (480, 640))):
            put(phone_file(f'phone {way}.dng', way))
            h.evaluate('shareAsJpg(state.files[0])')
            h.wait_for_function("state.files[0].name.endsWith('.jpg')", timeout=9000)
            im = Image.open(io.BytesIO(data()))
            got = corners(im)
            want = COLORS if way == 1 else [COLORS[2], COLORS[0], COLORS[3], COLORS[1]]
            good = all(np.argmax(a) == np.argmax(b) or min(b) > 200 and min(a) > 200 for a, b in zip(got, want))
            ok(f'a photo made of what the sensor saw: {im.size} {got}', im.size == size and good and max(got[3 if way == 1 else 2]) - min(got[3 if way == 1 else 2]) < 14)
        ok('  with its details', im.getexif().get(0x0110) == 'Testcam X1' and im.getexif().get(0x0112, 1) == 1)

        bad = os.path.join(WORK, 'bad.nef')
        open(bad, 'wb').write(b'II*\0' + bytes(range(256)) * 40)
        put(bad)
        h.evaluate('shareAsJpg(state.files[0])')
        h.wait_for_function("$('toast').textContent.includes('cannot be opened')", timeout=9000)
        ok('one without a photo says so', h.evaluate('state.files[0].name') == 'bad.nef')

        for real in sorted(glob.glob(os.path.join(os.environ.get('REAL_RAW', '/none'), '**', '*.*'), recursive=True)):
            if not h.evaluate('(n) => RAW_ENDS.test(n)', real):
                continue
            put(real)
            try:
                h.evaluate('shareAsJpg(state.files[0])')
                h.wait_for_function("state.files[0].name.endsWith('.jpg') || $('toast').textContent.includes('cannot be')", timeout=20000)
                said = h.evaluate("state.files[0].name.endsWith('.jpg')")
                start = bytes(h.evaluate('state.files[0].file.slice(0, 200000).arrayBuffer().then((x) => [...new Uint8Array(x)])'))
                im = Image.open(io.BytesIO(start)) if said else None
                print('   real:', os.path.basename(real), im and (im.size, im.getexif().get(0x0110)), flush=True)
            except Exception as err:
                ok(f'{real}: {err}', False)

        # A guest sees it before picking it up, and gets the very same file
        put(path)
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        g = lab.page('Guest')
        lab.join(h, g)
        g.wait_for_function('state.rx.files.length === 1', timeout=9000)
        g.wait_for_function('!!thumbOf(state.rx.files[0])', timeout=9000)
        ok('a guest sees the small picture', True)
    finish(lab)


main()
