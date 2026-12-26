#!/usr/bin/env python3
"""Builds js/icons.js from icon_map.txt and Lucide's drawings (ISC licence).

  python3 docs/build/tools/icons.py <folder with Lucide's .svg files>

The game's texts and data name icons by emoji; nothing shows an emoji.
Run it again after using a new emoji. Without a folder it only checks that
every emoji in js/ has a drawing."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../../..'
MAP = dict(x.strip().rsplit(' ', 1) for x in open(os.path.dirname(os.path.abspath(__file__)) + '/icon_map.txt').read().split('|') if x.strip())
EXTRA = ['menu', 'arrow-left', 'x', 'play', 'pause', 'maximize-2', 'list-filter', 'chevron-down', 'chevron-right', 'plus', 'user-round', 'sparkles', 'users-round', 'wallet', 'layout-grid', 'house', 'shopping-bag', 'crown', 'scale', 'circle-alert', 'dot', 'graduation-cap', 'coins', 'landmark', 'venetian-mask', 'scroll-text', 'heart-pulse']
norm = lambda s: s.replace('\ufe0f', '')
PIC = re.compile('[\u2190-\u21ff\u2300-\u27bf\u2b00-\u2bff\U0001f000-\U0001faff]')
def used():
    text = ''.join(open(f'{ROOT}/js/{f}', encoding='utf-8').read() for f in sorted(os.listdir(ROOT + '/js')) if f != 'icons.js')
    seq = re.compile('(?:[\u2600-\u27bf\u2b00-\u2bff\u231a-\u23ff\u2328\U0001f000-\U0001faff\u2640\u2642])(?:\ufe0f)?(?:\u200d(?:[\u2600-\u27bf\U0001f000-\U0001faff])(?:\ufe0f)?)*')
    return {norm(m) for m in seq.findall(text)}
known = {norm(k) for k in MAP}
PLAIN = set('✕✓✔❚▸▾⏎⌃⌄☰★☆❯')  # typographic marks, never drawn as icons
missing = sorted(e for e in used() if e not in known and e not in PLAIN)
if missing: print('NO DRAWING FOR', ' '.join(missing)); sys.exit(1)
if len(sys.argv) < 2: print('icons OK,', len(known)); sys.exit(0)
names = sorted(set(MAP.values()) | set(EXTRA)); out = {}
for n in names:
    p = f'{sys.argv[1]}/{n}.svg'
    if not os.path.exists(p): print('no such drawing:', n); missing.append(n); continue
    s = re.sub(r'<!--.*?-->', '', open(p).read(), flags=re.S)
    out[n] = re.sub(r'\s+', ' ', re.sub(r'^.*?<svg[^>]*>|</svg>.*$', '', s.strip(), flags=re.S)).replace('> <', '><').replace(' />', '/>').strip()
if missing: sys.exit(1)
with open(ROOT + '/js/icons.js', 'w', encoding='utf-8') as f:
    f.write('/* Drawings by Lucide (https://lucide.dev), ISC licence: docs/build/tools/LICENSE-lucide.txt.\n   Made by docs/build/tools/icons.py. Do not edit by hand. */\n')
    f.write('const ICON_ART = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write('const ICON_NAME = ' + json.dumps({norm(k): v for k, v in MAP.items()}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', len(out), 'drawings for', len(known), 'icons')
