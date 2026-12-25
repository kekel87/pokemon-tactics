/**
 * Icônes des villes de Kanto, de Johto, de Hoenn et de Sinnoh (plans 253, 322, 326 et 328), à la résolution de la carte ×2 : bâtiments seuls sur fond transparent, sans
 * socle, en vue de face légèrement plongeante. Codes : Centre Pokémon = toit rouge et Poké Ball, Boutique = toit
 * bleu et « M », Arène = toit orange et insigne doré. Le pied (bas centre) se pose un peu sous le nœud ; le rang de
 * devant laisse un passage de 6 pixels sur l'axe, les routes passant par-dessus l'icône.
 */
import {
  type Box,
  blitWithGlass,
  building,
  drawDoor,
  drawGlassDoor,
  drawRoof,
  drawRoundTree,
  drawShape,
  drawWall,
  drawWindow,
  fillRect,
  INK,
  markGlass,
  ROOFS,
  type RoofName,
  stamp,
  WALLS,
  WHITE,
} from "./buildings.js";
import { createSprite, hex, type Palette, type Sprite, setPixel } from "./sprite-kit.js";

const GLYPHS: Palette = {
  k: INK,
  x: WHITE,
  r: hex("#f04838"),
  y: hex("#f8d030"),
  Y: hex("#fff4a0"),
  o: hex("#b07818"),
};

const POKE_BALL = ["..kkk..", ".kxrrk.", "krrrrrk", "kkkxkkk", "kxxxxxk", ".kxxxk.", "..kkk.."];

const MART_SIGN = ["x...x", "xx.xx", "x.x.x", "x...x"];

const GYM_BADGE = ["kkkkkkk", "kYyyyok", "kyYyyok", ".kyyok.", "..kok..", "...k..."];

const bottomOf = (wall: Box) => wall.y + wall.height - 2;

function pokemonCenter(): Sprite {
  return building({
    width: 25,
    roofHeight: 9,
    roofTop: 13,
    wallHeight: 10,
    roof: "red",
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawWindow(sprite, 17, wall.y + 3, 5, 4);
      drawGlassDoor(sprite, 10, bottomOf(wall), 5, 6);
      stamp(sprite, POKE_BALL, GLYPHS, 9, 1);
    },
  });
}

function mart(): Sprite {
  return building({
    width: 21,
    roofHeight: 7,
    roofTop: 19,
    wallHeight: 10,
    roof: "blue",
    shingles: false,
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawWindow(sprite, 13, wall.y + 3, 5, 4);
      drawGlassDoor(sprite, 8, bottomOf(wall), 5, 6);
      stamp(sprite, MART_SIGN, GLYPHS, 8, 1);
    },
  });
}

function gym(): Sprite {
  return building({
    width: 25,
    roofHeight: 10,
    roofTop: 9,
    wallHeight: 10,
    roof: "orange",
    wall: WALLS.steel,
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawWindow(sprite, 17, wall.y + 3, 5, 4);
      drawDoor(sprite, 10, bottomOf(wall), 5, 6);
      fillRect(sprite, 12, bottomOf(wall) - 4, 1, 5, INK);
      stamp(sprite, GYM_BADGE, GLYPHS, 9, 2);
    },
  });
}

function house(roof: RoofName): Sprite {
  return building({
    width: 18,
    roofHeight: 8,
    roofTop: 4,
    wallHeight: 9,
    roof,
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawDoor(sprite, 10, bottomOf(wall), 4, 6);
    },
  });
}

function houseWide(roof: RoofName): Sprite {
  return building({
    width: 22,
    roofHeight: 6,
    roofTop: 16,
    wallHeight: 9,
    roof,
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawWindow(sprite, 9, wall.y + 3, 5, 4);
      drawDoor(sprite, 15, bottomOf(wall), 4, 6);
    },
  });
}

/** La Tour Prisme d'Illumis : quatre pieds de fer, deux étages, un fût ajouré et son prisme allumé. */
function prismTower(): Sprite {
  const sprite = createSprite(37, 76);
  const middle = 18;
  const iron = hex("#8c96a8");
  const shade = hex("#5a6478");
  const bright = hex("#d0d8e4");
  // La demi-largeur de la tour à chaque ligne, du sommet (7) au sol.
  const halfAt = (y: number): number => Math.round(1.5 + 15 * ((y - 7) / 68) ** 2.1);
  for (let y = 7; y < 75; y++) {
    const half = halfAt(y);
    // L'arche entre les pieds.
    const arch = y > 58 ? Math.round(half - 5 - (74 - y) / 8) : -1;
    for (let dx = -half; dx <= half; dx++) {
      if (Math.abs(dx) <= arch) {
        continue;
      }
      const edge = Math.abs(dx) === half || Math.abs(dx) === arch + 1;
      const lattice = (y + dx) % 4 === 0 || (y - dx) % 4 === 0;
      setPixel(sprite, middle + dx, y, edge ? INK : lattice ? bright : dx > 0 ? shade : iron);
    }
  }
  for (const [y, half] of [
    [36, 7],
    [56, 13],
  ] as const) {
    fillRect(sprite, middle - half, y, half * 2 + 1, 4, INK);
    fillRect(sprite, middle - half + 1, y + 1, half * 2 - 1, 2, bright);
    drawWindow(sprite, middle - 3, y - 1, 7, 4);
  }
  drawWindow(sprite, middle - 3, 1, 7, 7);
  fillRect(sprite, middle, 0, 1, 1, INK);
  return sprite;
}

