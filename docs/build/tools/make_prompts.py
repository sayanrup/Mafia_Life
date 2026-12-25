#!/usr/bin/env python3
"""Turn a row of tested snapshots into copy-exact build prompts.

  python3 docs/build/tools/make_prompts.py SNAPSHOT_DIR OUT_DIR

SNAPSHOT_DIR holds one folder per phase, 0 (before phase 1) to N, each with
the game files (index.html, js/, css/, legacy/) as they are when that phase is
done. phases.json next to this script holds the titles and notes.
Writes OUT_DIR/NN_name.md and OUT_DIR/tools/manifest.json.
"""
import difflib, hashlib, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = ('index.html', 'js', 'css', 'legacy')


def files(root):
    out = {}
    for top in GAME:
        p = os.path.join(root, top)
        if os.path.isfile(p):
            out[top] = open(p, encoding='utf-8').read()
        for d, _, names in os.walk(p):
            for n in names:
                f = os.path.join(d, n)
                try:
                    out[os.path.relpath(f, root)] = open(f, encoding='utf-8').read()
                except UnicodeDecodeError:
                    pass  # pictures and sounds never change here
    return out


def edits(old, new):
    """Find/replace pairs that turn old into new. Each find is unique when used."""
    a, b = old.splitlines(keepends=True), new.splitlines(keepends=True)
    hunks = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal':
            continue
        if hunks and i1 - hunks[-1][1] <= 3:
            hunks[-1][1], hunks[-1][3] = i2, j2
        else:
            hunks.append([i1, i2, j1, j2])
    out, text = [], old
    for i1, i2, j1, j2 in hunks:
        lo, hi = i1, i2
        while True:
            find = ''.join(a[lo:hi])
            rep = ''.join(a[lo:i1]) + ''.join(b[j1:j2]) + ''.join(a[i2:hi])
            # Unique, and no blank first or last line that a copy could lose.
            ends_ok = all(t.strip() and t.split('\n')[0].strip() and t[:-1].split('\n')[-1].strip() for t in (find, rep))
            if ends_ok and text.count(find) == 1 and text.count(find[:-1]) == 1:
                break
            if lo > 0 and (i1 - lo <= hi - i2 or hi >= len(a)):
                lo -= 1
            elif hi < len(a):
                hi += 1
            else:
                raise SystemExit('cannot make a unique block')
        line = text[:text.index(find)].count('\n') + 1
        text = text.replace(find, rep, 1)
        out.append((line, find[:-1], rep[:-1], None))
    # The blocks are shown without their last newline, so check that form too.
    check = old
    for _, f, r, _ in out:
        assert check.count(f) == 1, f[:80]
        check = check.replace(f, r, 1)
    assert check == new, 'edits do not rebuild the file'
    return out


def fence(text):
    n = 4
    while '~' * n in text:
        n += 1
    return '~' * n


def main():
    snaps, out = sys.argv[1], sys.argv[2]
    meta = json.load(open(os.path.join(HERE, 'phases.json'), encoding='utf-8'))
    manifest, report = {}, []
    for ph in meta:
        n = ph['n']
        before, after = files(os.path.join(snaps, str(n - 1))), files(os.path.join(snaps, str(n)))
        steps = []
        for path in sorted(after, key=lambda p: (p == 'index.html', p.startswith('css'), p)):
            new = after[path]
            old = before.get(path)
            lang = {'js': 'js', 'css': 'css', 'html': 'html'}.get(path.rsplit('.', 1)[-1], '')
            if old is None or old != new and difflib.SequenceMatcher(None, old.splitlines(), new.splitlines(), autojunk=False).ratio() < 0.6:
                verb = 'Create' if old is None else 'Replace the whole of'
                f = fence(new)
                tip = '' if old is None else ' Read the file first, then use Write to overwrite it.'
                steps.append((f'{verb} `{path}` ({new.count(chr(10))} lines)', f'{verb} the file with the Write tool. Use exactly this content.{tip}\n\n{f}{lang}\n{new.rstrip(chr(10))}\n{f}\n'))
            elif old != new:
                for line, find, rep, _ in edits(old, new):
                    f = fence(find + rep)
                    steps.append((f'Edit `{path}`, line {line}', f'FIND (starts at line {line}):\n\n{f}{lang}\n{find}\n{f}\n\nREPLACE WITH:\n\n{f}{lang}\n{rep}\n{f}\n'))
        for path in sorted(set(before) - set(after)):
            steps.append((f'Delete `{path}`', f'```bash\ngit rm -q {path}\n```\n'))
        changed = sorted(p for p in after if before.get(p) != after[p])
        manifest[str(n)] = {p: hashlib.sha256(after[p].encode()).hexdigest() for p in after if not p.startswith('legacy')}
        name = f"{n:02d}_{ph['slug']}.md"
        md = [f"# Build phase {n}: {ph['title']}\n", f"{ph['why']}\n", f"**Model:** Haiku, low effort. **Steps:** {len(steps)}. **Files changed:** {', '.join(f'`{c}`' for c in changed)}.\n",
              'Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.\n',
              '## What the player gets\n', '\n'.join(f'- {x}' for x in ph['gets']) + '\n', '## How it is put together\n', '\n'.join(f'- {x}' for x in ph['how']) + '\n']
        for i, (t, body) in enumerate(steps, 1):
            md += [f'## Step {n}.{i}: {t}\n', body]
        md += ['## Verify\n', 'Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.\n',
               f'```bash\npython3 docs/build/tools/verify.py {n}\n```\n',
               'If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.\n',
               '## Look at it\n', '\n'.join(f'- {x}' for x in ph['look']) + '\n',
               '## Commit\n', f"```bash\ngit add -A && git commit -m \"Build phase {n}: {ph['title']}\"\n```\n"]
        text = '\n'.join(md)
        open(os.path.join(out, name), 'w', encoding='utf-8').write(text)
        report.append((name, len(steps), text.count('\n')))
    os.makedirs(os.path.join(out, 'tools'), exist_ok=True)
    json.dump(manifest, open(os.path.join(out, 'tools', 'manifest.json'), 'w'), indent=1, sort_keys=True)
    for r in report:
        print('%-22s %3d steps %6d lines' % r)


if __name__ == '__main__':
    main()
