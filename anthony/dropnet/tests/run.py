"""Runs every test file in this folder."""
import glob, os, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
bad = 0
for path in sorted(glob.glob(os.path.join(here, 'test_*.py'))):
    print('\n== ' + os.path.basename(path), flush=True)
    bad += subprocess.call([sys.executable, path]) != 0
print('\nAll good.' if not bad else f'\n{bad} test file(s) failed.')
sys.exit(1 if bad else 0)
