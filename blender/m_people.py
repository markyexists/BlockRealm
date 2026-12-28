"""People: the body parts every hero, soldier and humanoid enemy is made of, plus helmets, weapons and the Hollow King's gear.

Parts line up with the game's animation pivots:
  torso + head : in body space (feet at y=0), head centred at y=1.54
  leg          : hip pivot at the top (y=0), foot at y=-0.72
  arm          : shoulder pivot at the top (y=0), hand at y=-0.6, weapons point along +z
"""
from ttlib import *

TT = -1  # "use the unit's tunic tile" (the game fills it in)
LOCAL_MODELS.update(['hum_torso', 'hum_head', 'hum_leg', 'hum_arm', 'cape', 'shield', 'hollow', 'h_steel', 'h_crown', 'h_hood', 'h_plate', 'h_hair', 'h_mage',
                     'w_sword', 'w_bow', 'w_spear', 'w_axe', 'w_club', 'w_staffw', 'w_mace', 'w_hammer', 'w_daggers'])


# ------------------------------------------------------------------ body
def torso():
    P = 'torso'
    if lo():
        box(P, 'tunic', .5, .6, .28, 0, 1.03, 0, tile=TT)
        box(P, 'belt', .52, .08, .3, 0, .77, 0)
        box(P, 'gold', .07, .06, .02, 0, .77, .162)
        box(P, 'tunic', .26, .06, .3, 0, 1.33, 0, tile=TT)
        return
    # tapered tunic: shoulders wider than the waist
    rbox(P, 'tunic', .5, .34, .28, 0, 1.17, 0, tile=TT, round_=.25)
    rbox(P, 'tunic', .44, .32, .26, 0, .9, 0, tile=TT, round_=.25)
    box(P, 'belt', .48, .08, .29, 0, .77, 0)
    box(P, 'gold', .08, .07, .03, 0, .77, .15)
    cyl(P, 'skin', .08, .08, 0, 1.36, 0, seg=pick(4, 8, 12))
    box(P, 'tunic', .3, .05, .29, 0, 1.33, 0, tile=TT)
    if hi():
        # collar, tunic hem and a little pouch
        cyl(P, 'tunic', .12, .05, 0, 1.335, .01, seg=14, tile=TT)
        rbox(P, 'tunic', .46, .1, .28, 0, .7, 0, tile=TT, round_=.3)
        rbox(P, 'belt', .1, .1, .06, .16, .74, .16, round_=.4)
        for sx in (-1, 1):
            rbox(P, 'tunic', .16, .1, .26, sx * .23, 1.3, 0, tile=TT, round_=.5)


def head():
    P = 'torso'
    y = 1.54
    if lo():
        box(P, 'skin', .38, .38, .38, 0, y, 0)
        for sx in (-1, 1):
            box(P, 'white', .09, .075, .02, sx * .09, 1.57, .193, bevel=0)
            box(P, 'eye', .045, .06, .02, sx * .08, 1.565, .199, bevel=0)
            box(P, 'brow', .1, .025, .02, sx * .09, 1.627, .196, bevel=0)
        box(P, 'skind', .05, .06, .05, 0, 1.515, .205, bevel=0)
        box(P, 'mouth', .12, .025, .02, 0, 1.455, .195, bevel=0)
        return
    rbox(P, 'skin', .38, .38, .37, 0, y, 0, round_=.55 if med() else .7)
    if hi():
        rbox(P, 'skin', .3, .1, .3, 0, 1.41, .02, round_=.8)  # jaw
        for sx in (-1, 1):
            rbox(P, 'skin', .05, .1, .08, sx * .19, 1.55, 0, round_=.8)  # ears
    for sx in (-1, 1):
        if med():
            box(P, 'white', .085, .07, .02, sx * .085, 1.57, .186, bevel=0)
            box(P, 'eye', .045, .055, .02, sx * .08, 1.567, .193, bevel=0)
        else:
            ball(P, 'white', .042, sx * .082, 1.572, .17, sx=1.1, sz=.45)
            ball(P, 'eye', .022, sx * .08, 1.57, .19, sz=.5)
        box(P, 'brow', .1, .025, .03, sx * .085, 1.628, .185, rz=-sx * .12, bevel=0)
    rbox(P, 'skind', .055, .07, .06, 0, 1.52, .195, round_=.6)
    if hi():
        rbox(P, 'mouth', .12, .025, .03, 0, 1.455, .182, round_=.5)
    else:
        box(P, 'mouth', .12, .025, .02, 0, 1.455, .19, bevel=0)


