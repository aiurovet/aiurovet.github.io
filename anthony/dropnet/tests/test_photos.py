"""Camera, Paste button, smaller photos and moving between photos."""
import sys
from common import *

PIC = """async ([w, h, name, type, holes]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (!holes) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
  for (let i = 0; i < 6000; i++) { x.fillStyle = `hsl(${Math.random() * 360},70%,50%)`; x.fillRect(Math.random() * w * (holes ? .5 : 1), Math.random() * h, w / 40, h / 40); }
  const d = x.getImageData(0, 0, 700, 700); for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] = Math.random() * 255; x.putImageData(d, 0, 0);
  const b = await new Promise((r) => c.toBlob(r, type, 0.97)); return new File([b], name, { type }); }"""


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Computer')
        h.evaluate('Main.onClickDrop()')
        ok('buttons are there', h.is_visible('#btn-camera') and h.is_visible('#btn-paste') and not h.is_checked('#drop-shrink'))
        h.wait_for_timeout(600)
        h.screenshot(path=WORK + '/photos-drop.png')
        # camera: photo
        h.click('#btn-camera')
        h.wait_for_selector('#btn-cam-photo:visible', timeout=10000)
        h.screenshot(path=WORK + '/photos-camera.png')
        h.click('#btn-cam-photo')
        h.wait_for_selector('#camera-review img', timeout=10000)
        ok('camera is off while looking at the photo', h.evaluate('cam.stream === null'))
        h.screenshot(path=WORK + '/photos-review.png')
        h.click('#btn-cam-again')
        h.wait_for_selector('#btn-cam-photo:visible', timeout=10000)
        h.click('#btn-cam-photo')
        h.wait_for_selector('#btn-cam-add:visible', timeout=10000)
        h.click('#btn-cam-add')
        h.wait_for_function('state.files.length === 1 && state.files[0].thumb')
        ok('photo is added: ' + h.evaluate('state.files[0].name'), h.evaluate("/^Photo .*\\.(jpg|png)$/.test(state.files[0].name)") and h.is_hidden('#camera-overlay'))
        # camera: film
        h.click('#btn-camera')
        h.wait_for_selector('#btn-cam-record:visible', timeout=10000)
        h.click('#btn-cam-record')
        h.wait_for_selector('#btn-cam-stop:visible', timeout=10000)
        h.wait_for_timeout(2500)
        ok('shows the time while recording', '0:0' in h.inner_text('#camera-status'))
        h.click('#btn-cam-stop')
        h.wait_for_selector('#camera-review video', timeout=10000)
        ok('camera and microphone are off', h.evaluate('!cam.stream && !cam.sound'))
        h.click('#btn-cam-add')
        h.wait_for_function('state.files.length === 2')
        ok('film is added: ' + h.evaluate('state.files[1].name + " " + state.files[1].mime'), h.evaluate("state.files[1].category === 'videos' && state.files[1].size > 20000"))
        sound = h.evaluate("""async () => { const v = document.createElement('video'); v.src = URL.createObjectURL(state.files[1].file); v.muted = true; await v.play(); await new Promise((r) => setTimeout(r, 1200)); return [v.videoWidth, v.webkitAudioDecodedByteCount]; }""")
        ok(f'  it plays, with sound {sound}', sound[0] > 0 and sound[1] > 0)
        # closing, hiding
        h.click('#btn-camera')
        h.wait_for_selector('#btn-cam-photo:visible', timeout=10000)
        h.keyboard.press('Escape')
        ok('Escape closes the camera', h.is_hidden('#camera-overlay') and h.evaluate('cam.stream === null'))
        h.click('#btn-camera')
        h.wait_for_selector('#btn-cam-photo:visible', timeout=10000)
        hide(h, True)
        h.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        ok('out of sight the camera goes off', h.evaluate('cam.stream === null'))
        hide(h, False)
        h.evaluate("navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); 0")
        h.click('#btn-camera')
        h.wait_for_function("document.getElementById('toast').textContent.startsWith('Could not open the camera')")
        ok('says so without permission', h.is_hidden('#camera-overlay'))
        # Paste button
        h.evaluate("""async () => { const c = document.createElement('canvas'); c.width = c.height = 50; const b = await new Promise((r) => c.toBlob(r)); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); }""")
        h.click('#btn-paste')
        h.wait_for_function('state.files.length === 3')
        ok('pastes a picture: ' + h.evaluate('state.files[2].name'), h.evaluate("state.files[2].name.startsWith('Pasted image')"))
        h.evaluate("navigator.clipboard.writeText('hello there').then(() => 0)")
        h.click('#btn-paste')
        h.wait_for_function('state.texts.length === 1')
        ok('pastes text', h.evaluate('state.texts[0].text') == 'hello there')
        # smaller photos
        h.evaluate(f"""async () => {{ const pic = {PIC}; window.__p = [await pic([4000, 3000, 'big.jpg', 'image/jpeg']), await pic([3000, 2000, 'solid.png', 'image/png']), await pic([3000, 2000, 'holes.png', 'image/png', true]), new File([new Uint8Array(900000)], 'data.bin'), new File([new Uint8Array(900000)], 'broken.jpg', {{ type: 'image/jpeg' }})]; }}""")
        h.evaluate('Main.onFilesChosen(__p.slice(0, 1))')
        ok('off: sent as it is', h.evaluate('state.files[3].file === __p[0]'))
        h.click('.shrink-row')
        ok('switched on, and says what it does', h.evaluate('state.settings.shrinkPhotos') and h.is_visible('#shrink-note'))
        h.evaluate('Main.onFilesChosen(__p)')
        h.wait_for_function('state.files.length === 9', timeout=30000)
        got = h.evaluate("""async () => Promise.all(state.files.slice(4).map(async (f, i) => { const b = await createImageBitmap(f.file).catch(() => null); return [f.name, f.size, b && b.width, f.file === __p[i], __p[i].size]; }))""")
        print('  ', got)
        ok('large photo is smaller', got[0][:1] == ['big.jpg'] and got[0][2] == 2048 and got[0][1] < got[0][4] / 2)
        ok('PNG becomes JPEG, unless it is see-through', got[1][0] == 'solid.jpg' and got[2][3])
        ok('other and broken files stay as they are', got[3][3] and got[4][3])
        ok('says how much was saved', 'Photos made smaller' in h.inner_text('#toast'))
        # moving between photos, before and after picking up
        h.evaluate('state.files.splice(1, 1); state.texts = []; onHostFilesChanged()')
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live')
        r = lab.page('Phone', lab.context(is_mobile=True, has_touch=True))
        lab.join(h, r)
        r.wait_for_function("document.querySelectorAll('#rx-file-list .has-thumb').length === 6", timeout=20000)
        ok('guest has the buttons too', r.is_visible('#btn-camera-rx') and r.is_visible('#btn-paste-rx'))
        r.locator('#rx-file-list .has-thumb').first.click()
        ok('counts the photos', r.inner_text('#preview-count') == '1 / 7' and r.is_disabled('#btn-prev-photo'))
        r.wait_for_timeout(500)
        r.screenshot(path=WORK + '/photos-swipe.png')
        first = r.inner_text('#preview-name')
        r.click('#btn-next-photo')
        ok('next', r.inner_text('#preview-count') == '2 / 7' and r.inner_text('#preview-name') != first)
        swipe = """(dx) => { const b = $('preview-body'); const at = (x) => [new Touch({ identifier: 1, target: b, clientX: x, clientY: 300 })];
          b.dispatchEvent(new TouchEvent('touchstart', { touches: at(200), changedTouches: at(200) })); b.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: at(200 + dx) })); }"""
        r.evaluate(swipe, -120)
        ok('swipe left goes on', r.inner_text('#preview-count') == '3 / 7')
        r.evaluate(swipe, 120)
        r.evaluate(swipe, 10)
        ok('swipe right goes back, a small move does nothing', r.inner_text('#preview-count') == '2 / 7')
        r.keyboard.press('ArrowRight')
        r.keyboard.press('ArrowRight')
        r.keyboard.press('ArrowRight')
        r.keyboard.press('ArrowRight')
        r.keyboard.press('ArrowRight')
        r.keyboard.press('ArrowRight')
        r.wait_for_timeout(800)
        ok('a broken photo says so: ' + r.inner_text('#preview-note'), r.is_visible('#preview-note'))
        ok('stops at the last', r.inner_text('#preview-count') == '7 / 7' and r.is_disabled('#btn-next-photo') and r.is_visible('#preview-overlay'))
        r.keyboard.press('Escape')
        ok('Escape closes', r.is_hidden('#preview-overlay'))
        h.locator('#drop-file-list .has-thumb').nth(1).click()
        ok('works on the sender too', h.inner_text('#preview-count').startswith('2 / '))
        h.evaluate('closePreview()')
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
