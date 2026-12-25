#!/usr/bin/env python3
"""Apply one build prompt exactly as written, with the same rules as the
Edit tool: every FIND block must match once and only once.

  python3 docs/build/tools/apply.py 1

Used to prove the prompts are right. It can also build a phase in a second
if you would rather not have a model copy it.
"""
import glob, os, re, sys


def block(text, at):
    m = re.compile(r'^(~{4,})\w*\n(.*?)\n\1$', re.S | re.M).search(text, at)
    if not m:
        raise SystemExit('missing block')
    return m.group(2), m.end()


n = int(sys.argv[1])
path = glob.glob(f'docs/build/{n:02d}_*.md')[0]
text = open(path, encoding='utf-8').read()
steps = list(re.finditer(r'^## Step (\d+\.\d+): (.+)$', text, re.M))
for i, m in enumerate(steps):
    title, at = m.group(2), m.end()
    target = re.search(r'`([^`]+)`', title).group(1)
    if title.startswith('Delete'):
        os.remove(target)
    elif title.startswith(('Create', 'Replace')):
        body, _ = block(text, at)
        os.makedirs(os.path.dirname(target) or '.', exist_ok=True)
        open(target, 'w', encoding='utf-8').write(body + '\n')
    else:
        find, at = block(text, at)
        rep, _ = block(text, at)
        src = open(target, encoding='utf-8').read()
        if src.count(find) != 1:
            raise SystemExit(f'Step {m.group(1)}: FIND matches {src.count(find)} times in {target}')
        line = src[:src.index(find)].count('\n') + 1
        if f'line {line}' not in title:
            raise SystemExit(f'Step {m.group(1)}: found at line {line}, not where the title says')
        open(target, 'w', encoding='utf-8').write(src.replace(find, rep, 1))
print(f'{path}: {len(steps)} steps applied')
