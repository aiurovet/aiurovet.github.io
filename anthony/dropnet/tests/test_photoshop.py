"""Photoshop files. Needs the Python package psd-tools to make them and to check what was saved."""
import io
import logging
import struct

import numpy as np
from PIL import Image
from psd_tools import PSDImage
from psd_tools.constants import BlendMode, Tag
from psd_tools.psd.tagged_blocks import TaggedBlock

from common import *

logging.disable(logging.ERROR)
W, H = 300, 200

# Photoshop's own way to write down settings
I=lambda n:struct.pack('>I',n)
key=lambda k:(I(0) if len(k)==4 else I(len(k)))+k.encode()
uni=lambda s:I(len(s)+1)+(s+'\0').encode('utf-16be')
D=lambda cls,items:uni('')+key(cls)+I(len(items))+b''.join(key(k)+v for k,v in items)
num=lambda x:b'doub'+struct.pack('>d',x); px=lambda x:b'UntF#Pxl'+struct.pack('>d',x); pc=lambda x:b'UntF#Prc'+struct.pack('>d',x); ang=lambda x:b'UntF#Ang'+struct.pack('>d',x)
yes=lambda b=True:b'bool'+bytes([b]); en=lambda t,v:b'enum'+key(t)+key(v); obj=lambda c,i:b'Objc'+D(c,i); lst=lambda l:b'VlLs'+I(len(l))+b''.join(l); lng=lambda n:b'long'+struct.pack('>i',n)
rgb=lambda c:obj('RGBC',[('Rd  ',num(c[0])),('Grn ',num(c[1])),('Bl  ',num(c[2]))])
flat=obj('ShpC',[('Nm  ',b'TEXT'+uni('Linear')),('Crv ',lst([obj('CrPt',[('Hrzn',num(0)),('Vrtc',num(0))]),obj('CrPt',[('Hrzn',num(255)),('Vrtc',num(255))])]))])
mode=lambda m:('Md  ',en('BlnM',m))
def shadow(c=(0,0,0),op=60,a=90,dist=20,size=30,m='Mltp'): return ('DrSh',obj('DrSh',[('enab',yes()),mode(m),('Clr ',rgb(c)),('Opct',pc(op)),('uglg',yes(False)),('lagl',ang(a)),('Dstn',px(dist)),('Ckmt',px(0)),('blur',px(size)),('Nose',pc(0)),('AntA',yes(False)),('TrnS',flat),('layerConceals',yes())]))
def glow(c,op=75,size=60,m='Scrn'): return ('OrGl',obj('OrGl',[('enab',yes()),mode(m),('Clr ',rgb(c)),('Opct',pc(op)),('GlwT',en('BETE','SfBL')),('Ckmt',px(0)),('blur',px(size)),('Nose',pc(0)),('ShdN',pc(0)),('AntA',yes(False)),('TrnS',flat),('Inpr',pc(50))]))
def stroke(c,size): return ('FrFX',obj('FrFX',[('enab',yes()),('Styl',en('FStl','OutF')),('PntT',en('FrFl','SClr')),mode('Nrml'),('Opct',pc(100)),('Sz  ',px(size)),('Clr ',rgb(c))]))
def gradient(cs,a=90): return ('GrFl',obj('GrFl',[('enab',yes()),mode('Nrml'),('Opct',pc(100)),('Grad',obj('Grdn',[('Nm  ',b'TEXT'+uni('Mine')),('GrdF',en('GrdF','CstS')),('Intr',num(4096)),('Clrs',lst([obj('Clrt',[('Clr ',rgb(c)),('Type',en('Clry','UsrS')),('Lctn',lng(round(i*4096/(len(cs)-1)))),('Mdpn',lng(50))]) for i,c in enumerate(cs)])),('Trns',lst([obj('TrnS',[('Opct',pc(100)),('Lctn',lng(x)),('Mdpn',lng(50))]) for x in (0,4096)]))])),('Angl',ang(a)),('Type',en('GrdT','Lnr ')),('Rvrs',yes(False)),('Algn',yes()),('Scl ',pc(100)),('Ofst',obj('Pnt ',[('Hrzn',pc(0)),('Vrtc',pc(0))]))]))
def color(c,op=100,m='Nrml'): return ('SoFi',obj('SoFi',[('enab',yes()),mode(m),('Opct',pc(op)),('Clr ',rgb(c))]))
class Raw:
    def __init__(s,b): s.b=b
    def write(s,fp,**k): return fp.write(s.b)
    def tobytes(s,*a,**k): return s.b
