"""Castles: the same footprint and heights as the game's castle (so walls, gates and hit areas still line up)."""
from ttlib import *


def stones(part, slot, w, h, d, x, y, z, face_z):
    """High detail: individual stones standing slightly out of a wall face."""
    if not hi():
        return
    rows = max(2, int(h / .22))
    cols = max(2, int(w / .32))
    for r in range(rows):
        off = (.5 if r % 2 else 0)
        for c in range(cols):
            if random.random() < .55:
                continue
            sx = x - w / 2 + (c + off) * w / cols + w / cols / 2
            if abs(sx - x) > w / 2 - .06:
                continue
            sy = y - h / 2 + r * h / rows + h / rows / 2
            box(part, slot, w / cols * random.uniform(.7, .9), h / rows * .8, .03, sx, sy, z + face_z * (d / 2 + .012), bevel=.5)


def tower(part, x, z, h, roof_kind, front=False):
    w = .95
    box(part, 'wall', w, h, w, x, h / 2, z, tile=1)
    if not lo():
        box(part, 'trim', w + .08, .12, w + .08, x, .06, z)
        box(part, 'trim', w + .06, .08, w + .06, x, h * .55, z)
        box(part, 'trim', w + .1, .1, w + .1, x, h - .02, z)
    if hi():
        # corner stones up the tower
        n = int(h / .4)
        for i in range(n):
            for e, f in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                if (i + (e > 0) + (f > 0)) % 2:
                    box(part, 'stone', .14, .3, .14, x + e * (w / 2 - .04), .25 + i * .4, z + f * (w / 2 - .04))
    # crenellations
    for e, f in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        box(part, 'wall', .2, .24, .2, x + e * .33, h + .12, z + f * .33, tile=1)
    if not lo():
        for e, f in ((0, -1), (0, 1), (-1, 0), (1, 0)):
            box(part, 'wall', .16, .2, .16, x + e * .35, h + .1, z + f * .35, tile=1)
    # arrow slit
    oz = 1 if z > 0 else -1
    box(part, 'dark', .1 if not lo() else .22, .34, .06, x, h * .62, z + oz * (.48 if not hi() else .54), bevel=0)
    # roofs: three kinds, the game picks one per map
    top = h + .24
    if roof_kind == 'cone':
        if lo():
            cone('roof_cone', 'roof', .68, 1.2, x, top + .6, z, seg=4, tile=4, roof=True)
        else:
            cone('roof_cone', 'roof', .68, 1.25, x, top + .66, z, tile=4, roof=True)
            box('roof_cone', 'roof', 1.0, .08, 1.0, x, top + .04, z, tile=4, roof=True)
            if hi():
                box('roof_cone', 'gold', .06, .22, .06, x, top + 1.38, z)
                box('roof_cone', 'gold', .1, .1, .1, x, top + 1.52, z)
    elif roof_kind == 'dome':
        steps = pick(4, 5, 7)
        for i in range(steps):
            f = 1 - i / steps * .9
            box('roof_dome', 'roof', .95 * f, 1.2 / steps, .95 * f, x, top + i * 1.15 / steps, z, tile=4, roof=True)
    else:
        box('roof_flat', 'roof', 1.02, .18, 1.02, x, top, z, tile=4, roof=True)
        for e, f in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            box('roof_flat', 'trim', .08, .3, .08, x + e * .41, top + .2, z + f * .41)


