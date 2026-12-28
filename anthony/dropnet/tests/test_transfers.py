import io, os, sys, zipfile
from common import *


def main():
    a, b, empty, big = make('a.bin', 3_000_001), make('b.bin', 2_500_003), make('empty.txt', 0), make('big.bin', 90 * MB)
    folder = os.path.join(WORK, 'My Folder')
    os.makedirs(os.path.join(folder, 'sub é'), exist_ok=True)
    open(os.path.join(folder, 'one.txt'), 'w').write('one' * 1000)
    open(os.path.join(folder, 'sub é', 'two ü.txt'), 'w', encoding='utf-8').write('zwei')
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Host')
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#file-input', [a, b, empty, big])
        h.set_input_files('#folder-input', folder)
        h.wait_for_function('state.files.length === 5')
        h.evaluate("addText('https://example.com/a?b=1'); addText('<img src=x onerror=alert(1)> note')")
        h.evaluate("""() => { const d = new DataTransfer(); d.items.add(new File(['x'], 'image.png', { type: 'image/png' }));
          document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }""")
        ok('paste a screenshot', h.evaluate("state.files.at(-1).name.startsWith('Pasted image')"))
        drop = """(type) => { const d = new DataTransfer(); d.items.add(new File(['x'], 'dropped.txt'));
          document.body.dispatchEvent(new DragEvent(type, { dataTransfer: d, bubbles: true, cancelable: true })); }"""
        h.evaluate(drop, 'dragenter')
        ok('drop hint shows', h.is_visible('#drop-veil'))
        h.evaluate(drop, 'drop')
        h.wait_for_function('state.files.length === 7')
        ok('drop anywhere', h.is_hidden('#drop-veil'))
        h.evaluate('Main.onClickGoLive()')
        h.wait_for_function('state.live', timeout=20000)
        r = lab.page('Phone')
        r.evaluate('Main.onClickPick()')
        r.fill('#code-input', h.evaluate('state.code'))
        r.click('#btn-join')
        h.wait_for_selector('#join-request-overlay.open', timeout=20000)
        r.wait_for_function("document.getElementById('join-wait-pin').textContent !== '----'")
        ok('PINs match', h.inner_text('#join-info-pin') == r.inner_text('#join-wait-pin'))
        h.click('#btn-join-accept')
        r.wait_for_function('state.rx.files.length === 7')
        ok('texts arrive as plain text', r.locator('.text-body').all_inner_texts() == ['https://example.com/a?b=1', '<img src=x onerror=alert(1)> note'])
        r.evaluate("for (const n of ['a.bin', 'b.bin', 'empty.txt', 'My Folder.zip']) Main.onSaveFile(state.rx.files.find((f) => f.name === n).uid)")
        got = downloads(r, 4)
        ok('several files at once stay intact', all(sha(x) in got for x in (a, b, empty)))
        z = zipfile.ZipFile([d for d in r.dl if d.suggested_filename == 'My Folder.zip'][0].path())
        ok('folder as ZIP', z.testzip() is None and z.read('My Folder/sub é/two ü.txt') == b'zwei')
        bid = uid(r, 'big.bin')
        running = '!!state.rx.active && state.rx.active.received > 3e6'
        r.evaluate('(u) => Main.onSaveFile(u)', bid)
        r.wait_for_function(running, timeout=20000)
        ok('big file goes to disk', r.evaluate('!!state.rx.active.disk && state.rx.active.parts.length === 0'))
        ok('speed shown: ' + r.inner_text(f'[data-uid="{bid}"] .file-sub'), '/s' in r.inner_text(f'[data-uid="{bid}"] .file-sub'))
        r.evaluate('(u) => Main.onCancelFile(u)', bid)
        r.wait_for_function('!state.rx.active && !state.rx.cancelling')
        ok('receiver cancels', len(r.dl) == 4)
        r.evaluate('(u) => Main.onSaveFile(u)', bid)
        r.wait_for_function(running, timeout=20000)
        h.locator('.live-device-cancel').click()
        r.wait_for_function('!state.rx.active')
        ok('sender cancels: ' + r.inner_text('#toast'), len(r.dl) == 4)
        r.evaluate('(u) => Main.onSaveFile(u)', bid)
        ok('big file intact', downloads(r, 5)[4] == sha(big))
        # QR
        q = lab.page()
        qr = q.evaluate("""async () => { state.code = 'ABCD2'; renderQr(); await loadScript('ux/scripts/vendor/jsqr.min.js');
          const c = document.getElementById('live-qr'); const i = c.getContext('2d').getImageData(0, 0, c.width, c.height);
          return [codeFromQr(jsQR(i.data, i.width, i.height).data), codeFromQr('https://evil.test/?x=1')]; }""")
        ok('QR code reads back', qr == ['ABCD2', ''])
        q.evaluate("state.code = ''; Main.onClickPick(); Main.onClickScan()")
        q.wait_for_function("document.getElementById('scan-video').videoWidth > 0")
        q.evaluate('Main.onCancelScan()')
        ok('camera turns off', q.evaluate('!scan.stream'))
        # Android share menu
        s = lab.page(sw='allow')
        s.wait_for_function('!!navigator.serviceWorker.controller', timeout=10000)
        s.evaluate("""() => { const f = document.createElement('form'); f.method = 'POST'; f.action = 'share-target'; f.enctype = 'multipart/form-data';
          const i = document.createElement('input'); i.type = 'file'; i.name = 'files'; const d = new DataTransfer(); d.items.add(new File(['hello'], 'phöto.txt', { type: 'text/plain' })); i.files = d.files;
          const x = document.createElement('input'); x.name = 'text'; x.value = 'https://example.com'; f.append(i, x); document.body.append(f); f.submit(); }""")
        s.wait_for_function("typeof state !== 'undefined' && state.files.length === 1 && state.texts.length === 1", timeout=15000)
        ok('share menu', s.evaluate('(async () => state.files[0].name + await state.files[0].file.text())()') == 'phöto.txthello')
        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
