"""Le Train Magnétique de Pokémon Cristal (pret/pokecrystal), raccourci et mis en couleur pour la carte du monde."""
from pathlib import Path
from PIL import Image, ImageDraw
here = Path(__file__).parent
sheet = Image.open(here / "train_station.png").convert("L")
tiles = [sheet.crop((x, y, x + 8, y + 8)) for y in range(0, sheet.height, 8) for x in range(0, sheet.width, 8)]
cells = (here / "magnet_train_fg.tilemap").read_bytes()
train = Image.new("L", (160, 32))
for i, tile in enumerate(cells):
    train.paste(tiles[tile], (i % 20 * 8, i // 20 * 8))
# Sans la voiture du milieu : deux motrices dos à dos.
short = Image.new("L", (104, 32))
short.paste(train.crop((0, 0, 52, 32)), (0, 0)); short.paste(train.crop((108, 0, 160, 32)), (52, 0))
levels = sorted({short.getpixel((x, y)) for x in range(104) for y in range(32)}); print(levels)
tones = dict(zip(levels, [(32, 32, 56), (56, 104, 192), (168, 200, 232), (248, 248, 248)]))
image = Image.new("RGBA", short.size)
for x in range(104):
    for y in range(32):
        image.putpixel((x, y), (*tones[short.getpixel((x, y))], 255))
for corner in ((0, 0), (103, 0)):
    ImageDraw.floodfill(image, corner, (0, 0, 0, 0))
# Le quai et le tunnel de la scène : chaque ligne ne garde qu'un pixel de contour devant le nez.
dark = (32, 32, 56, 255)
for y in range(32):
    for side in (range(104), range(103, -1, -1)):
        row = [x for x in side]
        first = next((n for n, x in enumerate(row) if image.getpixel((x, y)) not in (dark, (0, 0, 0, 0))), None)
        for x in row[: 104 if first is None else max(0, first - 1)]:
            if y > 0:
                image.putpixel((x, y), (0, 0, 0, 0))
image = image.crop((0, 0, 104, 29))
image.save(here / "train.png"); print(image.getbbox())
