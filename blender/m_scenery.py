"""Scenery, all blocks: trees, rocks, ores, lamps, bushes. Sizes match the game's resource nodes.
Leaves and bark use the game's own leaf and bark textures, so they stay green and brown on every map."""
from ttlib import *

LEAF, BARK, ROCK = 6, 7, 13


def pine():
    box('t', 'bark', .22, 1.2, .22, 0, .6, 0, tile=BARK)
    if lo():
        cone('t', 'leaf', .75, 1.3, 0, 1.55, 0, tile=LEAF)
        cone('t', 'leaf', .55, 1.0, 0, 2.25, 0, tile=LEAF)
        return
    # stepped layers of leaf blocks, narrowing to the top
    layers = pick(0, 5, 8)
    for i in range(layers):
        f = i / (layers - 1)
        w = 1.5 - f * 1.25
        y = 1.0 + f * 1.75
        box('t', 'leaf' if i % 2 == 0 else 'leaf2', w, 2.0 / layers, w, 0, y, 0, tile=LEAF)
        if hi() and w > .5:
            for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                box('t', 'leaf2', .16, .1, .16, sx * (w / 2 + .02), y - .08, sz * (w / 2 + .02), tile=LEAF)
    box('t', 'leaf', .14, .22, .14, 0, 2.95, 0, tile=LEAF)
    if hi():
        for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            box('t', 'bark', .1, .08, .14, sx * .14, .04, sz * .14, ry=0 if sx else 1.5708, tile=BARK)


def oak():
    box('t', 'bark', .26, 1.3, .26, 0, .65, 0, tile=BARK)
    if lo():
        box('t', 'leaf', 1.25, .8, 1.25, 0, 1.6, 0, tile=LEAF)
        box('t', 'leaf2', .85, .6, .85, .1, 2.15, -.1, tile=LEAF)
        return
    box('t', 'bark', .5, .1, .1, .22, 1.2, 0, tile=BARK)
    box('t', 'bark', .1, .1, .45, 0, 1.3, -.2, tile=BARK)
    # a blocky canopy built from big and small leaf cubes
    blocks = [(0, 1.6, 0, 1.25, .7, 1.25), (0, 2.15, 0, .95, .5, .95), (.45, 1.75, .3, .5, .4, .5), (-.45, 1.7, -.35, .5, .45, .5),
              (.35, 2.05, -.4, .4, .35, .4), (-.4, 2.0, .35, .45, .35, .45), (0, 2.5, 0, .5, .25, .5)]
    if hi():
        blocks += [(.65, 1.55, -.1, .25, .3, .3), (-.1, 1.5, .65, .3, .3, .25), (-.62, 1.5, .1, .25, .25, .3), (.15, 2.7, .1, .25, .2, .25)]
    for i, (x, y, z, w, h, d) in enumerate(blocks):
        box('t', 'leaf' if i % 3 else 'leaf2', w, h, d, x, y, z, tile=LEAF)
    if hi():
        for x, z in ((.25, .66), (-.5, .2), (.5, -.5)):
            box('t', 'fruit', .08, .08, .08, x, 1.3, z)
        for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            box('t', 'bark', .1, .08, .16, sx * .16, .04, sz * .16, ry=0 if sx else 1.5708, tile=BARK)


def _rock_body(slot='rock', tile=ROCK):
    box('t', slot, .85, .55, .75, 0, .27, 0, tile=tile)
    box('t', slot, .5, .42, .5, .15, .6, -.05, tile=tile)
    if not lo():
        box('t', slot, .35, .25, .3, -.3, .12, .3, tile=tile)
        box('t', slot, .28, .2, .25, .32, .1, .35, tile=tile)
    if hi():
        box('t', slot, .25, .2, .22, -.18, .62, .12, tile=tile)
        box('t', 'moss', .4, .04, .35, .1, .83, -.05)
        box('t', 'moss', .3, .04, .3, -.25, .56, -.15)


def rock():
    _rock_body()


def ore():
    _rock_body('rock', 10)
    if not lo():
        for x, y, z in ((.3, .4, .38), (-.25, .35, .38), (.05, .7, .2), (.43, .25, -.2)):
            box('t', 'ore', .1, .1, .1, x, y, z)


def goldore():
    _rock_body('rock', ROCK)
    pts = ((.3, .45, .3), (-.32, .3, .2), (.1, .86, .05), (-.1, .5, -.38), (.43, .25, -.15))
    if hi():
        pts += ((.0, .3, .38), (-.4, .15, -.2), (.25, .7, -.2))
    for x, y, z in pts:
        box('t', 'gold', .15, .15, .15, x, y, z)


def crysore():
    box('t', 'rock', .85, .45, .75, 0, .22, 0, tile=ROCK)
    crystals = ((0, 0, .8, 0, .15), (.25, .12, .6, .5, -.4), (-.24, -.1, .55, -.4, .45), (.05, -.3, .4, 0, -.5))
    if hi():
        crystals += ((-.3, .25, .35, .3, .5), (.3, -.25, .3, -.3, -.4))
    for x, z, h, rx, rz in crystals:
        box('t', 'glow', .2, h, .2, x, .35 + h / 2, z, rx=rx, rz=rz)
        if not lo():
            box('t', 'glow2', .12, .14, .12, x - math.sin(rz) * h * .55, .35 + h * 1.0, z + math.sin(rx) * h * .55, rx=rx, rz=rz)


def lamp():
    box('t', 'metal', .08, 1.7, .08, 0, .85, 0)
    box('t', 'glow', .24, .26, .24, 0, 1.8, 0)
    box('t', 'metal', .3, .05, .3, 0, 1.95, 0)
    if not lo():
        box('t', 'metal', .2, .1, .2, 0, .05, 0)
        box('t', 'metal', .28, .04, .28, 0, 1.66, 0)
        box('t', 'metal', .16, .08, .16, 0, 2.02, 0)
    if hi():
        for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            box('t', 'metal', .03, .26, .03, sx * .12, 1.8, sz * .12)
        box('t', 'metal', .06, .1, .06, 0, 2.11, 0)


def bush():
    box('t', 'leaf', .7, .42, .62, 0, .21, 0, tile=LEAF)
    box('t', 'leaf', .46, .3, .44, .12, .5, -.05, tile=LEAF)
    if not lo():
        box('t', 'leaf', .3, .24, .3, -.28, .24, .22, tile=LEAF)
        box('t', 'leaf', .26, .2, .26, .3, .2, .25, tile=LEAF)
    if hi():
        box('t', 'leaf', .22, .16, .22, -.12, .66, .05, tile=LEAF)
        for x, y, z in ((.2, .44, .3), (-.25, .4, .1), (.05, .7, -.15)):
            box('t', 'berry', .07, .07, .07, x, y, z)


BUILD = {n: (f, dict(cam_dist=4, cam_h=1.5, target=(0, 1.0, 0))) for n, f in dict(pine=pine, oak=oak, rock=rock, ore=ore, goldore=goldore, crysore=crysore, lamp=lamp, bush=bush).items()}
