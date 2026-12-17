#!/usr/bin/env python3
"""Copy just what the game needs into dist/, ready for any static host. Usage: python3 tools/build.py"""
import shutil
from pathlib import Path

root = Path(__file__).resolve().parent.parent; out = root / 'dist'
if out.exists(): shutil.rmtree(out)
out.mkdir()
for f in ('index.html', 'LICENSE', 'README.md', 'icon.svg', 'favicon.ico', 'apple-touch-icon.png'): shutil.copy2(root / f, out / f)
shutil.copytree(root / 'src', out / 'src', ignore=shutil.ignore_patterns('*.md', '.DS_Store')); shutil.copytree(root / 'vendor', out / 'vendor')
(out / 'data').mkdir()
for f in ('caltech.json', 'roofs.json'): shutil.copy2(root / 'data' / f, out / 'data' / f)
files = [p for p in out.rglob('*') if p.is_file()]
print(f'dist/: {len(files)} files, {sum(p.stat().st_size for p in files) / 1e6:.1f} MB')
