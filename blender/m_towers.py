"""Defense towers, five upgrade levels each, matching the game's sizes (1 tile wide)."""
from ttlib import *

GD = 'gold'


def hOf(lv):
    return (.6 if lv >= 2 else 0) + (.4 if lv >= 4 else 0)


def PL(w):
    box('base', 'wall', w + .34, .16, w + .34, 0, .08, 0, tile=1)
    box('base', 'wall', w + .16, .14, w + .16, 0, .23, 0, tile=1)


def TR(w, y):
    box('base', 'trim', w + .06, .07, w + .06, 0, y, 0)


def BAN(w, y, hh=.55):
    for sg in (-1, 1):
        box('roof', 'flag', .04, hh, .3, sg * (w / 2 + .03), y, 0, tile=8, roof=True, bevel=0)
        box('roof', 'flag', .3, hh, .04, 0, y, sg * (w / 2 + .03), tile=8, roof=True, bevel=0)
        box('base', 'gold', .05, .05, .38, sg * (w / 2 + .05), y + hh / 2 + .02, 0)
        box('base', 'gold', .38, .05, .05, 0, y + hh / 2 + .02, sg * (w / 2 + .05))
        if not lo():
            # pointed banner tails
            for k in (-1, 1):
                pass


def SL(w, y):
    for sg in (-1, 1):
        box('base', 'dark', .04, .34, .1, sg * (w / 2 + .01), y, 0, bevel=0)
        box('base', 'dark', .1, .34, .04, 0, y, sg * (w / 2 + .01), bevel=0)


def BUT(w, hh):
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        if hi():
            box('base', 'wall', .22, hh, .22, a * w / 2, hh / 2, c * w / 2, tile=1)
            box('base', 'trim', .26, .08, .26, a * w / 2, hh, c * w / 2)
        else:
            box('base', 'wall', .2, hh, .2, a * w / 2, hh / 2, c * w / 2, tile=1)


def MER(w, y, sz=.26):
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1), (0, -1), (0, 1), (-1, 0), (1, 0)):
        box('base', 'wall', sz, sz * 1.1, sz, a * (w / 2 - sz / 2), y, c * (w / 2 - sz / 2), tile=1)


def body(w, h, y0=0, tile=1):
    """Main tower body; high detail adds corner stones and a stone band."""
    box('base', 'wall', w, h, w, 0, y0 + h / 2, 0, tile=tile)
    if hi():
        n = max(2, int(h / .45))
        for i in range(n):
            y = y0 + (i + .5) * h / n
            for a, c in (((-1, -1), (1, 1)) if i % 2 else ((1, -1), (-1, 1))):
                o = .04 if i % 2 else -.04
                box('base', 'stone', .16, h / n * .85, .16, a * (w / 2 - .02) + o * a, y, c * (w / 2 - .02), bevel=.6)


def roofcone(r, h, y):
    if lo():
        cone('roof', 'roof', r, h, 0, y, 0, seg=4, tile=4, roof=True)
    else:
        cone('roof', 'roof', r, h, 0, y, 0, seg=pick(4, 8, 20), tile=4, roof=True)
        cyl('roof', 'roof', r * 1.03, .06, 0, y - h / 2 + .03, 0, seg=pick(4, 8, 20), tile=4, roof=True, bevel=0)


def gold5(lv, y=.9):
    if lv >= 5:
        for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            if lo():
                box('base', 'gold', .16, .16, .16, a * .62, y, c * .62)
            else:
                ball('base', 'gold', .09, a * .62, y, c * .62)


