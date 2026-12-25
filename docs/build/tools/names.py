#!/usr/bin/env python3
"""Every file in js/ shares one global scope. Lists names, buttons, pop-ups, tabs and systems declared twice, and files that index.html does not load."""
import collections, glob, os, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
seen = collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(root, 'js', '*.js'))):
    for m in re.finditer(r'^(?:async )?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)', open(f, encoding='utf-8').read(), re.M):
        seen[m.group(1)].append(os.path.basename(f))
for kind, pat in {'button': r"registerAct\('([\w-]+)'", 'pop-up': r"registerPopup\('([\w-]+)'", 'tab': r"registerTab\(\{\s*id: '([\w-]+)'", 'system': r"registerSystem\(\{\s*id: '([\w-]+)'"}.items():
    for f in sorted(x for x in glob.glob(os.path.join(root, 'js', '*.js')) if not x.endswith('registry.js')):
        for m in re.finditer(pat, open(f, encoding='utf-8').read()):
            seen[f'{kind} {m.group(1)}'].append(os.path.basename(f))
page = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
bad = [f'{n}: {", ".join(fs)}' for n, fs in seen.items() if len(fs) > 1]
bad += [f'not loaded: {os.path.basename(f)}' for f in glob.glob(os.path.join(root, 'js', '*.js')) if f'js/{os.path.basename(f)}' not in page]
print('\n'.join(bad) or 'names OK')
sys.exit(1 if bad else 0)