def leg():
    P = 'leg'
    if lo():
        box(P, 'pants', .2, .56, .22, 0, -.28, 0)
        box(P, 'boot', .22, .16, .27, 0, -.64, .02)
        return
    cyl(P, 'pants', .1, .32, 0, -.16, 0, r2=.105, seg=pick(4, 8, 12))
    cyl(P, 'pants', .085, .3, 0, -.45, 0, r2=.095, seg=pick(4, 8, 12))
    rbox(P, 'boot', .19, .2, .2, 0, -.62, 0, round_=.35)
    rbox(P, 'boot', .18, .1, .16, 0, -.67, .1, round_=.5)
    if hi():
        cyl(P, 'boot', .105, .05, 0, -.52, 0, seg=12)
        box(P, 'boot', .2, .03, .3, 0, -.705, .05, bevel=.5)
        ball(P, 'pants', .085, 0, -.31, .02, sz=.7)


def arm():
    P = 'arm'
    if lo():
        box(P, 'tunic', .16, .28, .18, 0, -.12, 0, tile=TT)
        box(P, 'skin', .14, .32, .16, 0, -.42, 0)
        return
    ball(P, 'tunic', .09, 0, -.02, 0, tile=TT)
    cyl(P, 'tunic', .085, .26, 0, -.12, 0, r2=.08, seg=pick(4, 8, 12), tile=TT)
    cyl(P, 'skin', .065, .26, 0, -.38, 0, r2=.07, seg=pick(4, 8, 12))
    rbox(P, 'skin', .12, .13, .13, 0, -.56, .01, round_=.6)
    if hi():
        cyl(P, 'tunic', .085, .05, 0, -.26, 0, seg=12, tile=TT)
        rbox(P, 'skin', .04, .07, .05, .06, -.53, .06, round_=.6)  # thumb


# ------------------------------------------------------------------ helmets (body space, sit on the head)
def h_steel():
    if lo():
        box('h', 'steel', .42, .18, .42, 0, 1.77, 0); box('h', 'steel', .46, .04, .46, 0, 1.69, 0); box('h', 'steel', .04, .14, .03, 0, 1.61, .2)
        return
    ball('h', 'steel', .225, 0, 1.68, 0, sy=.85)
    cyl('h', 'steel', .24, .05, 0, 1.68, 0, seg=pick(4, 12, 20))
    box('h', 'steel', .045, .16, .04, 0, 1.6, .22)
    if hi():
        box('h', 'steel', .03, .2, .38, 0, 1.86, 0, bevel=.5)


def h_crown():
    if lo():
        box('h', 'hair', .4, .1, .4, 0, 1.76, 0); box('h', 'crown', .42, .06, .42, 0, 1.8, 0)
        for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            box('h', 'crown', .08, .13, .08, a * .16, 1.88, c * .16)
        return
    rbox('h', 'hair', .4, .1, .39, 0, 1.75, 0, round_=.6)
    cyl('h', 'crown', .2, .08, 0, 1.8, 0, seg=pick(4, 10, 20))
    n = pick(4, 5, 8)
    for i in range(n):
        a = i / n * math.tau
        cone('h', 'crown', .045, .14, math.sin(a) * .18, 1.9, math.cos(a) * .18, seg=pick(4, 4, 6))
        if hi():
            ball('h', 'glow', .025, math.sin(a) * .2, 1.8, math.cos(a) * .2)


def h_hood():
    if lo():
        box('h', 'hood', .42, .2, .42, 0, 1.76, 0); box('h', 'hood', .44, .1, .1, 0, 1.66, -.18)
        return
    ball('h', 'hood', .235, 0, 1.64, -.02, sy=1.02, sz=1.05)
    cone('h', 'hood', .12, .2, 0, 1.78, -.2, rx=-1.0)
    box('h', 'hood', .44, .1, .12, 0, 1.4, -.05)