def archer(lv):
    h = hOf(lv)
    PL(1); BUT(1, 1.3); body(1, 2.6 + h); TR(1, 1.05); SL(1, 1.75 + h * .5)
    for sg in (-1, 1):
        box('base', 'door', .34, .6, .05, 0, .62, sg * .51, tile=9)
    for sg in (-1, 1):
        box('base', 'wood', .16, .22, .3, sg * .58, 2.38 + h, 0, tile=7 if lo() else 0)
        box('base', 'wood', .3, .22, .16, 0, 2.38 + h, sg * .58, tile=7 if lo() else 0)
    box('base', 'wood' if hi() else 'wall', 1.34, .22, 1.34, 0, 2.6 + h, 0, tile=1 if not hi() else 7)
    TR(1.34, 2.6 + h); MER(1.34, 2.87 + h)
    box('roof', 'flag', 1.04, .26, 1.04, 0, 1.95, 0, tile=8, roof=True, bevel=0)
    BAN(1, 1.45, .6)
    if hi():
        for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            box('base', 'wood', .07, .4, .07, a * .55, 2.3 + h, c * .55, rx=.3 * c, rz=-.3 * a)
    if lv >= 3:
        for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            cyl('base', 'wood', .05, .55, a * .52, 3.15 + h, c * .52, seg=pick(4, 6, 8), tile=7 if lo() else 0)
        roofcone(.98, 1.15, 3.98 + h)
        box('base', 'gold', .14, .24, .14, 0, 4.66 + h, 0) if lo() else ball('base', 'gold', .09, 0, 4.66 + h, 0)
    else:
        cyl('base', 'wood', .03, 1.05, 0, 3.45 + h, 0, seg=pick(4, 6, 8))
        box('roof', 'flag', .5, .32, .03, .28, 3.78 + h, 0, tile=8, roof=True, bevel=0)
        ball('base', 'gold', .06, 0, 4.02 + h, 0)
    gold5(lv)


def cannon(lv):
    h = hOf(lv)
    PL(1.2); body(1.2, 1.1 + h)
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        if hi():
            cyl('base', 'wall', .23, 1.28 + h, a * .62, (1.28 + h) / 2, c * .62, seg=12)
            cyl('base', 'gold', .25, .06, a * .62, 1.28 + h, c * .62, seg=12)
        else:
            box('base', 'wall', .42, 1.28 + h, .42, a * .62, (1.28 + h) / 2, c * .62, tile=1)
            box('base', 'gold', .46, .06, .46, a * .62, 1.28 + h, c * .62)
        box('base', 'wall', .16, .18, .16, a * .74, 1.4 + h, c * .74, tile=1)
    box('base', 'wall', 1.35, .2, 1.35, 0, 1.15 + h, 0, tile=1)
    TR(1.35, 1.15 + h)
    box('roof', 'flag', 1.24, .2, 1.24, 0, .8, 0, tile=8, roof=True, bevel=0)
    for sg in (-1, 1):
        box('base', 'dark', .05, .22, .3, sg * .61, .48, 0, bevel=0)
        box('base', 'dark', .3, .22, .05, 0, .48, sg * .61, bevel=0)
    # cannonball piles
    for sg in (-1, 1):
        for dx, dy, dz in ((-.09, .07, 0), (.09, .07, 0), (0, .07, .09), (0, .2, .03)):
            if lo():
                box('base', 'metal', .13, .13, .13, sg * .86 + dx, .24 + dy, dz)
            else:
                ball('base', 'metal', .07, sg * .86 + dx, .24 + dy, dz)
    if lv >= 3:
        box('base', 'gold', 1.42, .08, 1.42, 0, 1.29 + h, 0)
    gold5(lv)


def mage(lv):
    h = hOf(lv)
    PL(.85); BUT(.85, 1.9 + h); body(.85, 2.3 + h); TR(.85, 1.15)
    box('base', 'wall', 1.05, .2, 1.05, 0, 2.35 + h, 0, tile=1); TR(1.05, 2.35 + h)
    for sg in (-1, 1):
        box('base', 'glow', .05, .3, .16, sg * .44, 1.25 + h * .5, 0, bevel=0)
        box('base', 'glow', .16, .3, .05, 0, 1.25 + h * .5, sg * .44, bevel=0)
        box('base', 'door', .3, .5, .05, 0, .6, sg * .44, tile=9)
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        box('base', 'wall', .12, .75, .12, a * .4, 2.82 + h, c * .4, tile=1)
        ball('base', 'gold', .07, a * .4, 3.25 + h, c * .4) if not lo() else box('base', 'gold', .1, .12, .1, a * .4, 3.25 + h, c * .4)
    box('roof', 'flag', .88, .22, .88, 0, 1.6, 0, tile=8, roof=True, bevel=0)
    BAN(.85, 1.95, .45)
    roofcone(.68, .95, 3.62 + h)
    if lo():
        box('base', 'gold', .12, .26, .12, 0, 4.2 + h, 0)
    else:
        ball('base', 'orb', .12, 0, 4.25 + h, 0)
        for i in range(3):
            a = i / 3 * math.tau
            box('base', 'gold', .03, .2, .03, math.sin(a) * .1, 4.12 + h, math.cos(a) * .1, rx=math.cos(a) * .5, rz=-math.sin(a) * .5)
    if lv >= 3:
        box('base', 'gold', 1.1, .08, 1.1, 0, 2.49 + h, 0)
    gold5(lv)


