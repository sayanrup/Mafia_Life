#!/usr/bin/env python3
"""Check that a build phase was done right.

  python3 docs/build/tools/verify.py 1            files, syntax and play tests
  python3 docs/build/tools/verify.py 1 --files    files only (a second)
"""
import hashlib, json, os, socket, subprocess, sys

n = sys.argv[1]
want = json.load(open('docs/build/tools/manifest.json'))[n]
bad = 0
for path, sha in sorted(want.items()):
    if not os.path.exists(path):
        print(f'FAIL {path} is missing'); bad += 1
    elif hashlib.sha256(open(path, 'rb').read()).hexdigest() != sha:
        print(f'FAIL {path} differs from the prompt'); bad += 1
for top in ('js', 'css'):
    for f in sorted(os.listdir(top)):
        if f'{top}/{f}' not in want:
            print(f'FAIL {top}/{f} should not be there after phase {n}'); bad += 1
print(f'{"FAIL" if bad else "OK  "} files: {len(want) - bad} of {len(want)} match')
for path in want:
    if path.endswith('.js') and os.path.exists(path):
        r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
        if r.returncode:
            print(f'FAIL {path} has a syntax error:\n{r.stderr[:600]}'); bad += 1
if bad or '--files' in sys.argv:
    sys.exit(1 if bad else 0)

with socket.socket() as s:
    s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    runs = [(c, subprocess.Popen(['node', 'docs/build/smoke.js', f'http://127.0.0.1:{port}', 'docs/build/fixture_old_save.json', c], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True))
            for c in (f'docs/build/checks/b{n}.js', 'docs/build/checks/old/all.js', 'docs/build/checks/old/school.js')]
    for c, r in runs:
        out = r.communicate(timeout=240)[0]
        lines = [l for l in out.splitlines() if l.startswith('FAIL') or 'rror' in l and 'Console errors: 0' not in l]
        ok = r.returncode == 0 and not lines
        print(f'{"OK  " if ok else "FAIL"} {c}')
        if not ok:
            bad += 1; print('     ' + '\n     '.join(lines[:12] or out.splitlines()[-12:]))
finally:
    server.terminate()
sys.exit(1 if bad else 0)
