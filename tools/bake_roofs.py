#!/usr/bin/env python3
"""Hip roofs for any footprint, baked to data/roofs.json. Needs shapely (pip install shapely).

A hip roof's height is the mitred distance to the eave, so its contour lines are the footprint's mitred inner offsets.
Take the offsets only where the outline changes shape, and triangulate each band between two of them.
Output: {id: {"m": max inset distance, "t": [x, z, d, ...]}} triangles in decimetres; d = distance in from the eave.
"""
import json, math, os
from shapely.geometry import Polygon, MultiPolygon
import shapely
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
d = json.load(open(os.path.join(ROOT, 'data', 'caltech.json')))
HOUSE = {'house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'residential', 'apartments', 'garage', 'shed'}
OVER = 0.6
def pts(f): return [(f[i], f[i + 1]) for i in range(0, len(f), 2)]
def off(p, k): return p.buffer(-k, join_style='mitre', mitre_limit=4).simplify(0.05)
def sig(g): return tuple(sorted((len(q.exterior.coords), len(q.interiors)) for q in getattr(g, 'geoms', [g]) if not q.is_empty))
def tris(poly):
    if poly.is_empty or poly.area < 1e-3: return []
    return [list(t.exterior.coords)[:3] for t in shapely.constrained_delaunay_triangles(poly).geoms]
out = {}; n = 0
for b in d['buildings']:
    r = [pts(x) for x in b['rings']]
    p = Polygon(r[0], r[1:]).buffer(0)
    if p.is_empty: continue
    small = p.area < 420 and (b.get('kind') in HOUSE or (not b.get('name') and b.get('kind') is None))
    if not (b.get('roof') or small): continue
    p = off(p, -OVER) if p.geom_type == 'Polygon' else p
    step, k, levels, prev = 0.2, 0.0, [(0.0, p)], p
    while True:
        k2 = k + step; g = off(p, k2)
        if g.is_empty or g.area < 0.05:
            if levels[-1][0] < k: levels.append((k, prev))
            break
        if sig(g) != sig(prev):
            if levels[-1][0] < k - 1e-6: levels.append((k, prev))
            levels.append((k2, g))
        k, prev = k2, g
    T = []
    for i, (da, a) in enumerate(levels):
        band = a.difference(levels[i + 1][1]) if i + 1 < len(levels) else a
        inner = levels[i + 1][1].boundary if i + 1 < len(levels) else None
        db = levels[i + 1][0] if i + 1 < len(levels) else da
        for q in getattr(band, 'geoms', [band]):
            if q.geom_type != 'Polygon': continue
            for t in tris(q):
                for x, z in t:
                    h = db if inner is not None and inner.distance(shapely.Point(x, z)) < 0.03 else da
                    T += [round(x * 10), round(z * 10), round(h * 10)]
    out[b['id']] = {'m': round(levels[-1][0], 1), 't': T}; n += len(T) // 9
json.dump(out, open(os.path.join(ROOT, 'data', 'roofs.json'), 'w'), separators=(',', ':'))
print(len(out), 'roofs', n, 'triangles', os.path.getsize(os.path.join(ROOT, 'data', 'roofs.json')) // 1024, 'KB')