/** Labo du Pr Chen : long toit gris, rangée de fenêtres, porte au milieu. */
function oakLab(): Sprite {
  return building({
    width: 31,
    roofHeight: 7,
    roofTop: 27,
    wallHeight: 10,
    roof: "gray",
    decorate: (sprite, wall) => {
      for (const x of [3, 8, 19, 24]) {
        drawWindow(sprite, x, wall.y + 3, 4, 4);
      }
      drawDoor(sprite, 13, bottomOf(wall), 5, 6);
    },
  });
}

function smallLab(): Sprite {
  return building({
    width: 21,
    roofHeight: 6,
    roofTop: 19,
    wallHeight: 10,
    roof: "gray",
    shingles: false,
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 4, 4);
      drawWindow(sprite, 14, wall.y + 3, 4, 4);
      drawDoor(sprite, 8, bottomOf(wall), 5, 6);
    },
  });
}

const TOWER_WINDOW = hex("#5c4878");

/** Tour Pokémon : flèche puis étages lilas sous des auvents violets, porte au rez-de-chaussée. */
export function pokemonTower(tiers: number): Sprite {
  const width = 18;
  const spire = 7;
  const sprite = createSprite(width, spire + tiers * 9);
  const tone = ROOFS.purple;
  setPixel(sprite, 8, 0, INK);
  setPixel(sprite, 9, 0, INK);
  drawRoof(sprite, 4, 1, 10, spire, 2, tone, false);
  for (let tier = 0; tier < tiers; tier++) {
    const roofY = spire - 1 + tier * 9;
    drawWall(sprite, 2, roofY + 3, 14, 7, WALLS.lilac);
    for (const x of [5, 11]) {
      fillRect(sprite, x, roofY + 5, 2, 3, TOWER_WINDOW);
      setPixel(sprite, x, roofY + 5, tone.light);
      markGlass(sprite, x, roofY + 5, 2, 3);
    }
    drawRoof(sprite, 0, roofY, width, 4, 12, tone, false);
  }
  const bottom = sprite.height - 2;
  fillRect(sprite, 5, bottom - 3, 2, 3, WALLS.lilac.main);
  fillRect(sprite, 11, bottom - 3, 2, 3, WALLS.lilac.main);
  drawDoor(sprite, 7, bottom, 4, 5);
  return sprite;
}

/** Musée d'Argenta : fronton gris à oculus, colonnade, porte sombre au centre. */
function museum(): Sprite {
  return building({
    width: 31,
    roofHeight: 8,
    roofTop: 3,
    wallHeight: 10,
    roof: "gray",
    wall: WALLS.stone,
    decorate: (sprite, wall) => {
      for (let x = 3; x < 27; x += 4) {
        if (x > 10 && x < 19) {
          continue;
        }
        fillRect(sprite, x, wall.y + 2, 2, wall.height - 3, WHITE);
        fillRect(sprite, x + 2, wall.y + 2, 1, wall.height - 3, WALLS.stone.shadow);
      }
      drawDoor(sprite, 13, bottomOf(wall), 5, 7);
      drawWindow(sprite, 14, 3, 3, 3);
      fillRect(sprite, 2, bottomOf(wall), 27, 1, WALLS.stone.shade);
    },
  });
}

/** Entrée du Parc Safari : toit de chaume, mur de bois à poteaux, grand portail ouvert. */
function safariGate(): Sprite {
  return building({
    width: 25,
    roofHeight: 8,
    roofTop: 9,
    wallHeight: 10,
    roof: "straw",
    wall: WALLS.wood,
    decorate: (sprite, wall) => {
      for (const x of [2, 9, 15, 21]) {
        fillRect(sprite, x, wall.y + 2, 1, wall.height - 3, WALLS.wood.shadow);
      }
      drawWindow(sprite, 4, wall.y + 3, 4, 4);
      drawWindow(sprite, 17, wall.y + 3, 4, 4);
      fillRect(sprite, 10, bottomOf(wall) - 5, 5, 6, INK);
      fillRect(sprite, 11, bottomOf(wall) - 4, 3, 5, hex("#403028"));
    },
  });
}