def h_plate():
    if lo():
        box('h', 'steel', .44, .44, .44, 0, 1.56, 0); box('h', 'eye', .3, .04, .02, 0, 1.58, .225, bevel=0); box('h', 'flag', .05, .2, .25, 0, 1.86, 0)
        return
    rbox('h', 'steel', .44, .46, .44, 0, 1.57, 0, round_=.35)
    box('h', 'eye', .3, .04, .03, 0, 1.58, .222, bevel=0)
    box('h', 'steel', .04, .3, .04, 0, 1.5, .23)
    rbox('h', 'flag', .06, .22, .3, 0, 1.86, -.02, round_=.5)


def h_hair():
    if lo():
        box('h', 'hair', .4, .12, .4, 0, 1.77, 0)
        return
    ball('h', 'hair', .205, 0, 1.68, -.01, sy=.62)
    rbox('h', 'hair', .4, .2, .1, 0, 1.6, -.16, round_=.5)
    if hi():
        for i in range(5):
            box('h', 'hair', .09, .06, .1, -.16 + i * .08, 1.73, .17, rx=.4, bevel=.5)


def h_mage():
    if lo():
        box('h', 'hat', .74, .05, .74, 0, 1.74, 0); box('h', 'gold', .46, .1, .46, 0, 1.82, 0)
        for i, (w, y, z, x) in enumerate(((.42, 1.97, 0, 0), (.34, 2.17, -.03, 0), (.26, 2.36, -.08, .01), (.18, 2.53, -.15, .03), (.12, 2.64, -.26, .05))):
            box('h', 'hat' if i % 2 == 0 else 'hatb', w, .22, w, x, y, z)
        return
    cyl('h', 'hat', .38, .04, 0, 1.74, 0, seg=pick(4, 14, 24))
    cyl('h', 'gold', .22, .08, 0, 1.8, 0, seg=pick(4, 12, 20))
    # bent cone made of stacked rings
    rings = pick(1, 5, 9)
    for i in range(rings):
        t = i / rings
        r0 = .21 * (1 - t) + .02
        r1 = .21 * (1 - (i + 1) / rings) + .015
        hh = .85 / rings
        cyl('h', 'hat' if i % 2 == 0 else 'hatb', r0, hh, .05 * t * t, 1.86 + t * .85 + hh / 2, -.35 * t * t, r2=r1, seg=pick(4, 10, 16), bevel=0)
    if hi():
        for x, y, z in ((.12, 2.2, .15), (-.1, 2.02, .18), (.02, 2.4, .1)):
            box('h', 'gold', .05, .05, .02, x, y, z, rz=.785)


# ------------------------------------------------------------------ weapons (arm space: hand at y=-0.6, pointing +z)
def w_sword():
    P = 'w'
    if lo():
        box(P, 'lea', .05, .05, .16, 0, -.6, .04); box(P, 'steel', .26, .05, .06, 0, -.6, .14); box(P, 'blade', .06, .035, .7, 0, -.6, .52)
        return
    cyl(P, 'lea', .025, .18, 0, -.6, .03, rx=math.pi / 2, seg=pick(4, 6, 10))
    ball(P, 'gold', .035, 0, -.6, -.07)
    box(P, 'steel', .28, .05, .05, 0, -.6, .14)
    blade = [(-.03, 0, .17), (.03, 0, .17), (.03, 0, .8), (0, 0, .88), (-.03, 0, .8)]
    v = [(x, y - .6 + .012, z) for x, y, z in blade] + [(x, y - .6 - .012, z) for x, y, z in blade]
    f = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)]
    mesh_from(P, 'blade', v, f, smooth=30)
    if hi():
        box(P, 'steel', .008, .01, .6, 0, -.6 + .013, .48, bevel=0)