def ballista(lv):
    h = hOf(lv)
    PL(1.1); body(1.1, .9 + h); box('base', 'wall', 1.25, .18, 1.25, 0, .95 + h, 0, tile=1); TR(1.25, .95 + h); BAN(1.1, .55, .42); BUT(1.1, .95 + h)
    if hi():
        for sg in (-1, 1):
            box('base', 'wood', 1.2, .08, .08, 0, .5 + h * .5, sg * .57)
    gold5(lv)


def flame(lv):
    h = hOf(lv)
    PL(1); BUT(1, 1.4 + h); body(1, 1.5 + h); box('base', 'wall', 1.2, .2, 1.2, 0, 1.55 + h, 0, tile=1); TR(1.2, 1.55 + h); BAN(1, .85, .5)
    cyl('roof', 'metal', .25, .5, 0, 1.9 + h, 0, r2=.2, seg=pick(4, 8, 16))
    ball('base', 'fire', .15, 0, 2.25 + h, 0, sy=1.3)
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        cyl('base', 'metal', .06, .22, a * .5, 1.78 + h, c * .5, seg=pick(4, 6, 10))
        ball('base', 'fire', .06, a * .5, 1.95 + h, c * .5, sy=1.4)
    gold5(lv)


def tesla(lv):
    h = hOf(lv)
    PL(.9); body(.9, .6); TR(.9, .45)
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        cyl('base', 'metal', .05, 1.1 + h, a * .36, .6 + (1.1 + h) / 2, c * .36, seg=pick(4, 6, 10))
    cyl('base', 'metal', .25, 1.8 + h, 0, 1.5 + h / 2, 0, seg=pick(4, 8, 16))
    for i in range(4):
        cyl('base', 'coil', .4 - i * .05, .08, 0, 1 + i * .4 + h / 2, 0, seg=pick(4, 12, 24))
    ball('base', 'orb', .18, 0, 2.5 + h, 0)
    BAN(.9, .3, .36)
    gold5(lv)


def frost(lv):
    h = hOf(lv)
    PL(.85); body(.85, 2 + h); box('base', 'wall', 1.05, .2, 1.05, 0, 2.05 + h, 0, tile=1); TR(1.05, 2.05 + h)
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        cone('base', 'ice', .11, .6 + h * .3, a * .5, .3 + (.6 + h * .3) / 2, c * .5, seg=pick(4, 6, 8))
    cone('roof', 'ice', .6, .7, 0, 2.55 + h, 0, seg=pick(4, 6, 8))
    if lo():
        box('base', 'ice', .12, .22, .12, 0, 3.0 + h, 0)
    else:
        for i in range(5):
            a = i / 5 * math.tau
            cone('base', 'ice', .05, .3, math.sin(a) * .12, 3.0 + h, math.cos(a) * .12, seg=5, rx=math.cos(a) * .4, rz=-math.sin(a) * .4)
    BAN(.85, 1.2, .5)
    gold5(lv)


def mortar(lv):
    h = hOf(lv)
    PL(1.3); body(1.3, .7 + h); box('base', 'wall', 1.4, .16, 1.4, 0, .75 + h, 0, tile=1); TR(1.4, .75 + h); MER(1.4, .98 + h, .22); BAN(1.3, .42, .3)
    gold5(lv)


def sentry(lv):
    h = hOf(lv)
    PL(.9); body(.9, .5); TR(.9, .38)
    for a, c in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        box('base', 'metal', .16, .36, .16, a * .4, .68, c * .4)
    cyl('base', 'metal', .1, .7 + h, 0, .85 + h / 2, 0, seg=pick(4, 8, 14))
    BAN(.9, .25, .26)
    gold5(lv)


TYPES = dict(archer=archer, cannon=cannon, mage=mage, ballista=ballista, flame=flame, tesla=tesla, frost=frost, mortar=mortar, sentry=sentry)
BUILD = {}
# low keeps all five levels; med and high store levels 1, 3 and 5 and the game stretches them for 2 and 4
for t, fn in TYPES.items():
    for lv in range(1, 6):
        BUILD[f'tw_{t}{lv}'] = (lambda fn=fn, lv=lv: fn(lv), dict(cam_dist=5, cam_h=2.2, target=(0, 1.6, 0)), (lv in (1, 3, 5)))
