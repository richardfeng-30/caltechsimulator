#!/usr/bin/env python3
"""One command to run before a pull request: python3 tools/check.py

It reads; it does not run the game. It checks that
  - every script parses, and every import names a file and an export that exist (needs Node 20 or newer),
  - every landmark file is registered in src/landmarks/index.js, and every registered one exists, has a default
    export and replaces buildings that are really in the map data,
  - the map data loads and holds what the game reads,
  - the pages point at files that exist, and the Python tools parse,
  - no comment sits in the middle of a line of code, where it would switch off the rest of the line.
It cannot tell whether the game still looks right. For that, load the page: see AGENTS.md.
Exit code 0 means every check passed.
"""
import json, os, re, shutil, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent; bad = []
def fail(msg): bad.append(msg); print('  ' + msg)
def section(name): print(name)

section('scripts')
node = shutil.which('node')
if node:
    r = subprocess.run([node, '--experimental-vm-modules', '--no-warnings', str(root / 'tools' / 'check_modules.mjs')], capture_output=True, text=True)
    lines = (r.stdout + r.stderr).strip().splitlines()
    if r.returncode: [fail(l) for l in lines[:-1] or lines]
    else: print('  ' + lines[-1])
elif os.environ.get('CI'): fail('node is not installed')
else: print('  SKIPPED: node is not installed, so scripts were not parsed or linked')

section('landmarks')
index = (root / 'src' / 'landmarks' / 'index.js').read_text(); block = re.search(r'export const LANDMARKS = \{(.*?)\n\};', index, re.S)
if not block: fail('src/landmarks/index.js: cannot find LANDMARKS')
else:
    listed = {m[1] or m[2]: re.findall(r"""['"]([^'"]+)['"]""", m[3]) for m in re.finditer(r"""(?:['"]([a-z0-9-]+)['"]|\b([a-z0-9]+)):\s*\[([^\]]*)\]""", block[1])}
    files = {p.stem for p in (root / 'src' / 'landmarks').glob('*.js')} - {'index', 'shell'}
    data = json.loads((root / 'data' / 'caltech.json').read_text()); ids = {b.get('id') for b in data.get('buildings', [])}
    for n in sorted(files - set(listed)): fail(f'src/landmarks/{n}.js is not registered in LANDMARKS')
    for n in sorted(set(listed) - files): fail(f"LANDMARKS lists '{n}' but src/landmarks/{n}.js does not exist")
    for n in sorted(set(listed) & files):
        if not re.search(r'export default\b', (root / 'src' / 'landmarks' / f'{n}.js').read_text()): fail(f'src/landmarks/{n}.js has no default export')
        for i in listed[n]:
            if i not in ids: fail(f"LANDMARKS['{n}'] replaces {i}, which is not a building in data/caltech.json")
    seen = {}
    for n, v in listed.items():
        for i in v:
            if i in seen: fail(f"building {i} is replaced by both '{seen[i]}' and '{n}'")
            seen[i] = n
    print(f'  {len(listed)} registered, {len(files)} files')

section('map data')
try:
    for k in ('center', 'bbox', 'credits', 'terrain', 'buildings', 'paths', 'areas', 'trees'):
        if k not in data: fail(f'data/caltech.json has no "{k}"')
    if not any('OpenStreetMap' in c for c in data.get('credits', [])): fail('data/caltech.json: the OpenStreetMap credit is missing')
    roofs = json.loads((root / 'data' / 'roofs.json').read_text())
    print(f"  {len(data.get('buildings', []))} buildings, {len(roofs)} roofs")
except (ValueError, OSError) as e: fail(f'map data does not load: {e}')

section('pages and tools')
for page in ('index.html', 'labs/landmark.html'):
    html = (root / page).read_text()
    for ref in re.findall(r'(?:src|href)="([^"#:]+)"', html):
        if not (root / page).parent.joinpath(ref).exists(): fail(f'{page} points at {ref}, which does not exist')
for word in ('Not affiliated with Caltech', 'OpenStreetMap contributors'):
    if word not in (root / 'index.html').read_text(): fail(f'index.html no longer says "{word}"')
for p in sorted((root / 'tools').glob('*.py')):
    try: compile(p.read_text(), str(p), 'exec')
    except SyntaxError as e: fail(f'tools/{p.name}:{e.lineno}: {e.msg}')
if not bad or not any('index.html' in b or 'tools/' in b for b in bad): print('  pages and tools are in order')

section('comments')
# A // comment followed by more statements on the same line: the statements are dead. (:// is a web address.)
dead = re.compile(r'(?<![:\'"`\\/])//(?!/)[^\n]*?;\s*(?:(?:const|let|var|if|for|while|return|else)\b|[A-Za-z_$][\w$.\[\]]*\s*(?:=(?!=)|\+=|-=|\())')
n = 0
for p in sorted([*root.glob('src/*.js'), *root.glob('src/landmarks/*.js'), *root.glob('labs/*.js')]):
    for i, line in enumerate(p.read_text().splitlines(), 1):
        if not line.lstrip().startswith(('//', '*', '/*')) and dead.search(line): n += 1; fail(f'{p.relative_to(root)}:{i}: a comment is followed by code on the same line; that code never runs')
if not n: print('  no comment swallows code')

print(f'\n{len(bad)} problem{"" if len(bad) == 1 else "s"}' if bad else '\nall checks passed')
sys.exit(1 if bad else 0)