def w_bow():
    P = 'w'
    if lo():
        box(P, 'wood', .05, .95, .05, 0, -.55, .14); box(P, 'string', .012, .9, .012, 0, -.55, .06)
        return
    n = pick(1, 6, 10)
    pts = []
    for i in range(n + 1):
        t = i / n * 2 - 1
        pts.append((t * .48, .14 + .1 * (1 - t * t)))
    for i in range(n):
        (y0, z0), (y1, z1) = pts[i], pts[i + 1]
        l = math.hypot(y1 - y0, z1 - z0)
        ang = math.atan2(z1 - z0, y1 - y0)
        cyl(P, 'wood', .022 if hi() else .025, l + .01, 0, -.55 + (y0 + y1) / 2, (z0 + z1) / 2, rx=ang, seg=pick(4, 6, 8), bevel=0)
    cyl(P, 'string', .006, .96, 0, -.55, .14, seg=4, bevel=0)
    rbox(P, 'lea', .06, .12, .06, 0, -.55, .24, round_=.5)


def w_spear():
    P = 'w'
    cyl(P, 'wood', .025, 1.5, 0, -.6, .45, rx=math.pi / 2, seg=pick(4, 6, 8))
    if lo():
        box(P, 'steel', .09, .09, .22, 0, -.6, 1.25)
    else:
        cone(P, 'steel', .06, .28, 0, -.6, 1.33, rx=math.pi / 2, seg=pick(4, 4, 6))
        cyl(P, 'steel', .035, .06, 0, -.6, 1.18, rx=math.pi / 2, seg=8)


def w_axe():
    P = 'w'
    cyl(P, 'lea', .03, .62, 0, -.6, .3, rx=math.pi / 2, seg=pick(4, 6, 8))
    if lo():
        box(P, 'steel', .05, .3, .22, 0, -.6, .58)
    else:
        v = [(0, -.6 + .02, .5), (0, -.6 + .2, .68), (0, -.6 - .2, .68), (0, -.6 - .02, .5)]
        verts = [(x + .025, y, z) for x, y, z in v] + [(x - .025, y, z) for x, y, z in v]
        mesh_from(P, 'steel', verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])


def w_club():
    P = 'w'
    cyl(P, 'lea', .04, .5, 0, -.58, .28, rx=math.pi / 2, seg=pick(4, 6, 8))
    rbox(P, 'wood', .2, .2, .3, 0, -.58, .58, round_=.6)
    if hi():
        for a in range(5):
            cone(P, 'steel', .025, .08, math.sin(a * 1.3) * .1, -.58 + math.cos(a * 1.3) * .1, .6, rx=math.cos(a * 1.3) * 1.5, rz=-math.sin(a * 1.3) * 1.5, seg=4)


def w_staffw():
    P = 'w'
    cyl(P, 'wood', .028, 1.3, 0, -.6, .4, rx=math.pi / 2, seg=pick(4, 6, 8))
    if lo():
        box(P, 'orb', .16, .16, .16, 0, -.6, 1.1)
    else:
        ball(P, 'orb', .09, 0, -.6, 1.12)
        for a in range(3):
            box(P, 'wood', .02, .02, .14, math.sin(a * 2.09) * .06, -.6 + math.cos(a * 2.09) * .06, 1.06, bevel=0)


def w_mace():
    P = 'w'
    cyl(P, 'lea', .03, .6, 0, -.6, .3, rx=math.pi / 2, seg=pick(4, 6, 8))
    ball(P, 'metal', .12, 0, -.6, .66)
    if not lo():
        for a in range(6):
            cone(P, 'metal', .03, .1, math.sin(a * 1.05) * .12, -.6 + math.cos(a * 1.05) * .12, .66, rx=math.cos(a * 1.05) * 1.57, rz=-math.sin(a * 1.05) * 1.57, seg=4)


def w_hammer():
    P = 'w'
    cyl(P, 'lea', .035, 1.0, 0, -.6, .35, rx=math.pi / 2, seg=pick(4, 6, 8))
    rbox(P, 'metal', .32, .32, .45, 0, -.6, .85, round_=.2)


def w_daggers():
    P = 'w'
    box(P, 'lea', .05, .05, .12, 0, -.6, .04)
    if lo():
        box(P, 'blade', .05, .04, .42, 0, -.6, .3)
    else:
        cone(P, 'blade', .035, .42, 0, -.6, .32, rx=math.pi / 2, seg=4)


