"""TIFF pictures, scans and faxes. Needs the Python package Pillow, and tifffile for the unusual kinds."""
import io

import numpy as np
import tifffile
from PIL import Image, ImageDraw

from common import *

W, H = 203, 151


def pictures():
    color = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(color)
    for y in range(H):
        d.line((0, y, W, y), fill=(y, 255 - y, y * 3 % 256))
    d.ellipse((30, 30, 120, 120), fill=(250, 40, 60))
    black = Image.new('1', (W, H), 1)
    d = ImageDraw.Draw(black)
    d.ellipse((30, 30, 120, 120), fill=0)
    d.text((10, 10), 'Fax 123 hello', fill=0)
    d.line((0, H - 1, W - 1, 3), fill=0)
    return color, black, color.convert('L')


READ = """async ([file, page]) => {
  const photo = await oddPhoto(file, 0, true, page);
  const c = document.createElement('canvas');
  [c.width, c.height] = [photo.width, photo.height];
  c.getContext('2d').drawImage(photo, 0, 0);
  return [c.width, c.height, [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data]];
}"""


def main():
    os.makedirs(WORK, exist_ok=True)
    color, black, gray = pictures()
    a = np.asarray(color)
    at = lambda n: os.path.join(WORK, n)
    want = []                                 # (file, picture, how far off it may be)
    for how in (None, 'tiff_lzw', 'tiff_adobe_deflate', 'packbits', 'jpeg'):
        color.save(at(f'Color {how}.tif'), compression=how)
        want.append((f'Color {how}.tif', color, 2 if how == 'jpeg' else 0.1))
    for how in ('tiff_ccitt', 'group3', 'group4', 'tiff_lzw'):
        black.save(at(f'Black {how}.tiff'), compression=how)
        want.append((f'Black {how}.tiff', black.convert('RGB'), 0))
    gray.save(at('Gray.TIF'), compression='tiff_lzw')
    want.append(('Gray.TIF', gray.convert('RGB'), 0))
    few = color.quantize(40)
    few.save(at('Few colors.tif'))
    want.append(('Few colors.tif', few.convert('RGB'), 0))
    color.transpose(Image.Transpose.ROTATE_90).save(at('Turned.tif'), tiffinfo={274: 6})
    want.append(('Turned.tif', color, 0))
    tifffile.imwrite(at('Deep.tif'), a.astype(np.uint16) * 257, photometric='rgb', compression='zlib', predictor=True)
    tifffile.imwrite(at('Tiles.tif'), np.moveaxis(a, 2, 0), photometric='rgb', planarconfig='separate', tile=(64, 64), compression='zlib', predictor=True)
    tifffile.imwrite(at('Big.tif'), a, photometric='rgb', bigtiff=True, byteorder='>')
    tifffile.imwrite(at('Light.tif'), (a / 255).astype(np.float32), photometric='rgb')
    want += [(n, color, 0.1) for n in ('Deep.tif', 'Tiles.tif', 'Big.tif', 'Light.tif')]
    color.save(at('Three.tif'), save_all=True, append_images=[black.convert('RGB'), gray.convert('RGB')], compression='tiff_lzw', tiffinfo={271: 'Scanco', 306: '2026:03:04 05:06:07'})

    with Lab() as lab:
        ok = lab.check
        h = lab.page('Host')
        h.evaluate("() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'zz'; document.body.append(i); }")

        def off(name, pic, page=0):
            h.set_input_files('#zz', at(name))
            w, t, data = h.evaluate('async (page) => (' + READ + ")([$('zz').files[0], page])", page)
            return 999 if (w, t) != pic.size else float(np.abs(np.array(data).reshape(t, w, 4)[..., :3] - np.asarray(pic).astype(int)).mean())
        for name, pic, most in want:
            far = off(name, pic)
            ok(f'{name} looks right ({far:.2f})', far <= most)
        ok('Every page of a file can be opened', off('Three.tif', black.convert('RGB'), 1) == 0 and off('Three.tif', gray.convert('RGB'), 2) == 0)

        open(at('Broken.tif'), 'wb').write(b'II*\0\x08\0\0\0' + b'\xff' * 400)
        half = open(at('Color tiff_lzw.tif'), 'rb').read()
        open(at('Half.tif'), 'wb').write(half[:len(half) // 2])
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [at('Three.tif'), at('Broken.tif'), at('Half.tif')])
        h.wait_for_function('!!state.files[0].thumb', timeout=9000)
        ok('It has a small picture and counts as a photo', h.evaluate("state.files[0].category === 'images'"))
        h.evaluate('openPreview(state.files[0])')
        h.wait_for_function("$('preview-note').textContent.includes('Page 1 of 3')", timeout=9000)
        ok('It opens and says that there are more pages', h.evaluate("$('preview-body').querySelector('img').naturalWidth") == W)
        h.evaluate('closePreview()')
        ok('A damaged one does no harm', h.evaluate("openPhoto(state.files[1].file, 'Broken.tif').then((x) => x === null)"))
        ok('Its details can be read', h.evaluate("exifOf(state.files[0].file).then((x) => tagsIn(x)[271].value)") == 'Scanco')
        h.evaluate("shareAsJpg(state.files[0])")
        h.wait_for_function("/jpe?g$/.test(state.files[0].name)", timeout=9000)
        ok('It can become a JPG', h.evaluate("createImageBitmap(state.files[0].file).then((x) => x.width)") == W)

        h.evaluate('state.files = []; onHostFilesChanged()')
        h.set_input_files('#file-input', at('Color None.tif'))
        h.evaluate("openTool(state.files[0], 'photo')")
        h.wait_for_function("tool.on && tool.id === 'photo'", timeout=9000)
        h.wait_for_timeout(600)
        h.evaluate("tool.on.save().then((x) => { window.made = x; })")
        h.wait_for_function('!!window.made', timeout=9000)
        ok('It can be edited', h.evaluate('/^image\\/(jpeg|png)$/.test(made.type) && made.size > 500'))
        h.evaluate('closeTool()')

        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        g = lab.page('Guest')
        lab.join(h, g)
        g.wait_for_function('state.rx.files.length === 1', timeout=9000)
        g.evaluate('openPreview(state.rx.files[0])')
        g.wait_for_function(f"(() => {{ const i = $('preview-body').querySelector('img'); return i && i.naturalWidth === {W}; }})()", timeout=15000)
        ok('Others see it before they pick it up', True)
    finish(lab)


main()
