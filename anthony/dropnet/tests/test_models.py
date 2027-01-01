"""3D models. Needs the Python package trimesh to check what was saved."""
import io
import json
import struct
import zipfile

import numpy as np
import trimesh
from PIL import Image

from common import *


def box():
    b = trimesh.creation.box((40, 30, 20))
    b.apply_translation((100, 0, 10))
    return b


def models():
    """The same box in every kind of file, 40 wide, 30 deep and 20 high."""
    os.makedirs(WORK, exist_ok=True)
    at = lambda n: os.path.join(WORK, n)
    box().export(at('Box.stl'))
    open(at('Text.stl'), 'w').write(trimesh.exchange.stl.export_stl_ascii(box()))
    box().export(at('Box.3mf'))
    up = box()
    up.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, (1, 0, 0)))
    up.export(at('Box.obj')) # y is up in these
    up.apply_scale(0.001)
    up.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=[255, 0, 0, 255]))
    up.export(at('Box.glb'))
    d = up.export(file_type='gltf')
    g = json.loads(d['model.gltf'])
    import base64
    for b in g['buffers']:
        b['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(d[b['uri']]).decode()
    open(at('Box.gltf'), 'w').write(json.dumps(g))
    for b in g['buffers']:
        b['uri'] = 'other.bin'
    open(at('Parts.gltf'), 'w').write(json.dumps(g))
    open(at('Broken.glb'), 'wb').write(b'glTF' + struct.pack('<II', 2, 12))
    open(at('Broken.stl'), 'wb').write(b'solid nothing here')
    return [at(x) for x in ('Box.stl', 'Text.stl', 'Box.obj', 'Box.3mf', 'Box.glb', 'Box.gltf')]


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Phone')
        files = models()
        state_ = lambda: h.evaluate('fileTools.model.state()')
        quiet = lambda ms=250: h.wait_for_timeout(ms)
        act = lambda a: h.locator(f'#tool [data-act="{a}"]:visible').first.click()

        def put(path):
            h.evaluate("if (tool.on) { tool.run++; closeCard('tool-overlay'); leaveTool(); } Main.onClickDrop(); state.files = []; onHostFilesChanged()")
            h.set_input_files('#file-input', path)
            h.wait_for_function('state.files.length === 1')
            h.evaluate('openTool(state.files[0])')

        def open_(path):
            put(path)
            h.wait_for_selector('#md-canvas', timeout=9000)
            quiet(400)

        def look():
            """What the canvas shows, as a picture."""
            return np.asarray(Image.open(io.BytesIO(h.locator('#md-canvas').screenshot())).convert('RGB')).astype(int)

        def saved():
            h.locator('.tl-main-btn').click()
            h.wait_for_function('!tool.on', timeout=9000)
            data = bytes(h.evaluate('state.files[0].file.arrayBuffer().then((x) => [...new Uint8Array(x)])'))
            kind = h.evaluate('state.files[0].name').split('.')[-1].lower()
            m = trimesh.load(io.BytesIO(data), file_type=kind)
            return data, kind, m.to_geometry() if isinstance(m, trimesh.Scene) else m

        for path in files:
            name = os.path.basename(path)
            kind = name.split('.')[-1]
            k = 0.001 if kind in ('glb', 'gltf') else 1
            open_(path)
            s = state_()
            text = h.inner_text('#md-box')
            a = look()
            seen = (np.abs(a - a[3, 3]).sum(axis=2) > 90).mean()
            ok(f'{name}: {text}, {s["many"]} triangles, seen on {seen:.0%}', text.startswith('40 × 30 × 20') and s['many'] == 12 and s['error'] == 0 and 0.03 < seen < 0.8)
            act('over')
            quiet()
            over = h.inner_text('#md-box')
            h.evaluate("(() => { const r = $('md-size'); r.value = 200; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()")
            quiet()
            twice = h.inner_text('#md-box')
            data, kind, m = saved()
            want = np.array([80, 40, 60]) * k if kind not in ('glb', 'gltf', 'obj') else np.array([80, 60, 40]) * k
            ok(f'  tipped over {over}, twice as large {twice}, saved as {np.round(m.extents, 4).tolist()}', over.startswith('40 × 20 × 30') and twice.startswith('80 × 40 × 60') and np.allclose(m.extents, want, atol=k * 0.01) and len(m.faces) == 12)
            ok('  still whole, and not inside out', m.is_watertight or kind in ('glb', 'gltf') and abs(abs(m.volume) - 192000 * k ** 3) < k ** 3) if kind in ('glb', 'gltf') else ok('  still whole, and not inside out', m.is_watertight and abs(m.volume - 192000) < 5)
            h.evaluate('openTool(state.files[0])')
            h.wait_for_selector('#md-canvas', timeout=9000)
            quiet(300)
            ok('  it opens again', h.inner_text('#md-box').startswith('80 × 40 × 60'))

        open_(files[4])
        a = look()
        r = a[a.shape[0] // 2, a.shape[1] // 2]
        ok(f'the color of the file: {r.tolist()}', r[0] > 120 and r[1] < 90)
        h.locator('[data-paint="6"]').click()
        quiet()
        b = look()
        r = b[b.shape[0] // 2, b.shape[1] // 2]
        ok(f'  another color: {r.tolist()}', r[2] > r[0] + 50)
        was = state_()['look']
        c = h.locator('#md-canvas').bounding_box()
        x, y = c['x'] + c['width'] / 2, c['y'] + c['height'] / 2
        h.mouse.move(x, y)
        h.mouse.down()
        h.mouse.move(x + 90, y + 40, steps=6)
        h.mouse.up()
        quiet()
        now = state_()['look']
        ok('dragging turns it', now['turn'] > was['turn'] + 0.5 and now['tip'] > was['tip'] + 0.2 and np.abs(look() - b).sum() > 1e5)
        h.mouse.wheel(0, -300)
        quiet()
        ok('  the wheel comes closer', state_()['look']['near'] < now['near'])
        act('home')
        quiet()
        ok('  and back to the start', state_()['look'] == was)
        act('lines')
        quiet()
        ok('the lines between the triangles', np.abs(look() - b).sum() > 2e4)
        act('lines')
        act('spin')
        quiet(500)
        ok('it spins by itself', state_()['look']['turn'] != was['turn'])
        act('spin')
        # looking from above: the top of the box, and not its bottom
        h.evaluate("fileTools.model.key({ key: 'ArrowDown' })")
        quiet()
        ok('down shows more of the top', state_()['look']['tip'] > was['tip'])
        h.dl.clear()
        act('shoot')
        quiet(900)
        made = Image.open(h.dl[0].path()) if h.dl else None
        ok(f'a picture of it: {made and made.size}', made is not None and made.size[0] > 300)
        ok('  looking is not a change', h.evaluate('!tool.on.history.undos || !tool.on.history.undos.length'))
        act('over')
        act('undo')
        quiet()
        ok('undo', h.inner_text('#md-box').startswith('40 × 30 × 20'))

        trimesh.creation.cone(10, 30).export(os.path.join(WORK, 'Cone.stl'))
        open_(os.path.join(WORK, 'Cone.stl'))
        h.evaluate("changeToolSetting('ground', false)")
        quiet()
        a = look()
        rows = (np.abs(a - a[3, 3]).sum(axis=2) > 90).sum(axis=1)
        full = np.nonzero(rows > 1)[0]
        part = lambda k: rows[full[0] + int(len(full) * k)]
        ok(f'a cone stands on its foot: {part(0.15)}, {part(0.45)}, {part(0.8)} wide', part(0.15) < part(0.45) < part(0.8))
        h.evaluate("changeToolSetting('ground', true)")

        for name, words in (('Parts.gltf', 'other files'), ('Broken.glb', 'cannot be opened'), ('Broken.stl', 'cannot be opened')):
            put(os.path.join(WORK, name))
            quiet(700)
            ok(f'{name} says why: ' + h.inner_text('#toast').strip(), words in h.inner_text('#toast') and not h.evaluate('!!tool.on'))

        for w, t in ((360, 640), (740, 360), (1280, 800)):
            h.set_viewport_size({'width': w, 'height': t})
            open_(files[0])
            ok(f'{w}x{t}: everything fits', h.evaluate("document.documentElement.scrollWidth <= innerWidth && $('md-view').clientHeight > 90 && [...document.querySelectorAll('#tool button')].filter((x) => x.offsetParent && !x.closest('.tl-strip')).every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })"))
    finish(lab)


main()
