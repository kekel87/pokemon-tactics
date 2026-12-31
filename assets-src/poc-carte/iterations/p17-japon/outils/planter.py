"""P17 : les forêts des terres entre les régions, posées après `peindre.py`.

Usage (depuis iterations/p17-japon) : python3 outils/planter.py essai <japan-forests.ts>
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

SRC, OUT = sys.argv[1:3]
net = json.load(open(f"{SRC}/reseau.json"))
relief = np.load(f"{SRC}/relief.npz")
land = np.load(f"{SRC}/terre.npy")
height, snow, shore = (relief[k] for k in ("height", "snow", "shore"))
H, W = land.shape


def noise(cell, seed):
    rng = np.random.default_rng(seed)
    small = rng.random((H // cell + 4, W // cell + 4)).astype(np.float32)
    big = Image.fromarray(small, "F").resize((small.shape[1] * cell, small.shape[0] * cell), Image.BICUBIC)
    return np.asarray(big)[cell:cell + H, cell:cell + W] - 0.5


busy = Image.new("L", (W, H), 0)
pen = ImageDraw.Draw(busy)
for kind, points in net["lines"]:
    if kind != "ferry":
        pen.line([tuple(p) for p in points], fill=255, width=22)
for x, y, kind, *_ in net["nodes"]:
    # Un arbre monte de vingt pixels au-dessus de son pied : plus de place au sud d'un lieu.
    up, down, side = (28, 44, 44) if kind == "town" else (18, 30, 18)
    pen.rectangle((x - side, y - up, x + side, y + down), fill=255)
planted = [(x, y) for x, y, *_ in net["trees"]]
for x, y in planted:
    pen.ellipse((x - 26, y - 26, x + 26, y + 26), fill=255)
busy = np.asarray(busy) > 0
print("arbres d'origine dans l'eau :", sum(not land[min(H - 1, int(y)), min(W - 1, int(x))] for x, y in planted))
wood = noise(70, 91) + noise(24, 92) * 0.55
noise_mix = noise(48, 93)
rng = np.random.default_rng(23)
trees = []
STEP_X, STEP_Y = 11, 8
for row, cy in enumerate(range(10, H - 6, STEP_Y)):
    for cx in range(8 + row % 2 * 5, W - 8, STEP_X):
        x, y = cx + rng.integers(-3, 4), cy + rng.integers(-2, 3)
        if not land[y, x] or busy[y, x] or shore[y, x] < 9:
            continue
        h = float(height[y, x])
        if h > 1350 or wood[y, x] < 0.17 + h / 9000 or rng.random() < 0.12:
            continue
        if snow[y, x]:
            species = 0
        elif y > 2560:
            species = 4 if shore[y, x] < 26 else 2
        elif h > 600 or y < 900:
            species = 1
        else:
            species = 2 if noise_mix[y, x] > 0 else 1
        trees.append((int(x) * 2, int(y) * 2, species))
print(len(trees), "arbres plantés", np.bincount([t[2] for t in trees]))
flat = ",".join(f"{x},{y},{s}" for x, y, s in trees)
open(OUT, "w").write(f"""// Généré par `planter.py` du prototype P17 (hors git), ne pas éditer.

/** Les forêts des terres entre les régions du Japon : pied de l'arbre en pixels de carte et essence, à la suite. */
export const JAPAN_FORESTS: readonly number[] = JSON.parse("[{flat}]");
""")