/** Centre commercial de Céladopole : toit plat vert, quatre étages de fenêtres, vitrines au rez-de-chaussée. */
function departmentStore(): Sprite {
  return building({
    width: 25,
    roofHeight: 5,
    roofTop: 23,
    wallHeight: 36,
    roof: "green",
    shingles: false,
    decorate: (sprite, wall) => {
      for (let floor = 0; floor < 4; floor++) {
        const y = wall.y + 3 + floor * 6;
        for (const x of [3, 8, 13, 18]) {
          drawWindow(sprite, x, y, 4, 4);
        }
        fillRect(sprite, 2, y + 5, 20, 1, WALLS.cream.shade);
      }
      drawWindow(sprite, 3, bottomOf(wall) - 4, 5, 5);
      drawWindow(sprite, 17, bottomOf(wall) - 4, 5, 5);
      drawGlassDoor(sprite, 10, bottomOf(wall), 5, 6);
      fillRect(sprite, 8, wall.y + 26, 9, 2, ROOFS.green.dark);
      fillRect(sprite, 9, wall.y + 26, 7, 1, ROOFS.green.light);
    },
  });
}

const GLASS_LIGHT = hex("#98e0f8");
const GLASS_DEEP = hex("#3878a8");

/** Sylphe SARL : tour de verre, couronne dorée, antenne au voyant rouge. */
function silphTower(): Sprite {
  const width = 25;
  const height = 50;
  const sprite = createSprite(width, height);
  fillRect(sprite, 12, 0, 1, 5, INK);
  setPixel(sprite, 12, 0, GLYPHS.r ?? INK);
  drawWall(sprite, 1, 4, 23, height - 4, WALLS.steel);
  fillRect(sprite, 2, 5, 21, 3, GLYPHS.y ?? INK);
  fillRect(sprite, 2, 5, 21, 1, GLYPHS.Y ?? INK);
  fillRect(sprite, 2, 8, 21, 1, INK);
  for (let y = 10; y <= height - 12; y += 4) {
    for (const x of [3, 8, 13, 18]) {
      fillRect(sprite, x, y, 4, 1, GLASS_LIGHT);
      fillRect(sprite, x, y + 1, 4, 1, GLASS_DEEP);
      setPixel(sprite, x, y, WHITE);
      markGlass(sprite, x, y, 4, 2);
    }
  }
  const bottom = height - 2;
  fillRect(sprite, 2, bottom - 6, 21, 1, WALLS.steel.shadow);
  drawWindow(sprite, 3, bottom - 4, 5, 5);
  drawWindow(sprite, 17, bottom - 4, 5, 5);
  drawGlassDoor(sprite, 10, bottom, 5, 6);
  return sprite;
}

/** Plateau Indigo : long bâtiment de la Ligue et sa tour centrale à l'orbe doré. */
function league(): Sprite {
  const sprite = createSprite(50, 28);
  const tower = building({
    width: 20,
    roofHeight: 7,
    roofTop: 8,
    wallHeight: 6,
    roof: "league",
    decorate: (s, wall) => {
      drawWindow(s, 3, wall.y + 2, 4, 3);
      drawWindow(s, 8, wall.y + 2, 4, 3);
      drawWindow(s, 13, wall.y + 2, 4, 3);
    },
  });
  blitWithGlass(sprite, tower, 15, 0);
  stamp(sprite, ["..kk..", ".kYyk.", "kyyyok", ".kook.", "..kk.."], GLYPHS, 22, 0);
  const main = building({
    width: 50,
    roofHeight: 8,
    roofTop: 44,
    wallHeight: 10,
    roof: "league",
    decorate: (s, wall) => {
      for (const x of [3, 9, 15, 31, 37, 43]) {
        drawWindow(s, x, wall.y + 3, 4, 4);
      }
      drawGlassDoor(s, 22, bottomOf(wall), 6, 7);
      fillRect(s, 21, wall.y + 2, 8, 1, GLYPHS.y ?? INK);
    },
  });
  blitWithGlass(sprite, main, 0, 11);
  return sprite;
}

const ANCHOR = ["..x..", ".xxx.", "..x..", "x.x.x", ".xxx."];

/** Capitainerie de Carmin sur Mer : toit d'ardoise à ancre, murs de pierre, grand portail de hangar. */
function harborOffice(): Sprite {
  return building({
    width: 30,
    roofHeight: 8,
    roofTop: 22,
    wallHeight: 10,
    roof: "slate",
    wall: WALLS.stone,
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawWindow(sprite, 21, wall.y + 3, 5, 4);
      fillRect(sprite, 11, bottomOf(wall) - 6, 8, 7, INK);
      fillRect(sprite, 12, bottomOf(wall) - 5, 6, 6, hex("#5a5a68"));
      for (let x = 13; x < 18; x += 2) {
        fillRect(sprite, x, bottomOf(wall) - 5, 1, 6, hex("#44444f"));
      }
      stamp(sprite, ANCHOR, GLYPHS, 12, 1);
    },
  });
}

const BLADE = hex("#f8f8ff");

