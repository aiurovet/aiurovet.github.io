import os, sys, zipfile
from common import *


# Folders and selections as a ZIP: right, smaller, and still there without Rust.
def main():
    folder = os.path.join(WORK, 'Zip Folder')
    os.makedirs(os.path.join(folder, 'sub é'), exist_ok=True)
    want = {'words.txt': b'one two three four\n' * 400_000, 'noise.bin': os.urandom(5_000_003), 'empty.txt': b'', 'tiny.txt': b'zwei',
            'sub é/mixed ü.dat': os.urandom(300_000) + b'\0' * 9_000_000, 'edge.txt': b'ab' * (1 << 17), 'late.bin': os.urandom(200_000) + b'x' * 600_000}
    for name, data in want.items():
        open(os.path.join(folder, name), 'wb').write(data)
    pack = """async (how) => { const items = window.kept;
      const real = window.Worker; if (how === 'none') delete window.Worker; if (how === 'broken') window.Worker = class extends real { constructor() { super('ux/scripts/not-there.js'); } };
      try { const zip = await makeZip(items, 'x'); const a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = how + '.zip'; a.click(); return zipSaved(items, zip); } finally { window.Worker = real; } }"""
    with Lab() as lab:
        ok = lab.check
        h = lab.page('Host')
        h.evaluate('Main.onClickDrop()')
        h.evaluate("window.addFolder = (name, items) => { window.kept = items; }")
        h.set_input_files('#folder-input', folder)
        h.wait_for_function('window.kept')
        for how in ('rust', 'none', 'broken'):
            with h.expect_download() as d:
                saved = h.evaluate(pack, how)
            z = zipfile.ZipFile(d.value.path())
            got = {n.split('/', 1)[1]: z.read(n) for n in z.namelist()}
            ok(f'{how}: every file comes out the same', z.testzip() is None and got == want)
            kinds = {n.split('/', 1)[1]: z.getinfo(n).compress_type for n in z.namelist()}
            if how == 'rust':
                ok(f'much smaller: {saved}%', saved > 60)
                ok('noise is left alone, words are squeezed', kinds['noise.bin'] == 0 and kinds['words.txt'] == 8 and kinds['sub é/mixed ü.dat'] == 8 and kinds['late.bin'] == 8 and kinds['empty.txt'] == 0)
            else:
                ok(f'{how}: packed without squeezing', set(kinds.values()) == {0} and saved == 0)
        gone = make('gone.bin', 70_000)
        h.set_input_files('#file-input', [gone])
        h.wait_for_function('state.files.length === 1')
        os.remove(gone)
        ok('a file that is gone is an error', h.evaluate("makeZip([{ path: 'x', file: state.files[0].file }], 'x').then(() => false, () => true)"))
        # the page stays smooth meanwhile
        gap = h.evaluate("""async () => { const file = new File([new Uint8Array(6e7).map((_, i) => i * i >> 7)], 'big'); let worst = 0, last = performance.now(), on = true;
          const tick = () => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; if (on) setTimeout(tick, 0); }; tick();
          await makeZip([{ path: 'big', file }], 'Preparing'); on = false; return worst; }""")
        ok(f'the page is not held up: {gap:.0f} ms', gap < 250)
        # as people do it
        h.reload()
        h.evaluate('Main.onClickDrop()')
        h.set_input_files('#folder-input', folder)
        h.wait_for_function('state.files.length === 1')
        ok('says how much smaller: ' + h.inner_text('#toast'), '% smaller' in h.inner_text('#toast'))
        ok('one ZIP with the name of the folder', h.evaluate("state.files[0].name") == 'Zip Folder.zip')
        h.screenshot(path=WORK + '/zip.png')

        return finish(lab)


if __name__ == '__main__':
    sys.exit(main())
