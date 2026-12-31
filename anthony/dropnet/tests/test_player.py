import os, subprocess, sys
from common import *


def song(name, title='', artist='', seconds=20, cover=None, *more):
    path = os.path.join(WORK, name)
    tags = [x for k, v in (('title', title), ('artist', artist)) if v for x in ('-metadata', f'{k}={v}')]
    pic = ['-i', cover, '-map', '0:a', '-map', '1', '-c:v', 'copy', '-disposition:v', 'attached_pic', '-id3v2_version', '3'] if cover else []
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'sine=f=300:d={seconds}', *pic, *tags, *more, path], check=True)
    return path


# The player: songs and videos, near and far, big and small.
def main():
    os.makedirs(WORK, exist_ok=True)
    red, film = os.path.join(WORK, 'red.png'), os.path.join(WORK, 'Holiday_film.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0xd02020:s=300x300', '-frames:v', '1', red], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=s=640x360:r=25:d=20', '-f', 'lavfi', '-i', 'sine=d=20', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', film], check=True)
    files = [song('one.mp3', 'Größe – Ünder', 'Zoë', 20, red), song('two.m4a', 'Second', 'Band', 20, red), song('three_x.ogg'), film]
    with Lab() as lab:
        ok = lab.check
        h = lab.host(files, name='Laptop')
        h.wait_for_function('state.files.length === 4')
        go = lambda g, name: (g.locator('.file-row[data-uid]', has_text=name).locator('.file-name').first.click(), g.wait_for_function('player.el && player.el.currentTime > .3', timeout=20000))
        act = lambda g, a: g.locator(f'#player [data-act="{a}"]').first.click()
        go(h, 'one.mp3')
        h.wait_for_function('!!player.cover')
        ok('MP3: title, artist and cover', h.evaluate('[player.title, player.artist]') == ['Größe – Ünder', 'Zoë'])
        ok('the colors come from the cover', h.evaluate('Math.min(player.seed.h, 360 - player.seed.h)') < 45)
        h.set_viewport_size({'width': 390, 'height': 800})
        wide = """() => [...document.querySelectorAll('#player button, #player .pl-title, #player .pl-huge span')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1); }).map((e) => e.className + e.dataset.act).join()"""
        small = """() => [...document.querySelectorAll('#player button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && Math.min(r.width, r.height) < 36; }).map((e) => e.dataset.act).join()"""
        over = """() => { const all = [...document.querySelectorAll('#player .pl-stage button')].map((e) => [e.dataset.act, e.getBoundingClientRect()]); return all.flatMap(([a, r], i) => all.slice(i + 1).filter(([b, s]) => Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3).map(([b]) => a + '+' + b)).join(); }"""
        for size in ((390, 800), (320, 568), (1366, 700), (844, 390), (412, 915)):
            h.set_viewport_size({'width': size[0], 'height': size[1]})
            bad = []
            for look in h.evaluate('Object.keys(SONG_LOOKS)'):
                h.evaluate('(l) => { player.look = l; buildPlayer(); }', look)
                bad += [f'{look}: {x}' for x in (h.evaluate(wide), h.evaluate(small), h.evaluate(over)) if x]
            ok(f'six song looks fit {size[0]} x {size[1]} {bad}', not bad)
        h.set_viewport_size({'width': 390, 'height': 800})
        act(h, 'next')
        h.wait_for_function("player.title === 'Second' && !!player.cover && player.el.currentTime > .2")
        ok('next song, an M4A with its cover', h.evaluate('player.artist') == 'Band')
        act(h, 'play')
        ok('pause', h.evaluate('player.el.paused'))
        h.keyboard.press('k')
        h.wait_for_function('!player.el.paused')
        h.evaluate('document.activeElement.blur()')
        h.keyboard.press('ArrowRight')
        ok('keys: play and 5 seconds on', h.evaluate('player.el.currentTime') > 5)
        h.keyboard.press('ArrowDown')
        ok('  quieter', abs(h.evaluate('player.el.volume') - 0.9) < 0.01)
        h.evaluate("player.look = 'poster'; buildPlayer()")
        box = h.locator('.pl-wave').bounding_box()
        h.mouse.click(box['x'] + box['width'] * .75, box['y'] + box['height'] / 2)
        ok('tap the line', 13 < h.evaluate('player.el.currentTime') < 17)
        h.evaluate('player.el.currentTime = player.el.duration - .4')
        h.wait_for_function("player.title === 'three x' && player.el.currentTime > .2", timeout=10000)
        ok('the next one starts by itself, one without words gets a drawn cover', h.evaluate('!player.cover'))
        h.evaluate('player.el.currentTime = player.el.duration - .4')
        h.wait_for_function('player.el.ended', timeout=10000)
        ok('the last one is the end', h.evaluate("player.title === 'three x'"))
        act(h, 'repeat')
        act(h, 'play')
        h.wait_for_function('!player.el.paused')
        h.evaluate('player.el.currentTime = player.el.duration - .4')
        h.wait_for_function("player.title === 'Größe – Ünder'", timeout=10000)
        ok('repeat starts again with the first', True)
        act(h, 'list')
        ok('up next shows the songs only', h.locator('.pl-songs button').count() == 3)
        act(h, 'gear')
        h.locator('.pl-looks button', has_text='Vinyl').click()
        ok('another look from there is kept', h.evaluate("player.look === 'vinyl' && JSON.parse(localStorage.getItem(SETTINGS_KEY)).songLook === 'vinyl'"))
        h.screenshot(path=WORK + '/player.png')
        pick = lambda g, value: g.locator(f'.pl-sheet .pl-looks [data-value="{value}"]').first.click()
        act(h, 'gear')
        pick(h, 1.5)
        pick(h, 'accent')
        ok('settings: speed, and the accent color', h.evaluate("player.el.playbackRate === 1.5 && state.settings.player.colors === 'accent'"))
        pick(h, 15)
        ok('  sleep timer', h.evaluate('Math.round((player.sleep - Date.now()) / 60000)') == 15)
        act(h, 'gear')
        ok('  closes with its own button', h.locator('.pl-sheet').count() == 0)
        if h.evaluate('player.el.paused'):
            act(h, 'play')
        act(h, 'next')
        h.wait_for_function('player.el && !player.el.paused')
        ok('  the next song keeps both', h.evaluate('player.el.playbackRate === 1.5 && player.sleep > 0'))
        h.evaluate('player.el.playbackRate = 0.5; player.sleep = Date.now()')
        h.wait_for_function('player.el.paused', timeout=9000)
        ok('  then it falls asleep, and is as loud as before', h.evaluate('player.el.volume === 1 && !player.sleep && !player.el.ended'))
        h.evaluate("state.settings.player = {}; player.rates.song = 1; player.el.playbackRate = 1")
        act(h, 'play')

        def tour(g):
            act(g, 'help')
            seen, good = 0, True
            while g.locator('#tl-guide').count() and seen < 12:
                g.wait_for_timeout(450)
                seen += 1
                good = good and g.evaluate("(() => { const r = document.querySelector('.tl-say').getBoundingClientRect(), i = document.querySelector('.tl-guide > i').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && i.width > 20 && i.height > 20; })()")
                g.locator('[data-act="guide-next"]').click()
            return seen if good else 0

        seen = []
        for look in h.evaluate('Object.keys(SONG_LOOKS)'):
            h.evaluate('(l) => { player.look = l; buildPlayer(); }', look)
            seen.append(tour(h))
        ok(f'the tour, in every look {seen}', min(seen) >= 6)
        act(h, 'help')
        h.evaluate('stepSong(1)')
        h.wait_for_timeout(500)
        ok('  it stays when the next song starts', h.locator('#tl-guide').count() == 1)
        h.locator('[data-act="guide-end"]').click()
        h.evaluate("player.look = 'vinyl'; buildPlayer()")
        act(h, 'small')
        was = h.evaluate('player.el.currentTime')
        h.wait_for_timeout(700)
        ok('small: it plays on, and the page can be used', h.evaluate('player.el.currentTime') > was and h.evaluate("!$('screens').inert") and h.is_visible('#player .pl-open'))
        ok('  keys go to the page again', h.evaluate("onPlayerKey({ key: 'k' }) === false"))
        h.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('player'); document.getElementById('player-card').open = true")
        h.wait_for_timeout(500)
        ok('Settings show the looks', h.locator('#set-songLook .look-pick').count() == 7 and h.locator('#set-filmLook .look-pick').count() == 7 and h.get_attribute('#set-songLook .look-pick:nth-child(4)', 'aria-pressed') == 'true')
        h.locator('#set-filmLook .look-pick', has_text='Stage').click()
        act(h, 'close')
        ok('  closed', h.evaluate("player.el === null && $('preview-overlay').hidden && !$('preview-body').children.length"))
        # a phone, with everything still on the laptop
        r = lab.page('Phone', lab.context(sw='allow', is_mobile=True, has_touch=True))
        lab.join(h, r)
        r.wait_for_function('state.rx.files.length === 4')
        go(r, 'one.mp3')
        r.wait_for_function("player.title === 'Größe – Ünder' && !!player.cover", timeout=15000)
        ok('from another device: plays, with title and cover', 'from Laptop' in r.inner_text('#player'))
        act(r, 'file')
        r.wait_for_function('state.rx.saves.size === 1', timeout=15000)
        ok('  pick up from the player', len(downloads(r, 1)) == 1)
        r.evaluate('closePreview()')
        go(r, 'Holiday_film')
        ok('video: whole picture on a phone held upright', r.evaluate("!$('preview-overlay').classList.contains('fills') && getComputedStyle(player.el).objectFit === 'contain'"))
        for size in ((400, 860), (320, 568), (860, 400), (1366, 700)):
            r.set_viewport_size({'width': size[0], 'height': size[1]})
            bad = []
            for look in r.evaluate('Object.keys(FILM_LOOKS)'):
                r.evaluate('(l) => { player.look = l; buildPlayer(); }', look)
                r.wait_for_timeout(60)
                bad += [f'{look}: {x}' for x in (r.evaluate(wide), r.evaluate(small), r.evaluate(over)) if x]
            ok(f'six video looks fit {size[0]} x {size[1]} {bad}', not bad)
        r.set_viewport_size({'width': 400, 'height': 860})
        r.evaluate("player.look = 'tall'; buildPlayer()")
        act(r, 'gear')
        r.locator('.pl-looks button', has_text='Frame').click()
        ok('another look from inside the video, and it plays on', r.evaluate("player.look === 'frame' && state.settings.filmLook === 'frame' && !player.el.ended && !$('player').querySelector('.pl-sheet')"))
        act(r, 'gear')
        r.locator('.pl-looks button', has_text='Tall').click()
        seen = []
        for _ in range(4):
            act(r, 'gear')
            r.locator('.pl-looks button', has_text='Surprise me').click()
            seen.append(r.evaluate('player.look'))
        ok(f'surprise me changes the look each time {seen}', all(a != b for a, b in zip(['tall'] + seen, seen)))
        r.evaluate("onPlayerLook('filmLook', 'tall'); pickLook('tall')")
        ok('the player colors can be read', r.evaluate('''(() => {
          const lum = (x) => { const v = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
          const far = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
          const bad = [];
          for (const kind of ['light', 'dark', 'loud']) for (let h = 0; h < 360; h += 10) for (const c of [0.01, 0.05, 0.2]) for (const h2 of [h + 60, h + 180]) {
            const [b, n, p, o, s, t2, u] = playerColors({ h, c, h2 }, kind);
            for (const [x, y] of [[n, b], [o, p], [n, s], [u, t2]]) if (far(x, y) < 4.5) bad.push([kind, h, c, x, y, far(x, y).toFixed(1)]);
            if (far(p, b) < 3) bad.push([kind, h, 'main on ground', far(p, b).toFixed(1)]);
          }
          if (bad.length) console.log('COLORS ' + bad.length + JSON.stringify(bad.slice(0, 6)));
          window.badColors = bad; return !bad.length; })()'''))
        two = os.path.join(WORK, 'Two_scenes.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=320x180:r=25:d=3', '-f', 'lavfi', '-i', 'color=c=0x1040d0:s=320x180:r=25:d=5', '-f', 'lavfi', '-i', 'color=c=0xd02010:s=320x180:r=25:d=12', '-filter_complex', '[0:v][1:v][2:v]concat=n=3:v=1', '-pix_fmt', 'yuv420p', two], check=True)
        v = lab.page('Films')
        v.evaluate('Main.onClickDrop()')
        v.set_input_files('#file-input', [two])
        go(v, 'Two_scenes')
        near = '(h) => player.seed && !player.seed.weak && Math.abs((player.seed.h - h + 540) % 360 - 180) < 25'
        v.wait_for_function(near, arg=264, timeout=20000)
        v.wait_for_function(near, arg=29, timeout=20000)
        ok('the colors go along with the film', True)
        v.context.close()
        ok('no color in the picture: the accent color of DropNet', r.evaluate("(() => { const near = (id, h) => { state.settings.accentSource = 'manual'; state.settings.accent = id; const s = accentSeed(); return Math.abs((s.h - h + 540) % 360 - 180) < 40 && s.c > .05; }; const was = [state.settings.accentSource, state.settings.accent]; const good = near('green', 142) && near('violet', 300); [state.settings.accentSource, state.settings.accent] = was; return good; })()"))
        r.evaluate('player.whole = true; buildPlayer()')
        ok('one way out of the whole screen', r.locator('#player [data-act="whole"]').count() == 1 and r.locator('#player [data-act="small"]').count() == 0)
        r.evaluate('player.whole = false; buildPlayer()')
        act(r, 'fill')
        ok('fill the screen', r.evaluate("getComputedStyle(player.el).objectFit === 'cover'"))
        if r.evaluate('player.el.paused'):
            act(r, 'play')
        r.evaluate('player.el.currentTime = 2; wakePlayer()')
        r.wait_for_function("$('preview-overlay').classList.contains('is-idle')", timeout=9000)
        ok('the controls go away', True)
        r.touchscreen.tap(200, 300)
        ok('  a tap brings them back', not r.evaluate("$('preview-overlay').classList.contains('is-idle')") and not r.evaluate('player.el.paused'))
        at = r.evaluate('player.el.currentTime')
        act(r, 'fwd')
        ok('  10 seconds on', r.evaluate('player.el.currentTime') > at + 9)
        act(r, 'gear')
        for value in ('5', '0', 'on'):
            pick(r, value)
        act(r, 'gear')
        r.evaluate('seekTo(0)')
        act(r, 'fwd')
        ok('settings of a video: skips 5 seconds, buttons stay, starts again', 4.5 < r.evaluate('player.el.currentTime') < 7.5 and r.evaluate("player.el.loop && playerSet('hide') === '0'"))
        r.wait_for_timeout(3600)
        ok('  they do stay', not r.evaluate("$('preview-overlay').classList.contains('is-idle')"))
        seen = []
        for look in r.evaluate('Object.keys(FILM_LOOKS)'):
            r.evaluate('(l) => { player.look = l; buildPlayer(); }', look)
            seen.append(tour(r))
        ok(f'the tour of a video, in every look {seen}', min(seen) >= 6)
        act(r, 'small')
        b = r.locator('#preview-body video').bounding_box()
        ok('small video in the corner', b['width'] < 260 and b['x'] > 100)
        r.screenshot(path=WORK + '/player-small.png')
        r.evaluate('Main.onClickHome()')
        ok('leaving the room ends it', r.evaluate('player.el === null'))
        g = lab.page()
        g.evaluate("Main.onChangeLang('ar')")
        g.wait_for_timeout(800)
        g.evaluate("Main.onClickSettings(); Main.onClickSettingsTab('player')")
        ok('looks are translated', g.locator('#set-songLook .look-pick').nth(1).inner_text() == 'بسكويت')
        ok('odd covers and cut-off files are no problem', g.evaluate("""async () => { const bad = [new Uint8Array([73, 68, 51, 3, 0, 0, 127, 127, 127, 127, 1]), new Uint8Array([73, 68, 51, 3, 0, 0, 0, 0, 0, 30, 65, 80, 73, 67, 0, 0, 0, 12, 0, 0, 0, 116]), new TextEncoder().encode('fLaC\\x84\\xff\\xff\\xffxx'), new TextEncoder().encode('....ftypM4A ....moov')];
          for (const b of bad) { const t = await readTags(new Blob([b])); if (t.cover || t.title) return false; } return true; }"""))
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
