"""Crop and rotate a photo, trim a video, and what the others in the room get."""
import io
import subprocess
import tempfile

from PIL import Image

from common import *

TMP = tempfile.mkdtemp()
COLORS = [(220, 30, 30), (30, 170, 60), (40, 80, 220), (240, 200, 30)]


def photo(name, w=800, h=600, turned=False, kind='JPEG', clear=False):
    """Four colors: red, green / blue, yellow. With the place where it was taken in it."""
    img = Image.new('RGBA' if clear else 'RGB', (w, h), (0, 0, 0, 0) if clear else 0)
    for i, c in enumerate(COLORS):
        if not (clear and i == 3):
            img.paste(c, (i % 2 * w // 2, i // 2 * h // 2, (i % 2 + 1) * w // 2, (i // 2 + 1) * h // 2))
    exif = Image.Exif()
    exif[0x010e] = 'SECRET-PLACE'
    if turned:
        exif[0x0112] = 6
    path = os.path.join(TMP, name)
    img.save(path, kind, exif=exif, **({'quality': 95} if kind == 'JPEG' else {}))
    return path


def video(name, *more, seconds=12):
    path = os.path.join(TMP, name)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'testsrc2=size=320x180:rate=30:duration={seconds}', '-f', 'lavfi', '-i', f'sine=frequency=440:duration={seconds}',
                    '-c:v', 'libx264', '-g', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-metadata', 'location=+37.8136+144.9631/', *more, path], check=True)
    return path


def near(a, b):
    return all(abs(x - y) < 40 for x, y in zip(a, b))


def corners(img):
    img = img.convert('RGB')
    w, h = img.size
    return [img.getpixel((int(w * x), int(h * y))) for y in (0.1, 0.9) for x in (0.1, 0.9)]


def file_of(g, i=0, lst='state.files'):
    return bytes(g.evaluate(f'(async () => Array.from(new Uint8Array(await {lst}[{i}].file.arrayBuffer())))()'))


def edit(g, lst, name, what):
    row = g.locator(f'{lst} .file-row', has_text=name)
    if row.locator('.file-more').get_attribute('aria-expanded') != 'true':
        row.locator('.file-more').click()
    row.get_by_role('button', name=what).click()


def frames(path, *more):
    out = subprocess.run(['ffmpeg', '-v', 'error', *more, '-i', path, '-map', '0:v', '-f', 'framemd5', '-'], capture_output=True, text=True)
    return [x.split(',')[-1].strip() for x in out.stdout.splitlines() if not x.startswith('#')], out.stderr


def main():
    with Lab() as lab:
        ok = lab.check
        first = photo('pic.jpg')
        first_data = open(first, 'rb').read()
        turned = photo('turned.jpg', turned=True)
        shown = Image.open(turned).copy()
        h = lab.host([first, turned, photo('clear.png', kind='PNG', clear=True), video('film.mp4')], name='PC')
        r = lab.page('Phone')
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 4')
        old = h.evaluate('state.files[0].uid')

        # Photo
        edit(h, '#drop-file-list', 'pic.jpg', 'Crop and rotate')
        h.wait_for_selector('#crop-overlay.open')
        h.wait_for_timeout(400)
        ok('the photo opens', h.inner_text('#crop-size') == '800 \u00d7 600')
        h.click('#btn-crop-save')
        ok('nothing changed: the same file', h.evaluate('state.files[0].uid') == old and h.is_hidden('#crop-overlay'))
        edit(h, '#drop-file-list', 'pic.jpg', 'Crop and rotate')
        h.wait_for_selector('#crop-overlay.open')
        h.wait_for_timeout(400)
        b = h.locator('#crop-stage').bounding_box()
        h.mouse.move(b['x'] + b['width'] - 12, b['y'] + b['height'] - 12)
        h.mouse.down()
        h.mouse.move(b['x'] + b['width'] / 2 - 12, b['y'] + b['height'] / 2 - 12, steps=6)
        h.mouse.up()
        size = [int(x) for x in h.inner_text('#crop-size').split(' \u00d7 ')]
        ok('a corner can be dragged', abs(size[0] - 400) < 8 and abs(size[1] - 300) < 8)
        h.mouse.move(b['x'] + b['width'] * 0.25, b['y'] + b['height'] * 0.25)
        h.mouse.down()
        h.mouse.move(b['x'] + b['width'] * 2, b['y'] + b['height'] * 0.25, steps=5)
        h.mouse.up()
        ok('  and the box moved, but not off the photo', h.evaluate('Math.abs(crop.box.x + crop.box.w - 1) < 0.001 && crop.box.y < 0.02'))
        h.click('#btn-crop-save')
        h.wait_for_function('(u) => state.files[0].uid !== u', arg=old)
        data = file_of(h)
        img = Image.open(io.BytesIO(data))
        ok('only that part is left', img.format == 'JPEG' and abs(img.width - 400) < 8 and all(near(x, COLORS[1]) for x in corners(img)[:1]))
        ok('  and the place is gone from it', b'SECRET' not in data and b'SECRET' in first_data)
        ok('  it keeps its name and spot', h.evaluate("state.files[0].name") == 'pic.jpg' and h.locator('#drop-file-list .file-row').first.locator('.file-name').inner_text() == 'pic.jpg')
        r.wait_for_function('(s) => state.rx.files.some((f) => f.name === "pic.jpg" && f.size === s)', arg=len(data))
        r.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'pic.jpg').uid)")
        r.wait_for_function('state.rx.saves.size === 1')
        ok('the phone gets the new one', bytes(r.evaluate('(async () => Array.from(new Uint8Array(await [...state.rx.saves.values()][0].blob.arrayBuffer())))()')) == data)
        r.evaluate("(u) => state.rx.conn.send({ t: 'get', uid: u })", old)
        r.wait_for_timeout(500)
        ok('  and can no longer ask for the old one', r.evaluate('!state.rx.active'))

        # Turned by the camera, and by us
        edit(h, '#drop-file-list', 'turned.jpg', 'Crop and rotate')
        h.wait_for_selector('#crop-overlay.open')
        ok('a photo that the camera turned is upright', h.inner_text('#crop-size') == '600 \u00d7 800')
        shown = shown.transpose(Image.Transpose.ROTATE_270)
        h.get_by_role('button', name='Rotate', exact=True).click()
        h.get_by_role('button', name='Flip', exact=True).click()
        h.get_by_role('button', name='Rotate', exact=True).click()
        h.click('#btn-crop-save')
        h.wait_for_function('!!state.files[1].before')
        want = shown.transpose(Image.Transpose.ROTATE_270).transpose(Image.Transpose.FLIP_LEFT_RIGHT).transpose(Image.Transpose.ROTATE_270)
        img = Image.open(io.BytesIO(file_of(h, 1)))
        ok('rotate, flip, rotate: as it was shown', img.size == want.size and all(near(x, y) for x, y in zip(corners(img), corners(want))))
        edit(h, '#drop-file-list', 'clear.png', 'Crop and rotate')
        h.wait_for_selector('#crop-overlay.open')
        h.get_by_role('button', name='Square').click()
        h.focus('#crop-box')
        h.keyboard.press('Shift+ArrowRight')
        h.keyboard.press('Shift+ArrowRight')
        h.click('#btn-crop-save')
        h.wait_for_function('!!state.files[2].before')
        img = Image.open(io.BytesIO(file_of(h, 2)))
        ok('square, moved with the keys, still see-through', img.format == 'PNG' and img.size == (600, 600) and img.getpixel((590, 590))[3] == 0 and near(img.getpixel((590, 10)), COLORS[1]))
        edit(h, '#drop-file-list', 'pic.jpg', 'Back to the original')
        h.wait_for_function('!state.files[0].before')
        ok('back to the original', file_of(h) == first_data)

        # Video
        edit(h, '#drop-file-list', 'film.mp4', 'Trim video')
        h.wait_for_selector('#trim-overlay.open')
        h.wait_for_function("$('trim-video').readyState >= 2 && $('trim-strip').width > 10", timeout=15000)
        ok('the whole video, so nothing to save yet', h.is_disabled('#btn-trim-save') and '0:12.0' in h.inner_text('#trim-times'))
        h.evaluate("onTrim('from', 4.3); onTrim('to', 7.5)")
        ok('the start jumps to a point where it can be cut', h.inner_text('#trim-times') == '0:04.0 \u2013 0:07.5')
        h.focus('#trim-from')
        h.keyboard.press('ArrowRight')
        ok('  the arrow keys go to the next one', h.inner_text('#trim-times') == '0:05.0 \u2013 0:07.5')
        h.click('#btn-trim-play')
        h.wait_for_function("$('trim-video').currentTime > 5.4")
        h.wait_for_function("$('trim-video').paused", timeout=9000)
        ok('  it plays only that part', h.evaluate("Math.abs($('trim-video').currentTime - 5) < 0.2"))
        h.wait_for_timeout(200)
        guess = h.inner_text('#trim-size')
        h.click('#btn-trim-save')
        h.wait_for_function('!!state.files[3].before', timeout=15000)
        data = file_of(h, 3)
        cut = os.path.join(TMP, 'cut.mp4')
        open(cut, 'wb').write(data)
        whole, _ = frames(os.path.join(TMP, 'film.mp4'))
        part, wrong = frames(cut)
        ok('every picture is the same as in the original', part == whole[150:150 + len(part)] and 74 <= len(part) <= 76 and not wrong)
        ok('  the rest and the place are gone', b'loci' not in data and b'loci' in open(os.path.join(TMP, 'film.mp4'), 'rb').read() and len(data) < 0.35 * os.path.getsize(os.path.join(TMP, 'film.mp4')))
        ok('  as large as it said', guess.startswith('0:02.5') and abs(float(guess.split()[-2]) * 1024 - len(data)) < 9000)
        r.wait_for_function('(s) => state.rx.files.some((f) => f.name === "film.mp4" && f.size === s)', arg=len(data))
        r.evaluate("Main.onSaveFile(state.rx.files.find((f) => f.name === 'film.mp4').uid)")
        r.wait_for_function('state.rx.saves.size === 2')
        plays = r.evaluate("(async () => { const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL([...state.rx.saves.values()][1].blob); await v.play(); await new Promise((d) => { v.onended = d; }); return [v.duration, v.currentTime]; })()")
        ok('  the phone plays it to the end', abs(plays[0] - 2.5) < 0.1 and abs(plays[1] - 2.5) < 0.1)

        mov = video('phone.mov', seconds=6)
        h.set_input_files('#file-input', mov)
        h.wait_for_function('state.files.length === 5')
        h.evaluate("(async () => { const e = state.files[4]; const i = await readIndex(e.file); swapShare(e, new File([trimmed(i, startPoints(i)[2], 4)], 'x.mov', { type: 'video/quicktime' })); })()")
        h.wait_for_function('!!state.files[4].before')
        ok('an iPhone kind of video: its place is gone too', b'+37.8136' in open(mov, 'rb').read() and b'+37.8136' not in file_of(h, 4) and b'\xa9xyz' not in file_of(h, 4))

        # Kinds that cannot be cut
        odd = os.path.join(TMP, 'odd.mp4')
        with open(odd, 'wb') as f:
            f.write(b'\0\0\0\x18ftypnonsense' + b'\xff' * 400)
        h.set_input_files('#file-input', [video('live.mp4', '-movflags', 'frag_keyframe+empty_moov', seconds=3), odd])
        for name in ('live.mp4', 'odd.mp4'):
            h.evaluate("$('toast').hidden = true")
            edit(h, '#drop-file-list', name, 'Trim video')
            h.wait_for_function("!$('toast').hidden && $('toast').textContent.includes('cannot be trimmed')")
            ok(f'{name}: says that it cannot', h.is_hidden('#trim-overlay'))

        # A guest
        r.set_input_files('#file-input', [photo('mine.jpg')])
        h.wait_for_function('state.guestFiles.length === 1')
        was = h.evaluate('state.guestFiles[0].size')
        edit(r, '#rx-file-list', 'mine.jpg', 'Crop and rotate')
        r.wait_for_selector('#crop-overlay.open')
        r.get_by_role('button', name='16:9').click()
        r.click('#btn-crop-save')
        h.wait_for_function('(s) => state.guestFiles.length === 1 && state.guestFiles[0].size !== s', arg=was)
        ok('a guest can do it too', Image.open(io.BytesIO(file_of(r, 0, 'state.offers'))).size == (800, 450))
        edit(r, '#rx-file-list', 'mine.jpg', 'Crop and rotate')
        r.wait_for_selector('#crop-overlay.open')
        r.keyboard.press('Escape')
        ok('Escape closes it', r.is_hidden('#crop-overlay') and r.evaluate('crop.source === null'))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
