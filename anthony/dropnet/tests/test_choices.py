"""How loud, how strong, how small photos get, and the names of saved files."""
from PIL import Image

from common import *


def main():
    os.makedirs(WORK, exist_ok=True)
    pic = os.path.join(WORK, 'Hill.jpg')
    im = Image.effect_noise((4000, 3000), 90).convert('RGB')
    im.save(pic, quality=92)
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Nia / PC')

        # Volume
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('sounds')")
        ok('The slider starts in the middle', h.input_value('#set-volume') == '50')
        loud = lambda v: h.evaluate("(v) => { $('set-volume').value = v; onVolume(true); return [state.settings.volume, audioCtx.dropnetOut.gain.value, $('volume-note').textContent]; }", v)
        got = [loud(v) for v in (0, 50, 100)]
        ok(f'From silent to twice as loud {got}', [x[1] for x in got] == [0, 1, 2] and got[0][2] == 'No sound')
        ok('The sounds go through it', h.evaluate("(() => { const all = []; const was = AudioNode.prototype.connect; AudioNode.prototype.connect = function (x) { all.push(x === audioCtx.destination); return was.apply(this, arguments); }; playSound('harp'); AudioNode.prototype.connect = was; return all.length > 5 && !all.some(Boolean); })()"))

        # Vibration
        ok('No vibration where there is none', h.is_hidden('#vibration-part'))
        p = lab.page('Phone', lab.context(is_mobile=True, has_touch=True))
        p.evaluate("window.felt = []; navigator.vibrate = (x) => { felt.push(x); return true; }; Main.onClickSettings(); Main.onClickSettingsTab('sounds')")
        for how in ('off', 'light', 'strong'):
            p.click(f'#vibration-seg [data-value="{how}"]')
        felt = p.evaluate('felt')
        ok(f'Off, gentle and strong {felt}', len(felt) == 2 and felt[0] == [18, 60, 18] and felt[1][0] > 30 and felt[1][1] == 60)

        # Size of photos
        h.evaluate("Main.onClickSettingsTab('sharing')")
        h.evaluate("() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'zz'; document.body.append(i); }")
        h.set_input_files('#zz', pic)
        sizes = []
        for how in ('small', 'medium', 'large'):
            h.click(f'#photosize-seg [data-value="{how}"]')
            sizes.append(h.evaluate("smallerPhoto($('zz').files[0]).then(async (f) => [(await createImageBitmap(f)).width, f.size])"))
        ok(f'Three sizes {sizes}', [x[0] for x in sizes] == [1280, 2048, 3200] and sizes[0][1] < sizes[1][1] < sizes[2][1])

        # Names
        name = lambda how, n='My.photo.jpg', who='Nia / PC': h.evaluate("([how, n, who]) => { state.settings.nameAdd = how; return savedName(n, who, new Date(2027, 0, 2).getTime()); }", [how, n, who])
        ok('Names with the sender and the date', [name(x) for x in ('none', 'date', 'from', 'both')] == ['My.photo.jpg', 'My.photo 2027-01-02.jpg', 'My.photo from Nia PC.jpg', 'My.photo from Nia PC 2027-01-02.jpg'])
        ok('Without an ending or a sender too', name('both', 'README', '') == 'README 2027-01-02' and name('from', '.env', 'Bo') == '.env from Bo')
        h.click('#nameadd-seg [data-value="from"]')
        ok('The example shows it', 'Photo from ' in h.inner_text('#name-sample'))

        h = lab.host([make('Notes.txt', 900), make('List.txt', 800)], name='Nia / PC')
        g = lab.page('Guest')
        g.evaluate("state.settings.nameAdd = 'from'; saveSettings()")
        lab.join(h, g)
        g.wait_for_function('state.rx.files.length === 2', timeout=9000)
        with g.expect_download() as d:
            g.evaluate('Main.onSaveFile(state.rx.files[0].uid)')
        ok(f'A picked up file is saved with it: {d.value.suggested_filename}', d.value.suggested_filename in ('Notes from Nia PC.txt', 'List from Nia PC.txt'))
        ok('In the list and the history it keeps its name', g.evaluate('state.rx.files[0].name').find(' from ') < 0 and ' from ' not in g.evaluate('readHistory()[0].name'))
        g.evaluate("state.settings.nameAdd = 'none'")
        with g.expect_download() as d:
            g.evaluate('Main.onSaveFile(state.rx.files[1].uid)')
        ok('and as it was when this is off', d.value.suggested_filename in ('Notes.txt', 'List.txt'))

        h.evaluate("state.settings.volume = 'x'; state.settings.nameAdd = '<b>'; state.settings.photoSize = 7; saveSettings(); loadSettings()")
        ok('Odd values do no harm', h.evaluate("[state.settings.volume, state.settings.nameAdd, state.settings.photoSize].join()") == '50,none,medium')
        for w, t_ in ((320, 640), (1280, 800)):
            p.set_viewport_size({'width': w, 'height': t_})
            for tab in ('sounds', 'sharing'):
                p.evaluate('(x) => openSettingsPage(x)', tab)
                p.wait_for_timeout(300)
                ok(f'{w}: {tab} fits', p.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#settings-pages .segmented button')].every((x) => x.scrollWidth <= x.clientWidth + 1)"))
    finish(lab)


main()