def effects(l,*fx):
    b=I(0)+I(16)+D('null',[('Scl ',pc(100)),('masterFXSwitch',yes())]+list(fx)); b+=b'\0'*(-len(b)%4)
    block(l,b'lfx2',b)
def block(l,name,b):
    tag=[x for x in Tag if x.value==name][0]; l.low_level.tagged_blocks[tag]=TaggedBlock(key=tag,data=Raw(b))


def block_(color, size=(W, H)):
    return Image.new('RGBA', size, color)


def make_psd(name, mode='RGB'):
    """Blue below, a red box, a group with a green box that multiplies, and a yellow layer that is off."""
    os.makedirs(WORK, exist_ok=True)
    p = PSDImage.new(mode, (W, H))
    add = lambda im, n, x=0, y=0, op=255: p.create_pixel_layer(im, name=n, top=y, left=x, opacity=op)
    add(block_((40, 80, 200, 255)), 'Blue sea')
    add(block_((220, 40, 40, 255), (100, 100)), 'Red box', 20, 20)
    g = p.create_group(name='Things')
    green = add(block_((90, 200, 90, 255), (100, 100)), 'Grün 绿', 80, 60)
    green.blend_mode = BlendMode.MULTIPLY
    green.parent.remove(green)
    g.append(green)
    add(block_((250, 220, 60, 255), (60, 60)), 'Off', 220, 120).visible = False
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

        # What Photoshop adds to layers stays when something is turned off
        p = PSDImage.new('RGB', (W, H))
        plain = lambda c, size, n, x=0, y=0: p.create_pixel_layer(block_(c, size), name=n, top=y, left=x)
        plain((200, 200, 200, 255), (W, H), 'Paper')
        effects(plain((0, 0, 255, 255), (80, 80), 'Box', 40, 40), color((255, 200, 0)), stroke((255, 0, 0), 10), shadow((0, 0, 0), 100, 180, 40, 0))
        effects(plain((0, 0, 255, 255), (80, 80), 'Ramp', 180, 40), gradient([(0, 0, 0), (255, 255, 255)], 0))
        plain((0, 255, 0, 255), (20, 20), 'Dot', 0, 180)
        turn = plain((0, 0, 0, 0), (1, 1), 'Turn')
        turn.low_level.right = turn.low_level.bottom = 0
        turn.low_level.mask_data.background_color = 255
        turn.low_level.mask_data.right = turn.low_level.mask_data.bottom = 0
        block(turn, b'nvrt', b'')
        turn.visible = False
        fancy = os.path.join(WORK, 'Fancy.psd')
        p.save(fancy)
        open_(fancy)
        name('Box')
        h.dl.clear()
        act('out')
        h.wait_for_timeout(600)
        im = Image.open(h.dl[0].path())
        ok(f'a layer is saved with its effects: {im.size}', im.size == (130, 100) and near(im.getpixel((60, 50)), (255, 200, 0, 255)) and near(im.getpixel((3, 50)), (255, 0, 0, 255)))
        name('Turn')
        ok('a layer that only changes colors cannot be shown alone', h.locator('#tool [data-act="only"]').is_disabled())
        eye('Dot')
        got = {k: at(*v)[:3] for k, v in {'color': (80, 80), 'outline': (35, 80), 'outline right': (125, 80), 'paper': (20, 20), 'shadow': (145, 80), 'dark': (184, 80), 'middle': (220, 80), 'light': (256, 80)}.items()}
        ok(f'a color, an outline and a shadow stay: {got}', near(got['color'], (255, 200, 0)) and near(got['outline'], (255, 0, 0)) and near(got['outline right'], (255, 0, 0)) and near(got['paper'], (200, 200, 200)) and near(got['shadow'], (0, 0, 0)))
        ok('  and a gradient', got['dark'][0] < 25 and 110 < got['middle'][0] < 145 and got['light'][0] > 230)
        ok('  so nothing has to be said about Photoshop', not state_()['missing'] and not h.is_visible('#ly-note'))
        eye('Turn')
        ok('a layer that turns all colors around', near(at(80, 80), (0, 55, 255)) and near(at(20, 20), (55, 55, 55)))
        eye('Turn')
        h.locator('.tl-main-btn').click()
        h.wait_for_function('!tool.on', timeout=9000)
        flat = np.asarray(PSDImage.open(io.BytesIO(data())).topil().convert('RGB'))
        ok('  the saved picture has them too', near(flat[80, 80], (255, 200, 0)) and near(flat[80, 35], (255, 0, 0)))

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
