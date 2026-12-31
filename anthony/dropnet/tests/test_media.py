import json, os, subprocess, sys
from PIL import Image
from common import *


def run(*args):
    return subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], capture_output=True, check=True).stdout


def probe(path):
    out = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', path], capture_output=True, check=True).stdout)
    return out['format'], out['streams']


# The sound as numbers, mono
def sound(path, start=0, long=None):
    raw = run('-ss', str(start), *(['-t', str(long)] if long else []), '-i', path, '-ac', '1', '-ar', '8000', '-f', 's16le', '-')
    return [int.from_bytes(raw[i:i + 2], 'little', signed=True) for i in range(0, len(raw) - 1, 2)]


loud = lambda x: (sum(v * v for v in x) / max(1, len(x))) ** 0.5
# (It finds the small cover odd in every file, also in its own.)
errors = lambda path: [x for x in subprocess.run(['ffmpeg', '-v', 'warning', '-i', path, '-f', 'null', '-'], capture_output=True, text=True).stderr.splitlines() if 'mjpeg' not in x]


# Songs and videos: what comes out is looked at by another program (ffmpeg).
def main():
    os.makedirs(WORK, exist_ok=True)
    at = lambda name: os.path.join(WORK, name)
    tone = ['-f', 'lavfi', '-i', 'sine=frequency=440:duration=12', '-af', 'volume=5']
    run(*tone, '-ac', '2', '-b:a', '128k', '-metadata', 'title=Old', '-metadata', 'artist=Me', '-metadata', 'album=Kept', at('song.mp3'))
    run(*tone, '-ac', '2', '-q:a', '4', at('vary.mp3'))
    run(*tone, '-ar', '22050', '-ac', '1', '-b:a', '48k', at('small.mp3'))
    run(*tone, '-c:a', 'aac', at('song.m4a'))
    run('-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=25:duration=8', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8', '-c:v', 'libx264', '-g', '25', '-pix_fmt', 'yuv420p', '-c:a', 'aac', at('film.mp4'))
    run('-f', 'lavfi', '-i', 'testsrc=size=160x90:rate=10:duration=3', '-c:v', 'libvpx', at('other.webm'))
    Image.new('RGB', (500, 300), (200, 30, 30)).save(at('red.png'))
    files = [at(x) for x in ('song.mp3', 'vary.mp3', 'small.mp3', 'song.m4a', 'film.mp4', 'other.webm')]
    with Lab() as lab:
        ok = lab.check
        h = lab.host(files, name='Laptop')
        h.wait_for_function('state.files.length === 6')
        shown = lambda: h.evaluate('tool.on.state()')
        act = lambda a: h.locator(f'#tool [data-act="{a}"]:visible').first.click()

        def go(name, kind):
            h.evaluate("([n, k]) => openTool(state.files.find((x) => x.name === n || x.name.startsWith(n)), k)", [name, kind])
            h.wait_for_function("tool.on && !!document.querySelector('#tool .tl-main-btn')", timeout=30000)

        def out(name):
            with h.expect_download(timeout=60000) as d:
                h.evaluate('saveTool(true)')
            path = at(name)
            d.value.save_as(path)
            return path, d.value.suggested_filename

        leave = lambda: (h.evaluate('closeTool(true)'), h.wait_for_function("$('tool-overlay').hidden"))

        # The button in the player
        h.locator('.file-row[data-uid]', has_text='song.mp3').locator('.file-name').first.click()
        h.wait_for_selector('#player [data-act="edit"]')
        h.click('#player [data-act="edit"]')
        h.wait_for_function("tool.on && !!document.querySelector('#tool .tl-main-btn')", timeout=30000)
        s = shown()
        ok('Edit in the player opens the song', abs(s['length'] - 12) < 0.1 and s['title'] == 'Old' and s['artist'] == 'Me')
        ok('an MP3 is not made anew', s['lossless'])

        # Cut with the grips
        box = h.locator('#tl-cut').bounding_box()
        x = lambda sec: box['x'] + 22 + sec / 12 * (box['width'] - 44)
        y = box['y'] + box['height'] / 2
        for which, frm, to in (('a', 0, 3), ('b', 12, 9)):
            h.mouse.move(x(frm), y)
            h.mouse.down()
            h.mouse.move(x(frm) + (10 if to > frm else -10), y, steps=3)
            h.mouse.move(x(to), y, steps=5)
            h.mouse.up()
        s = shown()
        ok('the grips move the ends', abs(s['a'] - 3) < 0.15 and abs(s['b'] - 9) < 0.15)
        act('a-more')
        ok('a small step is 0.1 s', abs(shown()['a'] - s['a'] - 0.1) < 0.001)
        act('undo')
        ok('undo', abs(shown()['a'] - s['a']) < 0.001)
        h.locator('[data-grip="a"]').press('ArrowRight')
        ok('the keyboard moves a grip', abs(shown()['a'] - s['a'] - 0.1) < 0.001)
        act('undo')
        act('in')
        act('out')
        h.fill('#tl-title', 'Neu \u65b0')
        h.fill('#tl-artist', 'Anna')
        h.set_input_files('#tl-cover-file', at('red.png'))
        h.wait_for_function('!!tool.on.state().cover')
        act('play')
        h.wait_for_timeout(700)
        ok('it plays', shown()['playing'])
        act('play')
        ok('and stops', not shown()['playing'])
        path, name = out('cut.mp3')
        f, streams = probe(path)
        ok('saved as an MP3 with "edited"', name == 'song edited.mp3')
        ok('as long as chosen', abs(float(f['duration']) - 6) < 0.2)
        ok('new title and artist, the album stays', f['tags'].get('title') == 'Neu \u65b0' and f['tags'].get('artist') == 'Anna' and f['tags'].get('album') == 'Kept')
        ok('with the new cover', any(x['codec_type'] == 'video' for x in streams))
        ok('same quality', abs(int(next(x for x in streams if x['codec_type'] == 'audio')['bit_rate']) - 128000) < 2000)
        ok('no complaints from another program', not errors(path))
        mid, first, last = loud(sound(path, 2.7, 0.5)), loud(sound(path, 0.05, 0.2)), loud(sound(path, 5.7, 0.25))
        ok('soft at both ends', first < mid * 0.35 and last < mid * 0.35)
        ok('as loud as before in the middle', abs(mid / loud(sound(at('song.mp3'), 5, 0.5)) - 1) < 0.03)

        # Louder and quieter
        slide = lambda v: h.evaluate("(v) => { const el = $('tl-volume'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }", v)
        act('loud')
        slide(-4)
        path, _ = out('quiet.mp3')
        ok('half as loud', abs(loud(sound(path, 2.7, 0.5)) / mid - 0.5) < 0.04)
        slide(6)
        ok('too loud: made anew', not shown()['lossless'])
        path, _ = out('loud.mp3')
        x2 = sound(path, 2.7, 0.5)
        ok('louder', loud(x2) > mid * 1.3 and max(x2) <= 32767)
        ok('and right for another program', not errors(path) and abs(float(probe(path)[0]['duration']) - (shown()['b'] - shown()['a'])) < 0.06)
        slide(0)
        h.evaluate("changeToolSetting('kind', 'wav')")
        path, name = out('song.wav')
        ok('or a WAV', name.endswith('.wav') and abs(float(probe(path)[0]['duration']) - (shown()['b'] - shown()['a'])) < 0.01)
        h.evaluate("changeToolSetting('kind', 'mp3')")
        leave()

        # Other kinds
        for name in ('vary', 'small'):
            go(name + '.mp3', 'song')
            for _ in range(5):
                act('a-more')
            path, _ = out(name + '-cut.mp3')
            ok(f'{name}: cut', shown()['lossless'] and abs(float(probe(path)[0]['duration']) - 11.5) < 0.2 and not errors(path))
            ok(f'{name}: sounds the same', abs(loud(sound(path, 5, 0.5)) / loud(sound(at(name + '.mp3'), 5, 0.5)) - 1) < 0.03)
            leave()
        go('song.m4a', 'song')
        ok('another kind is made anew', not shown()['lossless'])
        act('out')
        h.evaluate('saveTool()')
        h.wait_for_function("$('tool-overlay').hidden", timeout=60000)
        ok('a shared one takes the place of the old one, as MP3', h.evaluate("state.files.some((f) => f.name.startsWith('song') && f.name.endsWith('.mp3') && f.before)"))

        # Videos
        h.locator('.file-row[data-uid]', has_text='film.mp4').locator('.file-name').first.click()
        h.wait_for_selector('#player [data-act="edit"]')
        h.evaluate("document.querySelector('#player [data-act=\"edit\"]').click()")
        h.wait_for_function("tool.on && !!document.querySelector('#tool .tl-main-btn')", timeout=30000)
        h.wait_for_function("$('tl-film').readyState > 1")
        ok('Edit in the player opens the video', abs(shown()['length'] - 8) < 0.1 and shown()['points'] >= 7)
        for _ in range(2):
            act('a-more')
        for _ in range(10):
            act('b-less')
        s = shown()
        ok('the start goes from one good place to the next', abs(s['a'] - 2) < 0.05 and abs(s['b'] - 7) < 0.1)
        path, name = out('cut.mp4')
        f, streams = probe(path)
        ok('cut', name == 'film edited.mp4' and abs(float(f['duration']) - 5) < 0.15 and len(streams) == 2 and not errors(path))

        def frame(path, sec):
            run('-ss', str(sec), '-i', path, '-frames:v', '1', at('frame.png'))
            return Image.open(at('frame.png')).convert('RGB')

        def alike(a, b):
            if a.size != b.size:
                return False
            a, b = a.resize((40, 40)), b.resize((40, 40))
            return sum(abs(p - q) for p, q in zip(a.tobytes(), b.tobytes())) / 4800 < 6

        orig = frame(at('film.mp4'), 3.02)
        ok('the right picture', alike(frame(path, 1.02), orig))
        for turns, angle in ((1, 270), (2, 180), (3, 90)):
            act('turn')
            path, _ = out('turned.mp4')
            ok(f'turned {turns}x', alike(frame(path, 1.02), orig.rotate(angle, expand=True)))
        act('turn')
        with h.expect_download() as d:
            act('photo')
        d.value.save_as(at('moment.jpg'))
        ok('a moment as a photo', d.value.suggested_filename.endswith('.jpg') and Image.open(at('moment.jpg')).size == (320, 180))
        act('mute')
        path, _ = out('mute.mp4')
        ok('without sound', [x['codec_type'] for x in probe(path)[1]] == ['video'])
        act('mute')
        act('speed')
        h.click('[data-speed="2"]')
        ok('faster, and it can be heard', h.evaluate("$('tl-film').playbackRate === 2 && !$('tl-film').muted"))

        # How high a tone is, from how often it goes up through 0
        def pitch(path):
            x = sound(path, 0.5, 1)
            return sum(a < 0 <= b for a, b in zip(x, x[1:]))

        for voice, by in (('same', 1), ('other', 2)):
            h.click(f'[data-voice="{voice}"]')
            path, _ = out(f'fast-{voice}.mp4')
            ok(f'{voice} voices: {pitch(path)}', abs(pitch(path) - 440 * by) < 12 and abs(float(probe(path)[0]['duration']) - 2.5) < 0.1 and not errors(path))
        h.click('[data-voice="same"]')
        h.click('[data-speed="4"]')
        ok('much faster: no sound', h.evaluate("$('tl-film').muted"))
        h.click('[data-speed="2"]')
        path, _ = out('fast.mp4')
        ok('twice as fast', abs(float(probe(path)[0]['duration']) - 2.5) < 0.1 and alike(frame(path, 0.51), orig) and not errors(path))
        h.click('[data-speed="0.5"]')
        path, _ = out('slow.mp4')
        ok('half as fast', abs(float(probe(path)[0]['duration']) - 10) < 0.2)
        ok('the browser plays it', h.evaluate("tool.on.save().then((f) => opensHere(f))"))
        h.evaluate('saveTool()')
        h.wait_for_function("$('tool-overlay').hidden", timeout=20000)
        ok('a shared video takes the place of the old one', h.evaluate("!!state.files.find((f) => f.name.startsWith('film')).before"))
        ok('no Edit for a video that cannot be changed', not h.evaluate("canEditVideo(state.files.find((f) => f.name === 'other.webm'))"))

        # Everything can be reached
        for name, kind in (('vary.mp3', 'song'), ('film', 'video')):
            for w, tall in ((390, 800), (360, 640), (844, 390), (1280, 800)):
                h.set_viewport_size({'width': w, 'height': tall})
                go(name, kind)
                h.wait_for_timeout(250)
                bad = h.evaluate("""() => { const v = document.querySelector('#tool .tl-view').getBoundingClientRect(); const s = document.querySelector('#tool .tl-side').getBoundingClientRect();
                  const out = [...document.querySelectorAll('#tool button, #tool input')].filter((x) => x.offsetParent && x.type !== 'file').filter((x) => { const r = x.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).map((x) => x.dataset.act || x.id || x.dataset.grip || x.dataset.speed);
                  const inner = [...document.querySelector('#tool .tl-view').children].filter((x) => x.offsetParent && x.getBoundingClientRect().height).map((x) => x.getBoundingClientRect());
                  inner.sort((a, b) => a.top - b.top); inner.forEach((r, i) => { if (i && r.top < inner[i - 1].bottom - 1 && r.left < inner[i-1].right - 1 && r.right > inner[i-1].left + 1) out.push('over ' + i); }); return out; }""")
                ok(f'{kind} {w}x{tall}: all in view {bad}', not bad)
                leave()
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