def shield():
    P = 's'
    if lo():
        box(P, 'shield', .05, .52, .42, -.1, -.42, .06, tile=8)
        box(P, 'metal', .06, .12, .12, -.13, -.42, .06)
        return
    # a heater shield
    w, hh = .22, .3
    pts = [(0, hh), (w, hh * .9), (w, -hh * .2), (0, -hh), (-w, -hh * .2), (-w, hh * .9)]
    verts = [(-.08, -.42 + y, .06 + x) for x, y in pts] + [(-.13, -.42 + y, .06 + x) for x, y in pts]
    faces = [tuple(range(6)), tuple(range(11, 5, -1))] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)]
    mesh_from(P, 'shield', verts, faces, tile=8)
    ball(P, 'metal', .05, -.14, -.4, .06, sx=.5)
    if hi():
        for i in range(6):
            a, b = pts[i], pts[(i + 1) % 6]
            l = math.hypot(b[0] - a[0], b[1] - a[1])
            ang = math.atan2(b[1] - a[1], b[0] - a[0])
            box(P, 'metal', .06, .03, l, -.105, -.42 + (a[1] + b[1]) / 2, .06 + (a[0] + b[0]) / 2, rx=-ang, bevel=0)


def cape():
    P = 'cape'
    if lo():
        box(P, 'cape', .48, .86, .04, 0, 1.0, -.18, rx=.1, tile=8)
        return
    cols, rows = pick(1, 4, 7), pick(1, 4, 7)
    verts = []
    for r in range(rows + 1):
        t = r / rows
        for c in range(cols + 1):
            s = c / cols * 2 - 1
            w = .25 + t * .07
            z = -.17 - t * .1 - (1 - s * s) * .03 * t + math.sin(s * 3 + t * 2) * .015 * t
            verts.append((s * w, 1.36 - t * .9, z))
    faces = []
    for r in range(rows):
        for c in range(cols):
            a = r * (cols + 1) + c
            faces.append((a, a + 1, a + cols + 2, a + cols + 1))
            faces.append((a + cols + 1, a + cols + 2, a + 1, a))
    mesh_from(P, 'cape', verts, faces, tile=8, smooth=50)


