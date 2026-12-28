"""Builds every Tower Tantrum model at low, med and high detail and writes models/<style>.json.

Run with Blender's Python:  python3 blender/build.py [only=name,name] [style=low,med,high] [preview=1]
"""
import sys, os, json, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ttlib as T

args = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
ONLY = set(args['only'].split(',')) if 'only' in args else None
STYLES = args.get('style', 'low,med,high').split(',')
PREVIEW = args.get('preview') == '1'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models')
os.makedirs(OUT, exist_ok=True)

MODULES = [m for m in args.get('mods', 'm_castle,m_towers,m_scenery,m_people').split(',') if m]
RECIPES = {}
for m in MODULES:
    try:
        mod = importlib.import_module(m)
    except ModuleNotFoundError:
        continue
    RECIPES.update(mod.BUILD)

for style in STYLES:
    path = os.path.join(OUT, f'{style}.json')
    data = json.load(open(path)) if (ONLY and os.path.exists(path)) else {}
    tris = 0
    for name, rec in RECIPES.items():
        fn, pv = rec[0], rec[1]
        if len(rec) > 2 and not rec[2] and style != 'low':
            data.pop(name, None)
            continue
        if ONLY and name not in ONLY:
            continue
        t0 = time.time()
        T.start(style)
        T.model(name)
        T.GROUND = not (name.startswith(('hum_', 'h_', 'w_')) or name in ('cape', 'shield', 'hollow'))
        fn()
        T.bake_ao()
        data[name] = T.collect()
        n = T.tri_count({name: data[name]})
        tris += n
        if PREVIEW:
            T.preview(f'/tmp/prev/{name}_{style}.png', **pv)
        print(f'{style:5s} {name:18s} {n:7d} tris  {time.time()-t0:5.1f}s', flush=True)
    json.dump(data, open(path, 'w'), separators=(',', ':'))
    print(style, 'total', T.tri_count(data), 'tris', os.path.getsize(path) // 1024, 'KB', flush=True)