def castle(lv, enemy=False):
    """lv 1 or 2 (taller keep). Player castle faces -z (towards the enemy)."""
    kh = 2.6 + (.5 if lv > 1 else 0)
    fz = -1
    P = 'base'
    # plinth
    if hi():
        box(P, 'trim', 3.5, .3, 3.5, 0, .15, 0)
        box(P, 'wall', 3.2, .12, 3.2, 0, .36, 0, tile=1)
    else:
        box(P, 'wall', 3.5, .3, 3.5, 0, .15, 0, tile=1)
    # keep body
    box(P, 'wall', 2.7, kh - .3, 2.2, 0, (kh - .3) / 2 + .3, 0, tile=1)
    stones(P, 'wall', 2.7, kh - .3, 2.2, 0, (kh - .3) / 2 + .3, 0, -1)
    stones(P, 'wall', 2.7, kh - .3, 2.2, 0, (kh - .3) / 2 + .3, 0, 1)
    box(P, 'trim', 2.8, .14, 2.3, 0, kh + .02, 0)
    # battlements
    for i in range(6):
        x = -1.2 + i * .48
        for z in (-1.05, 1.05):
            box(P, 'wall', .24, .26, .12, x, kh + .22, z, tile=1)
    # windows with frames (med/high)
    for sx in (-.7, .7):
        box(P, 'dark', .26, .4, .06, sx, 2.0, fz * 1.11, bevel=0)
        box(P, 'dark', .26, .4, .06, sx, 2.0, -fz * 1.11, bevel=0)
        if not lo():
            box(P, 'trim', .34, .06, .1, sx, 1.78, fz * 1.12)
            box(P, 'trim', .34, .06, .1, sx, 1.78, -fz * 1.12)
            if hi():
                box(P, 'trim', .3, .16, .08, sx, 2.25, fz * 1.12, rx=0)
    # main door on the keep
    box(P, 'door', .9, 1.3, .06, 0, .95, fz * 1.11, tile=9)
    box(P, 'trim', 1.05, .12, .08, 0, 1.65, fz * 1.12)
    if not lo():
        for sx in (-1, 1):
            box(P, 'trim', .1, 1.4, .1, sx * .5, .95, fz * 1.13)
        if hi():
            for x, y in ((-.4, 1.66), (-.22, 1.74), (0, 1.78), (.22, 1.74), (.4, 1.66)):
                box(P, 'trim', .2, .1, .1, x, y, fz * 1.13)
            for sx in (-1, 1):
                for y in (.6, 1.25):
                    box(P, 'metal', .3, .05, .02, sx * .2, y, fz * 1.15)
    # corner towers (front ones a little taller)
    for sx in (-1, 1):
        for sz in (-1, 1):
            h = 3.6 + (.5 if sz == fz else 0)
            for rk in ('cone', 'dome', 'flat'):
                pass
            tower(P, sx * 1.35, sz * 1.05, h, 'cone')
    # roofs for the other styles are separate parts
    for rk in ('dome', 'flat'):
        for sx in (-1, 1):
            for sz in (-1, 1):
                h = 3.6 + (.5 if sz == fz else 0)
                _roof_only(rk, sx * 1.35, sz * 1.05, h)
    # central tower
    box(P, 'wall', 1.1, 1.1, .9, 0, kh + .55, 0, tile=1)
    box(P, 'dark', .42, .62, .06, 0, kh + .4, fz * .46, bevel=0)
    box(P, 'dark', .3, .12, .07, 0, kh + .75, fz * .46, bevel=0)
    for i in range(4):
        f = 1 - i * .25
        box('roof', 'roof', 1.25 * f, .2, 1.05, 0, kh + 1.2 + i * .2, 0, tile=4, roof=True)
    # flag pole and flag
    cyl(P, 'wood', .035, 1.3, 0, kh + 2.4, 0, seg=pick(4, 6, 10), tile=0)
    if lo():
        box('roof', 'flag', .7, .42, .04, .37, kh + 2.8, 0, tile=8, roof=True)
    else:
        n = pick(1, 3, 5)
        for i in range(n):
            t = (i + .5) / n
            box('roof', 'flag', .72 / n + .005, .42, .04, .04 + t * .72, kh + 2.8, (.05 if i % 2 else -.02) * t, tile=8, roof=True)
        box(P, 'gold', .1, .1, .1, 0, kh + 3.1, 0)
    # gold trim from level 3 (separate part, game adds it when lv>=3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            h = 3.6 + (.5 if sz == fz else 0)
            ball('gold3', 'gold', .1, sx * 1.35, 4.9 if lo() else h + .5, sz * 1.05)
    # enemy skull over the door (separate part)
    ball('skull', 'skull', .16, 0, kh + .75, fz * .62, sx=1, sy=.95, sz=.9)
    box('skull', 'eye', .08, .06, .02, -.07, kh + .78, fz * .76, bevel=0)
    box('skull', 'eye', .08, .06, .02, .07, kh + .78, fz * .76, bevel=0)
    # ivy and extra detail on high
    if hi():
        for i in range(8):
            x = random.uniform(-1.3, 1.3)
            y = random.uniform(.4, 1.6)
            ball(P, 'moss', random.uniform(.05, .1), x, y, fz * 1.12, sz=.4)


def _roof_only(kind, x, z, h):
    top = h + .24
    if kind == 'dome':
        steps = pick(4, 5, 7)
        for i in range(steps):
            f = 1 - i / steps * .9
            box('roof_dome', 'roof', .95 * f, 1.2 / steps, .95 * f, x, top + i * 1.15 / steps, z, tile=4, roof=True)
        box('roof_dome', 'trim', .06, .3, .06, x, top + 1.25, z)
    else:
        box('roof_flat', 'roof', 1.02, .18, 1.02, x, top, z, tile=4, roof=True)
        for e, f in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            box('roof_flat', 'trim', .08, .3, .08, x + e * .41, top + .2, z + f * .41)


def gate():
    """The gate door (the game recolours it per map; wood shown here)."""
    P = 'gate'
    box(P, 'door', 1.02, 1.95, .3, 0, .98, 0, tile=9)
    for y in (.4, 1.5):
        box(P, 'metal', 1.1, .12, .34, 0, y, 0, tile=0)
        if not lo():
            for x in (-.4, -.13, .13, .4):
                ball(P, 'metal', .035, x, y, -.18)
    box(P, 'wall', 1.3, .24, .4, 0, 2.05, 0, tile=1 if lo() else 0)
    if hi():
        box(P, 'metal', .12, .2, .06, .3, 1.0, -.17)
        cyl(P, 'metal', .06, .03, .3, .92, -.2, rx=math.pi / 2, seg=12)


BUILD = {}
for lv in (1, 2):
    BUILD[f'castle{lv}'] = (lambda lv=lv: castle(lv), dict(cam_dist=9, cam_h=4, target=(0, 2, 0)))
BUILD['gate'] = (gate, dict(cam_dist=3.5, cam_h=1, target=(0, 1, 0)))