/** Éolienne de Bourg Geon : mât d'acier et trois pales, le village du vent. */
function windTurbine(): Sprite {
  const sprite = createSprite(19, 32);
  fillRect(sprite, 8, 9, 3, 23, INK);
  fillRect(sprite, 9, 9, 1, 22, WALLS.steel.main);
  for (let i = 1; i < 9; i++) {
    const blade: readonly (readonly [number, number])[] = [
      [9, 9 - i],
      [9 + i, 9 + Math.round(i / 2)],
      [9 - i, 9 + Math.round(i / 2)],
    ];
    for (const [x, y] of blade) {
      fillRect(sprite, x, y, 1, 2, BLADE);
      setPixel(sprite, x, y + 2, INK);
    }
  }
  fillRect(sprite, 8, 8, 3, 3, INK);
  setPixel(sprite, 9, 9, GLYPHS.y ?? INK);
  return sprite;
}

/** Four à charbon d'Écorcia : dôme de brique et bouche noire, bûches au pied. */
function charcoalKiln(): Sprite {
  const sprite = createSprite(17, 14);
  drawShape(
    sprite,
    0,
    0,
    17,
    14,
    (x, y) => ((x - 8) / 8.5) ** 2 + ((y - 13) / 13.5) ** 2 <= 1,
    (x, y, near) => {
      if (near.top || near.left) {
        return ROOFS.brown.light;
      }
      return y % 3 === 0 || (x + (y % 2) * 2) % 5 === 0 ? ROOFS.brown.dark : ROOFS.brown.main;
    },
  );
  fillRect(sprite, 6, 8, 5, 6, INK);
  fillRect(sprite, 7, 11, 3, 2, GLYPHS.o ?? INK);
  return sprite;
}

/** Théâtre de Danse de Rosalia : double toit violet, murs de bois, lanternes rouges à la porte. */
function danceTheater(): Sprite {
  const sprite = createSprite(33, 25);
  drawRoof(sprite, 7, 0, 19, 6, 9, ROOFS.purple, false);
  drawWall(sprite, 9, 5, 15, 5, WALLS.wood);
  const hall = building({
    width: 33,
    roofHeight: 7,
    roofTop: 21,
    wallHeight: 10,
    roof: "purple",
    wall: WALLS.wood,
    decorate: (s, wall) => {
      for (const x of [3, 8, 21, 26]) {
        drawWindow(s, x, wall.y + 3, 4, 4);
      }
      drawDoor(s, 14, bottomOf(wall), 5, 6);
      for (const x of [12, 19]) {
        fillRect(s, x, wall.y + 3, 1, 3, GLYPHS.r ?? INK);
      }
    },
  });
  blitWithGlass(sprite, hall, 0, 9);
  return sprite;
}

/** Pharmacie d'Irisia : toit de tuiles sarcelle, croix verte au fronton. */
function pharmacy(): Sprite {
  return building({
    width: 21,
    roofHeight: 8,
    roofTop: 15,
    wallHeight: 10,
    roof: "teal",
    decorate: (sprite, wall) => {
      drawWindow(sprite, 3, wall.y + 3, 5, 4);
      drawWindow(sprite, 13, wall.y + 3, 5, 4);
      drawDoor(sprite, 8, bottomOf(wall), 5, 6);
      fillRect(sprite, 8, 1, 5, 5, WHITE);
      fillRect(sprite, 10, 1, 1, 5, ROOFS.green.dark);
      fillRect(sprite, 8, 3, 5, 1, ROOFS.green.dark);
    },
  });
}

function shrub(): Sprite {
  const sprite = createSprite(11, 13);
  drawRoundTree(sprite, 5, 5, 5);
  return sprite;
}

interface Placement {
  sprite: Sprite;
  x: number;
  y: number;
}

const at = (sprite: Sprite, x: number, y: number): Placement => ({ sprite, x, y });

/** Compose une ville de l'arrière vers l'avant ; `width` fixe l'axe (pied = width / 2). */
function compose(width: number, placements: readonly Placement[]): Sprite {
  const height = Math.max(...placements.map((p) => p.y + p.sprite.height));
  const town = createSprite(width, height);
  for (const { sprite, x, y } of placements) {
    blitWithGlass(town, sprite, x, y);
  }
  return town;
}

