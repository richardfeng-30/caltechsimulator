#!/usr/bin/env python3
"""Bake the Caltech world: data/caltech.json.

  python3 tools/bake_caltech.py            # uses the caches in data/raw/ if present
  python3 tools/bake_caltech.py --fresh    # asks Overpass and USGS again

Builds on fetch_campus.py (OSM -> local metres) and adds: USGS 3DEP bare-earth terrain, named paths, hedges and
walls, streams, and height corrections for buildings whose real height is documented.
Origin: 34.1378 N, 118.1250 W (San Pasqual Walk, just north of the Millikan area). +x east, +z south, metres.
"""
import json, math, os, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_campus as fc

LAT0, LON0, R = 34.1378, -118.1250, 720
GRID = 121                                   # 12 m terrain cells
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RAW = os.path.join(ROOT, 'data', 'raw')
USGS = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples'
CREDITS = ['© OpenStreetMap contributors', 'Terrain: USGS 3DEP']
# metres to the main roof, where OSM has none or a guess. Caltech Hall: 9 storeys, 144 ft.
HEIGHTS = {'w44635068': 43.9}

def cached(name, make):
    p = os.path.join(RAW, name)
    if os.path.exists(p) and '--fresh' not in sys.argv: return json.load(open(p))
    os.makedirs(RAW, exist_ok=True)
    v = make(); json.dump(v, open(p, 'w')); return v

def usgs(proj, x0, z0, dx, dz, nx, nz):
    pts = [proj.inv(x0 + i * dx, z0 + j * dz) for j in range(nz) for i in range(nx)]
    out = []
    for k in range(0, len(pts), 800):
        chunk = pts[k:k + 800]
        g = {'points': [[round(b, 7), round(a, 7)] for a, b in chunk], 'spatialReference': {'wkid': 4326}}
        q = urllib.parse.urlencode({'geometry': json.dumps(g), 'geometryType': 'esriGeometryMultipoint',
                                    'returnFirstValueOnly': 'true', 'interpolation': 'RSP_BilinearInterpolation', 'f': 'json'}).encode()
        s = fc.http(USGS, q, timeout=120, tries=4, wait=10)['samples']
        s.sort(key=lambda v: v['locationId'])
        assert len(s) == len(chunk), 'USGS returned fewer samples than asked'
        out += [float(v['value']) for v in s]
        print(f'  terrain {len(out)}/{len(pts)}', flush=True); time.sleep(.4)
    return out

def extra_query(s, w, n, e):
    b = f'{s},{w},{n},{e}'
    q = (f'[out:json][timeout:90];(nwr["name"]({b});way["waterway"]({b});nwr["historic"]({b});way["barrier"~"wall|hedge"]({b});'
         f'way["highway"]({b});nwr["building:part"]({b}););out body center;>;out skel qt;')
    return fc.http(fc.OVERPASS, urllib.parse.urlencode({'data': q}).encode(), tries=5, wait=30)

def smooth(h, nx, nz):  # light 3x3 mean only: the source is already bare earth
    at = lambda i, j: h[min(max(j, 0), nz - 1) * nx + min(max(i, 0), nx - 1)]
    return [sum(at(i + a, j + b) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9 for j in range(nz) for i in range(nx)]

def main():
    dlat, dlon = R / 110574.0, R / (111320.0 * math.cos(math.radians(LAT0)))
    s, w, n, e = LAT0 - dlat, LON0 - dlon, LAT0 + dlat, LON0 + dlon
    proj = fc.Proj(LAT0, LON0)
    osm = cached('osm.json', lambda: fc.overpass(s, w, n, e))
    extra = cached('osm_extra.json', lambda: extra_query(s, w, n, e))
    fc.ground_filter = smooth
    d = fc.bake(osm, proj, [round(v, 6) for v in (s, w, n, e)], 'caltech', GRID,
                lambda *a: cached('usgs.json', lambda: usgs(*a)))
    # the 0.1 m rounding of make_terrain is too coarse for lawns: redo it at 1 cm
    t = d['terrain']; h = smooth(json.load(open(os.path.join(RAW, 'usgs.json'))), GRID, GRID)
    t['h'] = h; zero = fc.bilinear(t, 0, 0); t['h'] = [round(v - zero, 2) for v in h]
    d['credits'] = CREDITS
    for b in d['buildings']:
        if b['id'] in HEIGHTS: b['h'] = HEIGHTS[b['id']]
    nodes = {el['id']: proj(el['lat'], el['lon']) for el in extra['elements'] if el['type'] == 'node'}
    d['named'], d['barriers'], d['streams'] = [], [], []
    for el in extra['elements']:
        tg = el.get('tags') or {}
        if el['type'] != 'way': continue
        p = [nodes[i] for i in el['nodes'] if i in nodes]
        if len(p) < 2: continue
        line = fc.flat(fc.simplify_line(p, 0.4)) if p[0] != p[-1] else fc.flat(fc.simplify_ring(p, 0.4) + [p[0]])
        if tg.get('name') and 'highway' in tg: d['named'].append({'name': tg['name'], 'k': tg['highway'], 'p': line})
        if tg.get('barrier') in ('wall', 'hedge', 'retaining_wall'):
            d['barriers'].append({'k': tg['barrier'], 'h': fc.num(tg.get('height')) or (1.1 if tg['barrier'] == 'hedge' else 0.9), 'p': line})
        if tg.get('waterway') == 'stream': d['streams'].append(line)
    out = os.path.join(ROOT, 'data', 'caltech.json')
    json.dump(d, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
    print({k: len(v) for k, v in d.items() if isinstance(v, list)}, os.path.getsize(out) // 1024, 'KB',
          'terrain', min(t['h']), max(t['h']))

if __name__ == '__main__': main()
