#!/usr/bin/env python3
"""Fetch the two agent skills this project was built with into .claude/skills/, where Claude Code loads them.

  python3 tools/get_skills.py                # download both from stanfordsimulator.com
  python3 tools/get_skills.py a.zip b.zip    # or unpack zips you downloaded yourself

The skills state no licence, so they are fetched, not committed: .gitignore keeps them out of the repository.
Only Markdown files are unpacked, and only into the skill's own folder.
"""
import io, sys, urllib.request, zipfile
from pathlib import Path

SKILLS = {'campus-simulator': 'https://stanfordsimulator.com/skill', 'campus-landmarks': 'https://stanfordsimulator.com/landmarks'}
LIMIT = 2_000_000   # bytes; the real archives are well under 100 kB
out = (Path(__file__).resolve().parent.parent / '.claude' / 'skills').resolve()

def unpack(blob, label):
    try: z = zipfile.ZipFile(io.BytesIO(blob))
    except zipfile.BadZipFile: sys.exit(f'{label}: not a zip archive')
    names = [i.filename for i in z.infolist() if not i.is_dir()]; top = {n.split('/')[0] for n in names}
    if len(top) != 1 or (name := top.pop()) not in SKILLS or f'{name}/SKILL.md' not in names: sys.exit(f'{label}: not one of the expected skills')
    for n in names:
        p = (out / n).resolve()
        if out / name not in p.parents or p.suffix != '.md' or z.getinfo(n).file_size > LIMIT: sys.exit(f'{label}: unexpected file {n}')
    for n in names: p = out / n; p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(z.read(n))
    print(f'{name}: {len(names)} files in {(out / name).relative_to(out.parent.parent)}/')

if len(sys.argv) > 1:
    for f in sys.argv[1:]: unpack(Path(f).read_bytes(), f)
else:
    for name, url in SKILLS.items():
        req = urllib.request.Request(url, headers={'User-Agent': 'campus-skills-fetch/1.0'})
        with urllib.request.urlopen(req, timeout=30) as r: blob = r.read(LIMIT + 1)
        if len(blob) > LIMIT: sys.exit(f'{url}: larger than expected')
        unpack(blob, url)