# ------------------------------------------------------------------ the Hollow King's gear (fixed colours)
def hollow():
    D, G = 'hd', 'hg'
    for s in (-1, 1):
        for k in range(3):
            box(G, 'v1' if k != 1 else 'v2', .06, .05, .03, s * (.05 + k * .045), 1.6 + k * .022, .212, bevel=0)
        for k in range(3):
            rbox(D, 'hst', .16, .035, .05, s * .19, 1.2 - k * .1, .19, round_=.5)
        # curved horns
        segs = pick(5, 7, 12)
        for i in range(segs):
            t = i / (segs - 1)
            x = .24 + t * .2 - t * t * .06
            y = 1.82 + t * .62
            r = .075 * (1 - t * .65)
            if lo():
                box(D, 'hdk', r * 1.7, .14, r * 1.7, s * x, y, 0)
            else:
                cyl(D, 'hdk', r, .62 / segs + .03, s * x, y, 0, r2=r * .9, seg=pick(4, 8, 10), rz=-s * (.5 - t * .55), bevel=0)
        ball(G, 'v1', .04, s * .36, 2.48, 0)
        # shoulders with spikes
        rbox(D, 'hdk', .44, .14, .46, s * .42, 1.42, 0, round_=.4)
        rbox(D, 'hst', .34, .1, .36, s * .45, 1.53, 0, round_=.4)
        for k in range(3):
            cone(D, 'hst', .05, .22 - .03 * k, s * (.36 + .12 * k), 1.68 - .04 * k, (k - 1) * .12, seg=pick(4, 6, 8))
            ball(G, 'v1', .025, s * (.36 + .12 * k), 1.8 - .055 * k, (k - 1) * .12)
    box(D, 'hvoid', .28, .36, .05, 0, 1.1, .165, bevel=0)
    ball(G, 'v1', .08, 0, 1.1, .19, sz=.4)
    box(G, 'v2', .07, .12, .055, 0, 1.1, .2, bevel=0)
    rbox(G, 'hgd', .6, .05, .4, 0, .78, 0, round_=.5)
    for x, z, h in ((0, .2, .36), (-.14, .17, .22), (.14, .17, .22), (-.2, -.1, .22), (.2, -.1, .22), (0, -.2, .3)):
        cone(D, 'hst', .045, h, x, 1.8 + h / 2, z, seg=pick(4, 6, 8))
    box(G, 'v1', .09, .11, .05, 0, 1.87, .235, bevel=0)
    for k in range(4):
        rbox(D, 'hst', .08, .22, .08, 0, 1.28 - k * .2, -.26, round_=.5)
    # the void blade (arm space)
    cyl('hwd', 'hdk', .035, .42, 0, -.6, .06, rx=math.pi / 2, seg=pick(4, 6, 10))
    rbox('hwd', 'hst', .5, .1, .1, 0, -.6, .28, round_=.4)
    for s in (-1, 1):
        cone('hwd', 'hst', .06, .22, s * .27, -.6, .36, rx=math.pi / 2, seg=pick(4, 6, 8))
    ball('hwg', 'v1', .07, 0, -.6, .28)
    blade = [(-.04, .2), (.04, .2), (.05, .9), (0, 1.62), (-.05, .9)]
    v = [(x, -.6 + .03, z) for x, z in blade] + [(x, -.6 - .03, z) for x, z in blade]
    f = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)]
    mesh_from('hwg', 'v1', v, f, smooth=30)
    for z in (.55, .85, 1.1):
        for s in (-1, 1):
            cone('hwg', 'v2', .03, .12, 0, -.6 + s * .1, z, rx=-s * 1.57 + (0 if s > 0 else 3.14), seg=4)
    # stolen gems circling him
    GM = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']
    for k in range(12):
        t = k / 12 * math.tau
        R = .98 + .1 * (k % 3)
        y = 1.15 + math.sin(t * 2) * .3
        if lo():
            box('hsh', GM[k % 6], .09, .14, .09, math.cos(t) * R, y, math.sin(t) * R, ry=t)
        else:
            cyl('hsh', GM[k % 6], .055, .1, math.cos(t) * R, y, math.sin(t) * R, seg=6, bevel=0)
            cone('hsh', GM[k % 6], .055, .08, math.cos(t) * R, y + .09, math.sin(t) * R, seg=6)
            cone('hsh', GM[k % 6], .055, .08, math.cos(t) * R, y - .09, math.sin(t) * R, seg=6, rx=math.pi)


def person():
    torso(); head(); h_steel(); cape()
    for nm, sx in (('lL', -.12), ('lR', .12)):
        pass


BUILD = {
    'hum_torso': (torso, dict(cam_dist=2.2, cam_h=.4, target=(0, 1.1, 0))),
    'hum_head': (head, dict(cam_dist=1.2, cam_h=.1, target=(0, 1.55, 0), yaw=20)),
    'hum_leg': (leg, dict(cam_dist=1.5, cam_h=.2, target=(0, -.35, 0))),
    'hum_arm': (arm, dict(cam_dist=1.5, cam_h=.2, target=(0, -.3, 0))),
    'cape': (cape, dict(cam_dist=2.2, cam_h=.4, target=(0, 1.0, 0), yaw=150)),
    'shield': (shield, dict(cam_dist=1.5, cam_h=.2, target=(-.1, -.4, .06), yaw=-80)),
    'hollow': (hollow, dict(cam_dist=3.2, cam_h=.6, target=(0, 1.5, 0))),
}
for nm, fn in dict(h_steel=h_steel, h_crown=h_crown, h_hood=h_hood, h_plate=h_plate, h_hair=h_hair, h_mage=h_mage).items():
    BUILD[nm] = (fn, dict(cam_dist=1.4, cam_h=.4, target=(0, 1.75, 0)))
for nm, fn in dict(w_sword=w_sword, w_bow=w_bow, w_spear=w_spear, w_axe=w_axe, w_club=w_club, w_staffw=w_staffw, w_mace=w_mace, w_hammer=w_hammer, w_daggers=w_daggers).items():
    BUILD[nm] = (fn, dict(cam_dist=2, cam_h=.3, target=(0, -.6, .5), yaw=80))
