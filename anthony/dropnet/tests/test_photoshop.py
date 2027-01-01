"""Photoshop files. Needs the Python package psd-tools to make them and to check what was saved."""
import io
import logging

import numpy as np
from PIL import Image
from psd_tools import PSDImage
from psd_tools.constants import BlendMode

from common import *

logging.disable(logging.ERROR)
W, H = 300, 200


def block(color, size=(W, H)):
    return Image.new('RGBA', size, color)


def make_psd(name, mode='RGB'):
    """Blue below, a red box, a group with a green box that multiplies, and a yellow layer that is off."""
    os.makedirs(WORK, exist_ok=True)
    p = PSDImage.new(mode, (W, H))
    add = lambda im, n, x=0, y=0, op=255: p.create_pixel_layer(im, name=n, top=y, left=x, opacity=op)
    add(block((40, 80, 200, 255)), 'Blue sea')
    add(block((220, 40, 40, 255), (100, 100)), 'Red box', 20, 20)
    g = p.create_group(name='Things')
    green = add(block((90, 200, 90, 255), (100, 100)), 'Grün 绿', 80, 60)
    green.blend_mode = BlendMode.MULTIPLY
    green.parent.remove(green)
    g.append(green)
    add(block((250, 220, 60, 255), (60, 60)), 'Off', 220, 120).visible = False
    path = os.path.join(WORK, name)
    p.save(path)
    return path


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone')
        state_ = lambda: h.evaluate('fileTools.layers.state()')

        def settle():
            h.wait_for_timeout(120)
            h.wait_for_function('!fileTools.layers.state().drawing', timeout=9000)

        def put(path):
            h.evaluate("if (tool.on) { tool.run++; closeCard('tool-overlay'); leaveTool(); } Main.onClickDrop(); state.files = []; onHostFilesChanged()")
            h.set_input_files('#file-input', path)
            h.wait_for_function('state.files.length === 1')

        def open_(path):
            put(path)
            h.evaluate('openTool(state.files[0])')
            h.wait_for_selector('#ly-canvas', timeout=9000)
            settle()

        def at(x, y):
            return h.evaluate("([x, y]) => [...$('ly-canvas').getContext('2d').getImageData(x, y, 1, 1).data]", [x, y])

        near = lambda a, b, by=4: all(abs(x - y) <= by for x, y in zip(a, b))
        act = lambda a: (h.locator(f'#tool [data-act="{a}"]:visible').first.click(), settle())
        eye = lambda n: (h.locator('.ly-row', has_text=n).locator('.ly-eye').click(), settle())
        name = lambda n: (h.locator('.ly-row', has_text=n).locator('.ly-name').click(), settle())

        def data():
            return bytes(h.evaluate('state.files[0].file.arrayBuffer().then((x) => [...new Uint8Array(x)])'))

        path = make_psd('Poster.psd')
        put(path)
        ok('it is listed as a picture', h.evaluate('state.files[0].category') == 'images')
        h.wait_for_function('!!state.files[0].thumb', timeout=9000)
        ok('  with a small picture', True)
        open_(path)
        s = state_()
        ok('layers and groups: ' + ', '.join(s['doc']['names']), s['doc']['names'] == ['Off', 'Things', 'Grün 绿', 'Red box', 'Blue sea'])
        ok('  the colors are right', near(at(5, 5), (40, 80, 200)) and near(at(40, 40), (220, 40, 40)) and s['same'])
        ok('  also where colors are mixed', near(at(150, 130), (14, 63, 71)) and near(at(100, 80), (78, 31, 14)))
        h.wait_for_function("document.querySelectorAll('.ly-row.has-pic').length >= 4", timeout=5000)
        ok('  every layer has its little picture', True)
        eye('Red box')
        ok('the eye turns a layer off', near(at(40, 40), (40, 80, 200)) and near(at(100, 80), (14, 63, 71)))
        eye('Things')
        ok('  and a whole group', near(at(150, 130), (40, 80, 200)))
        act('undo')
        act('undo')
        ok('undo brings them back', near(at(40, 40), (220, 40, 40)) and state_()['same'])
        eye('Off')
        ok('a layer that was off can be seen', near(at(240, 140), (250, 220, 60)))
        name('Red box')
        h.evaluate("(() => { const r = $('ly-thick'); r.value = 50; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()")
        settle()
        ok('half see-through', near(at(30, 30), (130, 60, 120)))
        act('only')
        ok('only this one', at(5, 5)[3] == 0 and near(at(30, 30), (220, 40, 40, 128)) and state_()['alone'])
        act('only')
        ok('  and all again', near(at(30, 30), (130, 60, 120)) and not state_()['alone'])
        h.locator('[data-fold]').click()
        ok('a group can be closed', h.locator('.ly-row').count() == 4)
        h.dl.clear()
        act('out')
        h.wait_for_timeout(600)
        im = Image.open(h.dl[0].path()) if h.dl else None
        ok(f'a layer is saved as a picture: {h.dl and h.dl[0].suggested_filename} {im and im.size}', im is not None and im.size == (100, 100) and im.getpixel((5, 5)) == (220, 40, 40, 255))

        h.locator('.tl-main-btn').click()
        h.wait_for_function('!tool.on', timeout=9000)
        p = PSDImage.open(io.BytesIO(data()))
        by = {x.name: x for x in p.descendants()}
        ok('saved: the layers are all there', len(by) == 5 and by['Off'].visible and abs(by['Red box'].opacity - 128) <= 1 and by['Grün 绿'].parent.name == 'Things')
        flat = np.asarray(p.topil().convert('RGB'))
        ok('  with the new picture for other programs', near(flat[30, 30], (130, 60, 120)) and near(flat[140, 240], (250, 220, 60)))
        ok('  another reader puts the layers together the same way', np.abs(np.asarray(p.composite(force=True).convert('RGB')).astype(int) - flat).max() <= 4)
        h.evaluate('openTool(state.files[0])')
        h.wait_for_selector('#ly-canvas', timeout=9000)
        settle()
        ok('  it opens again', near(at(30, 30), (130, 60, 120)) and state_()['same'])

        for as_, kind in (('png', 'PNG'), ('jpg', 'JPEG')):
            open_(path)
            h.evaluate('(x) => changeToolSetting("as", x)', as_)
            eye('Blue sea')
            h.locator('.tl-main-btn').click()
            h.wait_for_function('!tool.on', timeout=9000)
            im = Image.open(io.BytesIO(data()))
            ok(f'saved as {as_}: {h.evaluate("state.files[0].name")}', im.format == kind and im.size == (W, H) and near(im.convert('RGB').getpixel((30, 30)), (220, 40, 40)) and (im.mode == 'RGBA' and im.getpixel((290, 10))[3] == 0 or near(im.convert('RGB').getpixel((290, 10)), (255, 255, 255))))
        open_(path)
        h.evaluate('changeToolSetting("as", "psd")')

        h.evaluate("closeTool()")
        h.evaluate("openTool(state.files[0], 'photo')")
        h.wait_for_selector('#tl-canvas', timeout=9000)
        ok('the photo editor opens it too', near(h.evaluate("[...$('tl-canvas').getContext('2d').getImageData(2, 2, 1, 1).data]"), (40, 80, 200)))
        put(path)
        h.evaluate('shareAsJpg(state.files[0])')
        h.wait_for_function("state.files[0].name.endsWith('.jpg')", timeout=9000)
        ok('turned into a JPG', near(Image.open(io.BytesIO(data())).getpixel((5, 5)), (40, 80, 200)))

        bad = os.path.join(WORK, 'Broken.psd')
        open(bad, 'wb').write(open(path, 'rb').read()[:30])
        put(bad)
        h.evaluate('openTool(state.files[0])')
        h.wait_for_function('!toolOpen()', timeout=9000)
        ok('a broken one says so: ' + h.inner_text('#toast').strip(), 'cannot be opened' in h.inner_text('#toast'))

        for w, t in ((360, 640), (740, 360), (1280, 800)):
            h.set_viewport_size({'width': w, 'height': t})
            open_(path)
            ok(f'{w}x{t}: everything fits', h.evaluate("document.documentElement.scrollWidth <= innerWidth && $('ly-canvas').clientHeight > 80 && $('ly-list').clientHeight > 50 && [...document.querySelectorAll('#tool button')].filter((x) => x.offsetParent && !x.closest('.ly-list, .tl-side')).every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })"))
    finish(lab)


main()
