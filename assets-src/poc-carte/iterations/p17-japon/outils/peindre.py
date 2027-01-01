"""P17 : le terrain du Japon, relief des régions et vraie terre fondus, mer à vraies distances.

Usage (depuis iterations/p17-japon) : python3 outils/peindre.py essai layers
essai/champs.npz vient de zones_p17.py, essai/reseau.json des cartes du jeu (lieux et chemins, en pixels de zone).
"""
import json
import sys
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1:3]
KM = 0.6
t0 = time.time()
raw = np.load(f"{SRC}/champs.npz")
real, real_h = raw["real"].astype(np.float32), raw["real_h"]
H, W = real.shape
net = json.load(open(f"{SRC}/reseau.json"))


def say(text):
    print(f"{time.time() - t0:5.1f}s {text}", flush=True)


def blur(field, radius):
    out = field.astype(np.float32)
    r = max(1, round(radius * 0.8))
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0), (0, 0)]
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(out, pad, mode="edge"), axis=axis, dtype=np.float64)
            n = out.shape[axis]
            hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
            lo = np.take(c, np.arange(0, n), axis=axis)
            out = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return out


def noise(cell, seed):
    rng = np.random.default_rng(seed)
    small = rng.random((H // cell + 4, W // cell + 4)).astype(np.float32)
    big = Image.fromarray(small, "F").resize((small.shape[1] * cell, small.shape[0] * cell), Image.BICUBIC)
    return np.asarray(big)[cell:cell + H, cell:cell + W] - 0.5


def distance(mask, reach):
    """Distance euclidienne exacte à `mask`, plafonnée à `reach`."""
    far = float(reach + 1)
    g = np.where(mask, 0, far).astype(np.float32)
    for y in range(1, H):
        np.minimum(g[y], g[y - 1] + 1, out=g[y])
    for y in range(H - 2, -1, -1):
        np.minimum(g[y], g[y + 1] + 1, out=g[y])
    g *= g
    best = g.copy()
    for dx in range(1, reach + 1):
        np.minimum(best[:, dx:], g[:, :-dx] + dx * dx, out=best[:, dx:])
        np.minimum(best[:, :-dx], g[:, dx:] + dx * dx, out=best[:, :-dx])
    return np.sqrt(np.minimum(best, far * far))


def step(value, low, high):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- ce que la région impose : ses lieux et chemins
guard = Image.new("L", (W, H), 0)
pen = ImageDraw.Draw(guard)
for kind, points in net["lines"]:
    if kind not in ("train", "ferry"):
        pen.line([tuple(p) for p in points], fill=255, width=26)
for x, y, kind, *_ in net["nodes"]:
    r = 24 if kind == "town" else 15
    pen.ellipse((x - r, y - r, x + r, y + r), fill=255)
# Un arbre du jeu garde la terre sous son pied.
for x, y, *_ in net["trees"]:
    pen.ellipse((x - 7, y - 7, x + 7, y + 7), fill=255)
guard = np.asarray(guard.filter(ImageFilter.GaussianBlur(5)), dtype=np.float32) / 255
guard = step(guard, 0.05, 0.6)
# Autour d'eux, terre et eau restent celles de la carte d'origine (P10).
old = np.asarray(Image.open(f"{SRC}/02-terre.png"))[..., 3] > 0
old = old.copy()
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# Deux lacs que le bord est de Kanto coupait en deux.
FILLED = [(1935, 1697, 52, 34), (1975, 1797, 16, 48)]
for x, y, rx, ry in FILLED:
    old |= np.hypot((xx - x) / rx, (yy - y) / ry) < 1.15
OPEN = {"kanto": "NW", "johto": "EN", "hoenn": "N"}

ragged = noise(64, 3) * 92 + noise(27, 4) * 34 + noise(11, 5) * 12
field = blur(real, 1.2)
real_h = blur(real_h, 1.4)
height = real_h.copy()
snowy = np.zeros((H, W), np.float32)
owned = np.zeros((H, W), np.float32)
names = sorted({k.split("/")[0] for k in raw.files if "/" in k},
               key=["sinnoh", "septentria", "kanto", "johto", "hoenn", "sevii-123", "sevii-45", "sevii-67"].index)
for name in names:
    x0, y0, x1, y1 = raw[f"{name}/frame"]
    land = np.clip(raw[f"{name}/land"].astype(np.float32), 0, 1)
    inside = np.minimum.reduce([xx - x0, x1 - xx, yy - y0, y1 - yy])
    if name == "septentria" or name.startswith("sevii"):
        w = step(inside + ragged * 0.3, 0, 30)
        region = np.maximum(blur(land, 1.0), field)
    else:
        w = step(inside + ragged - 34, -14, 14)
        region = blur(land, 1.0)
        # Un côté ouvert : la vraie terre continue dans la région tant que celle-ci n'a que de la mer.
        sides = {"W": xx - x0, "E": x1 - xx, "N": yy - y0, "S": y1 - yy}
        for side in OPEN.get(name, ""):
            region = np.maximum(region, field * step(88 - sides[side] + ragged * 0.6, -12, 12))
    field = w * region + (1 - w) * field
    lw = np.clip(blur(land, 2.5) * 1.6 - 0.3, 0, 1)
    game = raw[f"{name}/height"].copy()
    # La carte d'origine creuse un trou rond sous une ville de montagne : comblé à la hauteur de son pourtour.
    for x, y, kind, *_ in net["nodes"]:
        if kind == "town" and x0 < x < x1 and y0 < y < y1:
            box = np.s_[max(0, int(y) - 60):int(y) + 60, max(0, int(x) - 60):int(x) + 60]
            r = np.hypot(xx[box] - x, yy[box] - y)
            around = np.median(game[box][(r > 38) & (r < 50)])
            if game[int(y), int(x)] < around - 350:
                fill = 1 - step(r, 28, 48)
                game[box] = np.maximum(game[box], game[box] * (1 - fill) + around * 0.92 * fill)
                print("comblé", name, round(x), round(y))
    # Les plaines des jeux sont des aplats : un vallonnement qui grandit avec l'altitude.
    roll = noise(38, 61) * 130 + noise(17, 62) * 60 + noise(8, 63) * 22
    game = np.clip(game + roll * (0.55 + np.clip(game, 0, 1500) / 900), 0, None)
    mix = step(inside + ragged * 1.2, -10, 95) if not name.startswith("sevii") else w
    height = mix * (lw * game + (1 - lw) * real_h) + (1 - mix) * height
    snowy = np.maximum(snowy, mix * raw[f"{name}/snow"].astype(np.float32))
    owned = np.maximum(owned, w)
say("champs fondus")

for x, y, rx, ry in FILLED:
    field = np.maximum(field, step(1.3 - np.hypot((xx - x) / rx, (yy - y) / ry), 0, 0.3))
field = guard * blur(old, 0.8) + (1 - guard) * field
grain = (noise(23, 41) + noise(9, 42) * 0.6) * 0.3
land = field + grain * np.clip(1 - np.abs(field - 0.5) * 2, 0, 1) * (1 - guard) > 0.5


def specks(mask, limit):
    """Les taches de `mask` de moins de `limit` pixels, hors du pourtour des lieux."""
    state = np.zeros(mask.shape, np.int8)  # 1 : vu, 2 : d'une grande tache
    out = np.zeros_like(mask)
    inner = blur(mask, 7) < 0.6
    for start in zip(*(a.tolist() for a in np.nonzero(mask & inner))):
        if state[start]:
            continue
        stack, spot, big = [start], [], False
        state[start] = 1
        while stack and not big:
            y, x = stack.pop()
            spot.append((y, x))
            big = len(spot) > limit
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < H and 0 <= nx < W and mask[ny, nx]:
                    if state[ny, nx] == 2:
                        big = True
                    elif state[ny, nx] == 0:
                        state[ny, nx] = 1
                        stack.append((ny, nx))
        if big:
            state[tuple(np.array(spot + stack).T)] = 2
        elif max(guard[p] for p in spot) < 0.5:
            out[tuple(np.array(spot).T)] = True
    return out


puddles, crumbs = specks(~land, 260), specks(land, 40)
land = (land | puddles) & ~crumbs
# Une terre sans lieu que le cadre coupe (Corée, Sibérie) est rendue à la mer : aucun bord ne se voit.
shape = Image.fromarray(np.where(land, 255, 0).astype(np.uint8)).copy()
for x, y in [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]:
    if shape.getpixel((x, y)) == 255:
        ImageDraw.floodfill(shape, (x, y), 128)
cut = np.asarray(shape) == 128
assert not any(cut[int(n[1]), int(n[0])] for n in net["nodes"]), "un lieu sur une terre coupée"
print("terres coupées rendues à la mer", int(cut.sum()))
land &= ~cut
np.save(f"{SRC}/terre.npy", land)
print("flaques", int(puddles.sum()), "miettes", int(crumbs.sum()))

# ---------------------------------------------------------------- mer
gy, gx = np.indices((H, W), dtype=np.int32)
checker = (gx + gy) % 2 == 0
far = distance(land, 96)
say("distances à la terre")
# Un îlot n'a pas le plateau d'une grande côte.
shelf = np.clip(blur(land.astype(np.float32), 34) / 0.2, 0, 1)
depth = far * (1 + 1.5 * (1 - shelf)) + noise(46, 31) * 30 * np.clip(far / 40, 0, 1) + noise(17, 32) * 9 * np.clip(far / 14, 0, 1)
# Au bord, toujours les abysses : l'écran prolonge la mer au-delà.
depth += (1 - step(np.minimum.reduce([gx, gy, W - 1 - gx, H - 1 - gy]).astype(np.float32), 4, 60)) * 110
ABYSS = (32, 80, 168)
image = np.zeros((H, W, 3), np.uint8)
image[:] = ABYSS
band = np.zeros((H, W), np.int8)
for index, (limit, color) in enumerate(((74, (36, 88, 176)), (48, (42, 100, 188)), (28, (56, 128, 216)),
                                        (12, (96, 168, 232)), (5, (136, 200, 240))), start=1):
    soft = 1.2 + limit * 0.05
    hit = (depth <= limit) | ((depth <= limit + soft) & checker)
    image[hit] = color
    band[hit] = index
image[(far > 3.2) & (far <= 4.2) & (noise(5, 33) > -0.06)] = (200, 232, 252)
image[far <= 1.0] = (232, 248, 255)
image[(far > 1.0) & (far <= 2.0) & checker] = (232, 248, 255)
waves = np.array([(72, 128, 216), (76, 136, 220), (80, 144, 224), (104, 168, 240), (152, 208, 248), (184, 228, 252)], np.uint8)
rng = np.random.default_rng(17)
cy, cx = np.mgrid[0:H:13, 0:W:22]
keep = rng.random(cy.shape) < 0.6
cy = (cy + rng.integers(0, 11, cy.shape))[keep]
cx = (cx + rng.integers(0, 16, cx.shape))[keep]
for dy, dx in ((1, 0), (0, 1), (0, 2), (1, 3), (1, 4), (0, 5)):
    py, px = np.clip(cy + dy, 0, H - 1), np.clip(cx + dx, 0, W - 1)
    ok = (far[py, px] > 5.5) & ~land[py, px]
    image[py[ok], px[ok]] = waves[band[py[ok], px[ok]]]
say("mer")

# ---------------------------------------------------------------- terre
RAMP = [(80, (88, 176, 64)), (250, (116, 194, 72)), (500, (156, 210, 88)), (850, (196, 212, 108)),
        (1300, (212, 186, 116)), (1900, (182, 142, 100)), (2450, (152, 144, 138)), (99999, (242, 246, 252))]
SNOWY = [(80, (214, 226, 240)), (250, (222, 232, 244)), (500, (228, 236, 246)), (850, (234, 240, 248)),
         (1300, (238, 242, 250)), (1900, (226, 230, 240)), (2600, (152, 144, 138)), (99999, (242, 246, 252))]
height = height + noise(31, 51) * 70 + noise(9, 52) * 24
height = np.clip(height * (1 + 0.12 * step(height, 1300, 2300)), 0, None)
shore = distance(~land, 14)
height = np.where(shore <= 12, height * (0.45 + 0.55 * step(shore, 0, 12)), height)
smooth = blur(height, 1.6)
dy, dx = np.gradient(smooth)
grade = (dx + dy) / (KM * 1000)
# Une grande ombre douce en plus du grain : les massifs se lisent de loin.
wide = blur(height, 7)
wy, wx = np.gradient(wide)
grade = grade * 0.8 + (wx + wy) / (KM * 1000) * 0.7
tone = np.ones((H, W), np.int8)
tone[grade > 0.018] = 0
tone[grade < -0.018] = 2
tone[grade < -0.062] = 3
near_tone = ((grade > 0.013) & (grade <= 0.018) & checker, (grade < -0.013) & (grade >= -0.018) & checker)
tone[near_tone[0]] = 0
tone[near_tone[1]] = 2
limits = np.array([limit for limit, _ in RAMP[:-1]], np.float32)
levels = np.searchsorted(limits, height).astype(np.int8)
above = np.searchsorted(limits, height * 1.05 + 18).astype(np.int8)
shown = np.where((above != levels) & checker, above, levels)
# Le nord de Sinnoh est sous la neige jusqu'à la côte, sa lisière en tramé.
north = step(300 - yy, 0, 60) * (xx > 2040) * (xx < 2320)
cold = np.maximum(blur(snowy, 10), north) + noise(29, 53) * 0.7 * (1 - north) + noise(7, 54) * 0.25
base = np.maximum(blur(snowy, 10), north)
snow = (((cold > 0.5) | ((cold > 0.41) & checker)) & (base > 0.12)).astype(np.int8)


def tones(color):
    if color == RAMP[-1][1]:
        return [(250, 252, 255), color, (212, 220, 238), (186, 198, 226)]
    r, g, b = color
    # L'ombre tire vers le bleu, la lumière vers le jaune.
    return [(min(255, int(r * 1.1 + 12)), min(255, int(g * 1.08 + 9)), min(255, int(b * 1.04 + 4))), color,
            (int(r * 0.8), int(g * 0.84), int(b * 0.9)), (int(r * 0.62), int(g * 0.7), int(b * 0.82))]


palette = np.array([[tones(c) for _, c in ramp] for ramp in (RAMP, SNOWY)], np.uint8)
ground = palette[snow, shown, tone]
wood = (noise(70, 91) + noise(24, 92) * 0.55 > 0.17 + height / 9000) & (height < 1350) & (snow == 0) & (shore > 7) & (guard < 0.2)
shade = wood & ((gx + gy * 2) % 4 < 2)
ground[shade] = (ground[shade] * np.array([0.84, 0.92, 0.84])).astype(np.uint8)
edge = np.zeros((H, W), bool)
edge[1:] |= levels[1:] != levels[:-1]
edge[:, 1:] |= levels[:, 1:] != levels[:, :-1]
half = ((ground.astype(np.int16) + palette[snow, levels, 2]) // 2).astype(np.uint8)
faint = edge & (checker | (levels >= 5))
ground[faint] = half[faint]
coast_h = blur(np.where(land, height, 0), 3)
reach = 2.4 + noise(33, 71) * 3.2
beach = land & (shore <= np.clip(reach, 1.1, 4)) & (coast_h < 170) & (snow == 0)
cliff = land & (shore <= 2) & (coast_h >= 230) & (snow == 0)
ground[beach] = (240, 224, 160)
ground[beach & (shore <= 1)] = (216, 192, 128)
ground[cliff] = (166, 146, 124)
ground[cliff & (shore <= 1)] = (112, 96, 84)
rim = land & (shore <= 1) & ~beach & ~cliff
ground[rim] = palette[snow, levels, 3][rim]
image[land] = ground[land]
np.savez_compressed(f"{SRC}/relief.npz", height=height.astype(np.float16), snow=snow, shore=shore.astype(np.float16),
                    owned=owned.astype(np.float16))
for name, mask in (("01-eau", ~land), ("02-terre", land)):
    Image.fromarray(np.dstack([image, np.where(mask, 255, 0).astype(np.uint8)]), "RGBA").save(f"{OUT}/{name}.png")
Image.fromarray(image).save(f"{SRC}/apercu.png")
say("terre")
# Chaque lieu et chemin garde le sol qu'il avait.
changed = [(n[4], round(n[0]), round(n[1])) for n in net["nodes"] if old[int(n[1]), int(n[0])] != land[int(n[1]), int(n[0])]]
print("lieux qui changent de sol :", changed)