export function buildTowns(): Record<string, Sprite> {
  const center = pokemonCenter();
  const shop = mart();
  const arena = gym();

  return {
    "pallet-town": compose(46, [
      at(oakLab(), 8, 0),
      at(house("red"), 0, 16),
      at(house("green"), 28, 16),
    ]),
    "lavender-town": compose(56, [
      at(house("purple"), 4, 0),
      at(houseWide("teal"), 30, 3),
      at(shop, 2, 19),
      at(center, 31, 17),
    ]),
    "cinnabar-island": compose(56, [
      at(arena, 0, 0),
      at(house("red"), 34, 4),
      at(smallLab(), 1, 19),
      at(center, 31, 18),
    ]),
    "indigo-plateau": compose(50, [at(league(), 0, 0)]),
    "viridian-city": compose(56, [at(arena, 15, 0), at(center, 0, 18), at(shop, 31, 20)]),
    "pewter-city": compose(56, [at(museum(), 12, 0), at(arena, 0, 16), at(center, 31, 18)]),
    "fuchsia-city": compose(56, [
      at(shrub(), 3, 5),
      at(shrub(), 42, 5),
      at(safariGate(), 15, 0),
      at(center, 0, 18),
      at(shop, 31, 20),
    ]),
    "cerulean-city": compose(64, [
      at(arena, 0, 2),
      at(house("brown"), 27, 0),
      at(house("green"), 46, 4),
      at(center, 4, 22),
      at(shop, 35, 24),
    ]),
    "vermilion-city": compose(64, [
      at(houseWide("green"), 0, 6),
      at(harborOffice(), 32, 2),
      at(center, 4, 22),
      at(shop, 35, 24),
    ]),
    "celadon-city": compose(76, [
      at(departmentStore(), 25, 0),
      at(arena, 0, 16),
      at(center, 51, 18),
      at(house("brown"), 17, 36),
      at(houseWide("teal"), 41, 38),
    ]),
    "saffron-city": compose(76, [
      at(silphTower(), 25, 0),
      at(arena, 0, 22),
      at(center, 51, 24),
      at(house("purple"), 17, 44),
      at(shop, 41, 45),
    ]),
    "new-bark-town": compose(56, [
      at(oakLab(), 2, 1),
      at(windTurbine(), 36, 0),
      at(house("red"), 3, 19),
      at(house("green"), 34, 19),
    ]),
    "cherrygrove-city": compose(56, [
      at(shrub(), 4, 4),
      at(houseWide("red"), 17, 0),
      at(shrub(), 42, 4),
      at(center, 0, 15),
      at(shop, 32, 17),
    ]),
    "violet-city": compose(64, [
      at(arena, 0, 2),
      at(houseWide("purple"), 38, 2),
      at(shrub(), 27, 6),
      at(center, 3, 22),
      at(shop, 36, 24),
    ]),
    "azalea-town": compose(56, [
      at(arena, 0, 0),
      at(charcoalKiln(), 34, 2),
      at(center, 0, 18),
      at(house("straw"), 34, 19),
    ]),
    "goldenrod-city": compose(76, [
      at(departmentStore(), 25, 0),
      at(arena, 0, 16),
      at(silphTower(), 51, 3),
      at(center, 8, 36),
      at(shop, 42, 38),
    ]),
    "ecruteak-city": compose(64, [at(danceTheater(), 15, 0), at(arena, 0, 19), at(center, 38, 19)]),
    "olivine-city": compose(64, [
      at(arena, 0, 0),
      at(harborOffice(), 32, 2),
      at(center, 4, 21),
      at(shop, 35, 23),
    ]),
    "cianwood-city": compose(56, [
      at(arena, 0, 0),
      at(pharmacy(), 33, 1),
      at(house("straw"), 5, 20),
      at(center, 31, 19),
    ]),
    "mahogany-town": compose(56, [
      at(arena, 0, 0),
      at(house("brown"), 34, 2),
      at(shop, 3, 19),
      at(center, 31, 18),
    ]),
    "blackthorn-city": compose(56, [
      at(arena, 15, 0),
      at(house("slate"), 0, 4),
      at(house("slate"), 38, 4),
      at(center, 0, 20),
      at(shop, 32, 22),
    ]),
    "littleroot-town": compose(46, [
      at(oakLab(), 8, 0),
      at(house("brown"), 0, 16),
      at(house("brown"), 28, 16),
    ]),
    "oldale-town": compose(56, [
      at(shrub(), 22, 4),
      at(house("straw"), 2, 1),
      at(house("straw"), 34, 1),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "petalburg-city": compose(56, [
      at(arena, 15, 0),
      at(shrub(), 2, 6),
      at(shrub(), 43, 6),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "rustboro-city": compose(76, [
      at(silphTower(), 25, 0),
      at(houseWide("slate"), 0, 18),
      at(houseWide("slate"), 50, 18),
      at(arena, 0, 36),
      at(center, 42, 38),
    ]),
    "dewford-town": compose(46, [at(arena, 8, 0), at(house("straw"), 0, 18), at(center, 21, 17)]),
    "slateport-city": compose(64, [
      at(harborOffice(), 0, 2),
      at(museum(), 32, 0),
      at(center, 4, 23),
      at(shop, 35, 25),
    ]),
    "mauville-city": compose(64, [
      at(arena, 0, 2),
      at(houseWide("teal"), 38, 2),
      at(shrub(), 27, 6),
      at(center, 3, 22),
      at(shop, 36, 24),
    ]),
    "verdanturf-town": compose(56, [
      at(house("green"), 3, 1),
      at(shrub(), 22, 4),
      at(house("green"), 34, 1),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "lavaridge-town": compose(56, [
      at(arena, 0, 0),
      at(house("red"), 34, 3),
      at(shop, 3, 20),
      at(center, 31, 18),
    ]),
    "fallarbor-town": compose(56, [
      at(house("slate"), 3, 1),
      at(shrub(), 22, 4),
      at(house("brown"), 34, 1),
      at(shop, 3, 20),
      at(center, 31, 18),
    ]),
    "fortree-city": compose(56, [
      at(shrub(), 0, 2),
      at(arena, 15, 0),
      at(shrub(), 44, 2),
      at(house("green"), 3, 19),
      at(center, 31, 18),
    ]),
    "lilycove-city": compose(64, [
      at(departmentStore(), 0, 0),
      at(harborOffice(), 34, 8),
      at(center, 3, 30),
      at(houseWide("teal"), 37, 31),
    ]),
    "mossdeep-city": compose(56, [
      at(arena, 0, 2),
      at(windTurbine(), 36, 0),
      at(center, 0, 21),
      at(shop, 32, 23),
    ]),
    "sootopolis-city": compose(56, [
      at(house("slate"), 0, 3),
      at(arena, 15, 0),
      at(house("slate"), 38, 3),
      at(center, 0, 20),
      at(shop, 32, 22),
    ]),
    "pacifidlog-town": compose(56, [
      at(house("straw"), 2, 1),
      at(house("straw"), 34, 1),
      at(house("brown"), 4, 18),
      at(center, 31, 17),
    ]),
    "ever-grande-city": compose(50, [at(league(), 0, 0)]),
    "twinleaf-town": compose(46, [
      at(shrub(), 0, 3),
      at(houseWide("red"), 10, 0),
      at(house("red"), 0, 16),
      at(house("red"), 28, 16),
    ]),
    "sandgem-town": compose(56, [
      at(oakLab(), 14, 0),
      at(shrub(), 2, 5),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "nuvema-town": compose(46, [
      at(smallLab(), 8, 0),
      at(house("teal"), 0, 16),
      at(house("red"), 28, 16),
    ]),
    "accumula-town": compose(56, [
      at(houseWide("red"), 2, 1),
      at(house("green"), 34, 0),
      at(center, 2, 19),
      at(shop, 32, 20),
    ]),
    "striaton-city": compose(56, [
      at(arena, 0, 0),
      at(shrub(), 38, 5),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "nacrene-city": compose(64, [
      at(museum(), 0, 0),
      at(houseWide("teal"), 38, 4),
      at(center, 4, 20),
      at(shop, 36, 22),
    ]),
    // Volucité, la plus grande ville d'Unys : deux rangs de tours de verre au-dessus des quais.
    "castelia-city": compose(172, [
      at(silphTower(), 22, 8),
      at(silphTower(), 48, 2),
      at(silphTower(), 74, 0),
      at(silphTower(), 100, 4),
      at(silphTower(), 126, 10),
      at(departmentStore(), 4, 32),
      at(silphTower(), 34, 24),
      at(silphTower(), 61, 20),
      at(silphTower(), 88, 22),
      at(departmentStore(), 114, 34),
      at(houseWide("slate"), 142, 48),
      at(center, 6, 62),
      at(arena, 44, 62),
      at(shop, 84, 66),
      at(harborOffice(), 118, 62),
    ]),
    "nimbasa-city": compose(64, [
      at(danceTheater(), 0, 0),
      at(arena, 36, 2),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    "driftveil-city": compose(64, [
      at(harborOffice(), 0, 0),
      at(arena, 32, 2),
      at(center, 4, 20),
      at(shop, 36, 22),
    ]),
    "mistralton-city": compose(56, [
      at(arena, 0, 0),
      at(windTurbine(), 38, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "icirrus-city": compose(56, [
      at(arena, 0, 0),
      at(house("blue"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "opelucid-city": compose(64, [
      at(pokemonTower(2), 0, 0),
      at(arena, 30, 2),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    "lacunosa-town": compose(56, [
      at(houseWide("purple"), 2, 1),
      at(house("teal"), 34, 0),
      at(center, 2, 19),
      at(shop, 32, 20),
    ]),
    "undella-town": compose(56, [
      at(houseWide("blue"), 2, 1),
      at(house("blue"), 34, 0),
      at(center, 2, 19),
      at(shop, 32, 20),
    ]),
    "black-city": compose(64, [
      at(silphTower(), 6, 0),
      at(silphTower(), 33, 4),
      at(center, 2, 36),
      at(shop, 34, 38),
    ]),
    // Illumis, la capitale de Kalos : la Tour Prisme au milieu de ses immeubles.
    "lumiose-city": compose(176, [
      at(silphTower(), 22, 16),
      at(silphTower(), 46, 8),
      at(silphTower(), 104, 8),
      at(silphTower(), 128, 16),
      at(prismTower(), 68, 0),
      at(departmentStore(), 2, 38),
      at(silphTower(), 34, 30),
      at(silphTower(), 116, 30),
      at(departmentStore(), 142, 40),
      at(houseWide("slate"), 4, 64),
      at(center, 38, 72),
      at(arena, 75, 74),
      at(shop, 112, 76),
      at(houseWide("slate"), 146, 66),
    ]),
    "vaniville-town": compose(56, [
      at(house("red"), 3, 2),
      at(shrub(), 23, 5),
      at(house("blue"), 34, 2),
      at(houseWide("brown"), 17, 20),
    ]),
    "aquacorde-town": compose(56, [
      at(houseWide("orange"), 2, 1),
      at(house("brown"), 34, 0),
      at(house("red"), 4, 20),
      at(shop, 32, 20),
    ]),
    "santalune-city": compose(56, [
      at(arena, 0, 0),
      at(shrub(), 38, 5),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "camphrier-town": compose(56, [
      at(houseWide("brown"), 2, 1),
      at(house("slate"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "ambrette-town": compose(56, [at(museum(), 8, 0), at(center, 0, 20), at(shop, 32, 22)]),
    "cyllage-city": compose(64, [
      at(arena, 0, 2),
      at(houseWide("teal"), 36, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    "geosenge-town": compose(56, [
      at(house("straw"), 3, 1),
      at(shrub(), 22, 4),
      at(house("straw"), 34, 1),
      at(center, 16, 18),
    ]),
    "shalour-city": compose(56, [
      at(arena, 0, 0),
      at(house("slate"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "coumarine-city": compose(64, [
      at(harborOffice(), 0, 0),
      at(arena, 32, 2),
      at(center, 4, 20),
      at(shop, 36, 22),
    ]),
    "laverre-city": compose(56, [
      at(arena, 0, 0),
      at(house("purple"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "dendemille-town": compose(56, [
      at(windTurbine(), 2, 0),
      at(houseWide("brown"), 28, 6),
      at(center, 0, 26),
      at(shop, 32, 27),
    ]),
    "anistar-city": compose(64, [
      at(arena, 0, 2),
      at(pokemonTower(1), 34, 0),
      at(center, 4, 24),
      at(shop, 36, 26),
    ]),
    "couriway-town": compose(56, [
      at(houseWide("teal"), 2, 1),
      at(house("green"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "snowbelle-city": compose(56, [
      at(arena, 15, 0),
      at(house("slate"), 0, 4),
      at(house("slate"), 38, 4),
      at(center, 0, 20),
      at(shop, 32, 22),
    ]),
    "kiloude-city": compose(64, [
      at(danceTheater(), 0, 0),
      at(houseWide("red"), 36, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    // Paldea.
    "cabo-poco": compose(56, [
      at(house("orange"), 3, 2),
      at(shrub(), 23, 5),
      at(house("straw"), 34, 2),
      at(houseWide("orange"), 17, 20),
    ]),
    "los-platos": compose(56, [
      at(houseWide("straw"), 2, 1),
      at(house("orange"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    mesagoza: compose(76, [
      at(departmentStore(), 0, 0),
      at(houseWide("orange"), 42, 4),
      at(center, 8, 34),
      at(shop, 42, 36),
    ]),
    cortondo: compose(56, [
      at(houseWide("straw"), 2, 1),
      at(house("straw"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    artazon: compose(56, [
      at(houseWide("teal"), 2, 1),
      at(house("orange"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    levincia: compose(64, [
      at(harborOffice(), 0, 0),
      at(houseWide("teal"), 34, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    cascarrafa: compose(56, [
      at(houseWide("orange"), 2, 1),
      at(house("blue"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "porto-marinada": compose(64, [
      at(harborOffice(), 0, 0),
      at(houseWide("blue"), 34, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    medali: compose(56, [
      at(houseWide("red"), 2, 1),
      at(house("straw"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    zapapico: compose(56, [
      at(houseWide("brown"), 2, 1),
      at(house("brown"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    montenevera: compose(56, [
      at(houseWide("slate"), 2, 1),
      at(house("purple"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    alfornada: compose(56, [
      at(houseWide("orange"), 2, 1),
      at(house("brown"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    // Galar.
    postwick: compose(56, [
      at(house("slate"), 3, 2),
      at(shrub(), 23, 5),
      at(house("brown"), 34, 2),
      at(houseWide("brown"), 17, 20),
    ]),
    wedgehurst: compose(56, [
      at(houseWide("purple"), 2, 1),
      at(house("slate"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    motostoke: compose(76, [
      at(departmentStore(), 0, 0),
      at(houseWide("red"), 42, 4),
      at(center, 8, 34),
      at(shop, 42, 36),
    ]),
    turffield: compose(56, [
      at(house("straw"), 3, 0),
      at(houseWide("brown"), 28, 1),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    hulbury: compose(64, [
      at(harborOffice(), 0, 0),
      at(houseWide("blue"), 34, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    hammerlocke: compose(76, [
      at(departmentStore(), 0, 0),
      at(houseWide("slate"), 42, 4),
      at(center, 8, 34),
      at(shop, 42, 36),
    ]),
    "stow-on-side": compose(56, [
      at(house("orange"), 3, 1),
      at(houseWide("orange"), 28, 2),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    ballonlea: compose(56, [
      at(house("purple"), 3, 1),
      at(shrub(), 22, 4),
      at(house("teal"), 34, 1),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    circhester: compose(56, [
      at(houseWide("slate"), 2, 1),
      at(house("blue"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    spikemuth: compose(56, [at(danceTheater(), 11, 0), at(center, 0, 20), at(shop, 32, 22)]),
    wyndon: compose(76, [
      at(departmentStore(), 0, 0),
      at(danceTheater(), 40, 0),
      at(center, 8, 34),
      at(shop, 42, 36),
    ]),
    // Alola.
    "iki-town": compose(56, [
      at(house("straw"), 3, 2),
      at(shrub(), 23, 5),
      at(house("straw"), 34, 2),
      at(houseWide("brown"), 17, 20),
    ]),
    "hauoli-city": compose(76, [
      at(departmentStore(), 0, 0),
      at(harborOffice(), 42, 4),
      at(center, 8, 34),
      at(shop, 42, 36),
    ]),
    "heahea-city": compose(64, [
      at(harborOffice(), 0, 0),
      at(houseWide("orange"), 34, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    "paniola-town": compose(56, [
      at(houseWide("brown"), 2, 1),
      at(house("red"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "royal-avenue": compose(56, [at(danceTheater(), 11, 0), at(center, 0, 20), at(shop, 32, 22)]),
    "konikoni-city": compose(56, [
      at(houseWide("red"), 2, 1),
      at(house("orange"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "malie-city": compose(64, [
      at(danceTheater(), 0, 0),
      at(houseWide("purple"), 36, 4),
      at(center, 4, 22),
      at(shop, 36, 24),
    ]),
    "tapu-village": compose(56, [
      at(house("slate"), 3, 1),
      at(shrub(), 22, 4),
      at(house("slate"), 34, 1),
      at(center, 16, 18),
    ]),
    "seafolk-village": compose(56, [
      at(house("teal"), 2, 0),
      at(house("blue"), 34, 0),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "jubilife-city": compose(76, [
      at(silphTower(), 25, 0),
      at(departmentStore(), 0, 4),
      at(houseWide("teal"), 50, 14),
      at(center, 8, 36),
      at(shop, 42, 38),
    ]),
    "oreburgh-city": compose(56, [
      at(arena, 0, 0),
      at(charcoalKiln(), 34, 2),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "floaroma-town": compose(56, [
      at(shrub(), 3, 5),
      at(houseWide("green"), 16, 0),
      at(shrub(), 43, 5),
      at(center, 0, 17),
      at(shop, 32, 19),
    ]),
    "eterna-city": compose(56, [
      at(arena, 0, 0),
      at(house("slate"), 34, 2),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "hearthome-city": compose(64, [
      at(danceTheater(), 15, 0),
      at(arena, 0, 19),
      at(center, 38, 19),
    ]),
    "solaceon-town": compose(56, [
      at(house("straw"), 3, 1),
      at(shrub(), 22, 4),
      at(house("straw"), 34, 1),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "veilstone-city": compose(64, [
      at(departmentStore(), 0, 0),
      at(arena, 34, 6),
      at(center, 3, 30),
      at(houseWide("slate"), 37, 31),
    ]),
    "pastoria-city": compose(64, [
      at(arena, 0, 2),
      at(safariGate(), 34, 2),
      at(center, 3, 22),
      at(shop, 36, 24),
    ]),
    "celestic-town": compose(56, [
      at(house("brown"), 3, 1),
      at(shrub(), 22, 4),
      at(house("brown"), 34, 1),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
    "canalave-city": compose(64, [
      at(arena, 0, 0),
      at(harborOffice(), 32, 2),
      at(center, 4, 21),
      at(shop, 35, 23),
    ]),
    "snowpoint-city": compose(56, [
      at(arena, 15, 0),
      at(house("slate"), 0, 4),
      at(house("slate"), 38, 4),
      at(center, 0, 20),
      at(shop, 32, 22),
    ]),
    "sunyshore-city": compose(64, [
      at(arena, 0, 2),
      at(windTurbine(), 38, 0),
      at(center, 3, 22),
      at(shop, 36, 24),
    ]),
    "pokemon-league": compose(50, [at(league(), 0, 0)]),
    "fight-area": compose(56, [
      at(houseWide("red"), 0, 2),
      at(harborOffice(), 28, 0),
      at(center, 0, 19),
      at(shop, 32, 21),
    ]),
    "survival-area": compose(56, [
      at(house("brown"), 3, 1),
      at(shrub(), 22, 4),
      at(house("slate"), 34, 1),
      at(shop, 3, 20),
      at(center, 31, 18),
    ]),
    "resort-area": compose(56, [
      at(houseWide("teal"), 0, 2),
      at(shrub(), 30, 5),
      at(shrub(), 43, 5),
      at(center, 0, 18),
      at(shop, 32, 20),
    ]),
  };
}
