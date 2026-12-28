"""Scenery: trees, rocks, ores, lamps, bushes. Sizes match the game's resource nodes."""
from ttlib import *


def pine():
    cyl('t', 'bark', .11 if not lo() else .11, 1.2, 0, .6, 0, r2=.08 if not lo() else None, seg=pick(4, 7, 10), tile=7, bevel=0)
    if lo():
        cone('t', 'leaf', .75, 1.3, 0, 1.55, 0, seg=4, tile=6)
        cone('t', 'leaf', .55, 1.0, 0, 2.25, 0, seg=4, tile=6)
        return
    layers = pick(0, 3, 5)
    for i in range(layers):
        f = i / (layers - 1)
        r = .82 - f * .55
        h = .9 - f * .3
        y = 1.15 + f * 1.45
        cyl('t', 'leaf' if i % 2 == 0 else 'leaf2', r, h, 0, y, 0, r2=.02, seg=pick(4, 8, 12), ry=i * .4, tile=0 if hi() else 6, bevel=0,
            jitter=.0 if med() else .03)
    if hi():
        cyl('t', 'bark', .15, .14, 0, .07, 0, r2=.11, seg=10, bevel=0)
        for a in range(4):
            box('t', 'bark', .06, .06, .28, math.sin(a * 1.6) * .1, .05, math.cos(a * 1.6) * .1, ry=a * 1.6, bevel=0)


def oak():
    if lo():
        box('t', 'bark', .26, 1.3, .26, 0, .65, 0, tile=7)
        box('t', 'leaf', 1.25, .8, 1.25, 0, 1.6, 0, tile=6)
        box('t', 'leaf2', .85, .6, .85, .1, 2.15, -.1, tile=6)
        return
    cyl('t', 'bark', .16, 1.4, 0, .7, 0, r2=.11, seg=pick(4, 7, 10), tile=7 if med() else 0, bevel=0)
    for a, l in ((.6, .45), (2.4, .4), (4.2, .42)):
        box('t', 'bark', .07, .07, l, math.sin(a) * l * .4, 1.25, math.cos(a) * l * .4, ry=a, rx=-.7, bevel=0)
    blobs = [(0, 1.75, 0, .7), (.35, 1.6, .2, .45), (-.35, 1.65, -.15, .5), (.1, 2.2, -.1, .5), (-.2, 1.5, .35, .4), (.3, 1.95, -.35, .4)]
    if hi():
        blobs += [(-.45, 2.0, .15, .35), (.45, 2.15, .15, .3), (0, 2.45, .1, .3)]
    for i, (x, y, z, r) in enumerate(blobs):
        ball('t', 'leaf' if i % 3 else 'leaf2', r, x, y, z, sy=.85, tile=0, jitter=pick(0, .02, .03), seg=12)
    if hi():
        for k in range(6):
            a = k / 6 * math.tau
            box('t', 'bark', .1, .05, .25, math.sin(a) * .18, .03, math.cos(a) * .18, ry=a, bevel=0)


def _rock_body(slot='rock', tile=13):
    if lo():
        box('t', slot, .85, .55, .75, 0, .27, 0, tile=tile)
        box('t', slot, .5, .42, .5, .15, .6, -.05, tile=tile, ry=.6)
        return
    ball('t', slot, .45, 0, .26, 0, sx=1, sy=.62, sz=.88, tile=tile if med() else 0, jitter=pick(0, .06, .07), seg=10)
    ball('t', slot, .3, .15, .58, -.05, sy=.8, tile=tile if med() else 0, jitter=pick(0, .05, .05), seg=8)
    if hi():
        ball('t', slot, .17, -.35, .12, .3, tile=0, jitter=.03, seg=8)
        ball('t', 'moss', .16, -.05, .5, .1, sy=.25, seg=10)


def rock():
    _rock_body()


def ore():
    _rock_body('rock', 10)
    if not lo():
        for x, y, z in ((.3, .4, .25), (-.25, .35, .3), (.05, .7, .2), (.35, .25, -.3)):
            ball('t', 'ore', .07, x, y, z, jitter=.015, seg=6)


def goldore():
    _rock_body('rock', 13)
    pts = ((.3, .45, .3), (-.32, .3, .2), (.1, .86, .05), (-.1, .5, -.38), (.43, .25, -.15))
    for x, y, z in pts:
        if lo():
            box('t', 'gold', .15, .15, .15, x, y, z)
        else:
            ball('t', 'gold', .09, x, y, z, jitter=.02, seg=8)


def crysore():
    if lo():
        box('t', 'rock', .85, .45, .75, 0, .22, 0, tile=13)
    else:
        ball('t', 'rock', .45, 0, .2, 0, sy=.5, sz=.85, jitter=.05, seg=10)
    for x, z, h, rx, rz in ((0, 0, .8, 0, .15), (.25, .12, .6, .5, -.4), (-.24, -.1, .55, -.4, .45), (.05, -.3, .4, 0, -.5)):
        if lo():
            box('t', 'glow', .2, h, .2, x, .35 + h / 2, z, rx=rx, rz=rz)
        else:
            cyl('t', 'glow', .1, h * .8, x, .35 + h * .4, z, seg=6, rx=rx, rz=rz, bevel=0)
            cone('t', 'glow', .1, h * .3, x + math.sin(rz) * -h * .55, .35 + h * .95, z + math.sin(rx) * h * .55, seg=6, rx=rx, rz=rz)


def lamp():
    if lo():
        box('t', 'metal', .08, 1.7, .08, 0, .85, 0)
        box('t', 'glow', .24, .26, .24, 0, 1.8, 0)
        box('t', 'metal', .3, .05, .3, 0, 1.95, 0)
        return
    cyl('t', 'metal', .045, 1.65, 0, .82, 0, seg=pick(4, 6, 10))
    cyl('t', 'metal', .09, .12, 0, .06, 0, seg=pick(4, 8, 12))
    cyl('t', 'metal', .12, .05, 0, 1.66, 0, seg=pick(4, 6, 8))
    cyl('t', 'glow', .1, .26, 0, 1.81, 0, r2=.12, seg=pick(4, 6, 8), bevel=0)
    cone('t', 'metal', .17, .16, 0, 2.02, 0, seg=pick(4, 6, 8))
    if hi():
        for a in range(4):
            box('t', 'metal', .02, .28, .02, math.sin(a * 1.571 + .785) * .115, 1.81, math.cos(a * 1.571 + .785) * .115, bevel=0)
        ball('t', 'metal', .03, 0, 2.12, 0, seg=8)


def bush():
    if lo():
        box('t', 'leaf', .7, .42, .62, 0, .21, 0, tile=6)
        box('t', 'leaf', .46, .3, .44, .12, .5, -.05, tile=6)
        return
    for x, y, z, r in ((0, .2, 0, .36), (.18, .3, .1, .26), (-.16, .26, -.08, .28), (.05, .45, -.05, .22)):
        ball('t', 'leaf', r, x, y, z, sy=.8, jitter=.02, seg=10)


BUILD = {n: (f, dict(cam_dist=4, cam_h=1.5, target=(0, 1.0, 0))) for n, f in dict(pine=pine, oak=oak, rock=rock, ore=ore, goldore=goldore, crysore=crysore, lamp=lamp, bush=bush).items()}
