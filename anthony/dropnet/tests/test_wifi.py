"""Share Wi-Fi: the saved networks, filling in from a QR code, both codes, and offering it by itself."""
from common import *

READ = """async (id) => {
  if (!window.jsQR) await loadScript('ux/scripts/vendor/jsqr.min.js');
  const c = $(id); const i = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  const hit = jsQR(i.data, i.width, i.height);
  return hit ? new TextDecoder().decode(new Uint8Array(hit.binaryData)) : ''; }"""
PICTURE = """async ([text, w, h]) => {
  const q = document.createElement('canvas'); drawQr(q, unescape(encodeURIComponent(text)), 380);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#dde8f3'; x.fillRect(0, 0, w, h); x.drawImage(q, (w - q.width) / 2, h / 3);
  const b = await (await new Promise((r) => c.toBlob(r))).arrayBuffer(); return Array.from(new Uint8Array(b)); }"""


def picture(h, text, w=1080, high=2400):
    return {'name': 'shot.png', 'mimeType': 'image/png', 'buffer': bytes(h.evaluate(PICTURE, [text, w, high]))}


def main():
    with Lab() as lab:
        ok = lab.check
        h = lab.host([make('a.bin', 5000)], name='PC')
        h.evaluate("localStorage.setItem('dropnet-wifi', JSON.stringify({ name: 'From 0.8', password: 'old-password' }))")
        from_more(h, '#btn-wifi')
        ok('the one that 0.8 kept is still there', h.input_value('#wifi-name') == 'From 0.8' and h.input_value('#wifi-password') == 'old-password')
        h.click('#btn-wifi-list')
        h.click('.wifi-add')
        ok('another network starts empty', h.input_value('#wifi-name') == '' and h.is_disabled('#btn-wifi-qr'))

        # Typing
        h.fill('#wifi-password', 'short')
        ok('too short: a tip', 'at least 8' in h.inner_text('#wifi-warn'))
        h.fill('#wifi-password', 'pa:ss,wo\\rd ')
        ok('a space at the end: a tip', 'space' in h.inner_text('#wifi-warn'))
        h.fill('#wifi-password', 'pa:ss,wo\\rd')
        ok('  gone when it is right', h.is_hidden('#wifi-warn'))
        h.fill('#wifi-name', "Tom's phone")
        ok('a straight apostrophe: a tip', 'curly' in h.inner_text('#wifi-warn'))
        h.fill('#wifi-name', 'Caf\u00e9; "1"')
        h.check('#wifi-hidden')

        # The codes
        h.click('#btn-wifi-qr')
        h.wait_for_timeout(400)
        want = 'WIFI:T:WPA;S:Caf\u00e9\\; \\"1\\";P:pa\\:ss\\,wo\\\\rd;H:true;;'
        ok('a camera reads the Wi-Fi code', h.evaluate(READ, 'wifi-qr') == want)
        ok('  it says when it hides', 'Hides in' in h.inner_text('#wifi-hides'))
        h.click('#wifi-qr-button')
        ok('  and can fill the screen', h.evaluate(READ, 'qr-big') == want and h.locator('#qr-big').bounding_box()['width'] > 300)
        h.keyboard.press('Escape')
        ok('  closing that leaves the rest', h.is_visible('#wifi-show') and h.is_hidden('#qr-overlay'))
        h.click('#btn-wifi-letters')
        ok('in letters', h.locator('.wifi-spelled').nth(1).inner_text().replace('\n', '') == 'pa:ss,wo\\rd' and h.locator('.wifi-spelled .is-digit').count() == 1 and h.is_hidden('#wifi-qr-button'))
        h.click('#btn-wifi-step2')
        h.wait_for_timeout(400)
        ok('step 2 is the room', h.evaluate(READ, 'wifi-qr') == h.evaluate('shareUrl()') and h.inner_text('#wifi-shown') == h.evaluate('state.code') and h.is_hidden('#wifi-care'))
        h.click('#btn-wifi-step1')
        h.evaluate('wifi.until = Date.now() + 500')
        h.wait_for_timeout(1700)
        ok('hidden after a while', h.is_hidden('#wifi-show') and h.is_visible('#wifi-form') and h.evaluate("$('wifi-qr').width") == 1)

        # Remembering
        h.click('#wifi-form .btn.outlined')
        h.wait_for_selector('#ask-overlay:not([hidden])')
        ok('it asks to remember', 'Remember this' in h.inner_text('#ask-title') and h.evaluate('savedWifi().length') == 1)
        h.click('#btn-ask-yes')
        h.wait_for_timeout(200)
        ok('  and does', h.evaluate("savedWifi().map((x) => x.name).join('|')") == 'Caf\u00e9; "1"|From 0.8')
        from_more(h, '#btn-wifi')
        ok('the last one is filled in', h.input_value('#wifi-name') == 'Caf\u00e9; "1"' and h.is_checked('#wifi-hidden'))
        h.fill('#wifi-label', 'Grandma')
        h.click('#wifi-form .btn.outlined')
        from_more(h, '#btn-wifi')
        h.fill('#wifi-name', 'gran')
        ok('typing finds it by its own name', h.locator('.wifi-row').count() == 1 and 'today' in h.inner_text('.wifi-row'))
        h.fill('#wifi-name', '')
        ok('  the list has both', h.locator('.wifi-row').count() == 2)
        h.locator('.wifi-pick', has_text='From 0.8').click()
        ok('  one tap fills in both', h.input_value('#wifi-password') == 'old-password' and h.is_hidden('#wifi-saved'))
        h.click('#btn-wifi-list')
        h.locator('.wifi-row', has_text='From 0.8').locator('.file-x').click()
        ok('  and one takes it away', h.evaluate('savedWifi().length') == 1 and h.input_value('#wifi-password') == '')

        # From a picture
        h.set_input_files('#wifi-picture', picture(h, 'WIFI:S:TP\\;Link \u00fc;T:SAE;P:router\\:pass1;H:false;;'))
        h.wait_for_function("$('wifi-name').value === 'TP;Link \u00fc'", timeout=8000)
        ok('filled in from a screenshot', h.input_value('#wifi-password') == 'router:pass1' and not h.is_checked('#wifi-hidden') and h.evaluate('wifi.type') == 'SAE')
        h.set_input_files('#wifi-picture', picture(h, 'https://example.com', 500, 900))
        h.wait_for_function("$('toast').textContent.includes('not a Wi-Fi')", timeout=8000)
        ok('  another code changes nothing', h.input_value('#wifi-name') == 'TP;Link \u00fc')
        h.set_input_files('#wifi-picture', {'name': 'x.png', 'mimeType': 'image/png', 'buffer': b'nonsense'})
        h.wait_for_function("$('toast').textContent.includes('No QR code')", timeout=8000)
        ok('  nor does a broken picture', h.input_value('#wifi-name') == 'TP;Link \u00fc')

        # With the camera
        h.evaluate("window.__say = 'https://example.com'; makeQrReader = async () => async () => __say; navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); setInterval(() => x.fillRect(0, 0, 9, 9), 50); return c.captureStream(); }")
        h.click('#btn-wifi-scan')
        h.wait_for_function("$('scan-status').textContent.includes('not a Wi-Fi')", timeout=8000)
        h.evaluate("window.__say = 'WIFI:T:nopass;S:Cafe Free;;'")
        h.wait_for_function("$('wifi-name').value === 'Cafe Free'", timeout=8000)
        ok('scanned with the camera', h.is_hidden('#scan-overlay') and h.is_visible('#wifi-form') and h.input_value('#wifi-password') == '' and h.evaluate('!scan.stream'))
        h.click('#btn-wifi-qr')
        ok('  an open network', h.evaluate(READ, 'wifi-qr') == 'WIFI:T:nopass;S:Cafe Free;;')
        h.locator('#wifi-show .btn.filled').click()
        h.wait_for_selector('#ask-overlay:not([hidden])')
        h.click('#btn-ask-no')
        ok('not now: not kept', h.evaluate('savedWifi().length') == 1)
        ok('odd codes are refused', h.evaluate("[wifiFrom('WIFI:T:WPA;P:x;;'), wifiFrom('WIFI:T:WPA2-EAP;S:Work;E:PEAP;I:me;P:x;;'), wifiFrom('hello')].every((x) => x === null)"))
        ok('a backup has no password in it', h.evaluate("(() => { const all = [...document.querySelectorAll('#backup-overlay input')].map((x) => x.value); const b = JSON.stringify(makeBackup(['settings', 'trusted', 'history', ...all])); return b.length > 50 && !/dropnet-wifi|Grandma|wo.{1,4}rd/.test(b); })()"))

        # Offered by itself
        ok('no hint so far', h.is_hidden('#wifi-hint'))
        h.evaluate("wifiHint.room = ''")
        h.evaluate("onHostConnection({ on() {}, open: false, peer: 'x', metadata: {} })")
        h.wait_for_selector('#wifi-hint:not([hidden])', timeout=20000)
        ok('offered when someone cannot get in', True)
        h.locator('#wifi-hint .file-x').click()
        h.evaluate('offerWifi()')
        ok('  not again in this room', h.is_hidden('#wifi-hint'))
        h.evaluate("wifiHint.room = ''; offerWifi()")
        h.locator('#wifi-hint .btn').click()
        ok('  and opens it', h.is_visible('#wifi-form') and h.is_hidden('#wifi-hint'))
        h.click('#wifi-form .btn.outlined')
        r = lab.page('Phone')
        r.evaluate("joinRoom = async () => { throw { type: 'network', message: 'Connection failed', retryable: true }; }; Main.onClickPick()")
        r.fill('#code-input', 'ABCDE')
        r.click('#btn-join')
        r.wait_for_function("$('pick-status').textContent.includes('Share Wi-Fi')", timeout=8000)
        ok('who cannot get in is told what to ask for', True)
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
