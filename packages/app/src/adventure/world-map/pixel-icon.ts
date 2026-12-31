/** Un rectangle d'un dessin, en pixels du dessin : colonne, ligne, largeur, hauteur. */
export type PixelCell = readonly [number, number, number, number];

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** Un dessin en pixels, de la couleur du texte ; sa taille vient du CSS. */
export function pixelSvg(
  className: string,
  width: number,
  height: number,
  cells: readonly PixelCell[],
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("aria-hidden", "true");
  for (const [x, y, cellWidth, cellHeight] of cells) {
    const rect = document.createElementNS(SVG_NAMESPACE, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", String(cellWidth));
    rect.setAttribute("height", String(cellHeight));
    rect.setAttribute("fill", "currentColor");
    svg.append(rect);
  }
  return svg;
}

/** Dessins maison, une chaîne par ligne de pixels. */
const PIXEL_ICONS = {
  star: [
    "......#......",
    ".....###.....",
    ".....###.....",
    "....#####....",
    "#############",
    ".###########.",
    "..#########..",
    "...#######...",
    "...#######...",
    "..#########..",
    "..####.####..",
    ".###.....###.",
    ".#.........#.",
  ],
  starOutline: [
    "......#......",
    ".....#.#.....",
    ".....#.#.....",
    "....#...#....",
    "####.....####",
    ".#.........#.",
    "..#.......#..",
    "...#.....#...",
    "...#.....#...",
    "..#...#...#..",
    "..#.##.##.#..",
    ".###.....###.",
    ".#.........#.",
  ],
  foot: [
    "..#####........",
    "..#####........",
    "..######.......",
    "..####.##......",
    "..#####.###....",
    "..####.#######.",
    "..#############",
    "...............",
    "..#############",
    "..############.",
  ],
  bicycle: [
    "...........##....",
    "...####.....#....",
    ".....#......#....",
    ".....########....",
    "..#####....####..",
    ".#..###...##.#.#.",
    "#..#..##.##..#..#",
    "#..######.#..#..#",
    "#.....#...#.....#",
    ".#...#.....#...#.",
    "..###.......###..",
  ],
  mount: [
    "...##...##...",
    "..####.####..",
    "..####.####..",
    "##.##...##.##",
    "###.......###",
    "##...###...##",
    "....#####....",
    "...#######...",
    "..#########..",
    "..#########..",
    "...###.###...",
  ],
  export: [
    ".....#.....",
    "....###....",
    "...#####...",
    "..#######..",
    "....###....",
    "....###....",
    "....###....",
    "##.......##",
    "##.......##",
    "###########",
    "###########",
  ],
  quit: [
    "######......",
    "##..........",
    "##.....#....",
    "##.....##...",
    "##..######..",
    "##..#######.",
    "##..######..",
    "##.....##...",
    "##.....#....",
    "##..........",
    "######......",
  ],
  reset: [
    "....#####..#",
    "..##....####",
    "..#......###",
    ".#......####",
    "#...........",
    "#...........",
    "#..........#",
    ".#........#.",
    "..##....##..",
    "....####....",
  ],
  save: [
    "##########.",
    "##......###",
    "##......###",
    "##......###",
    "###########",
    "###########",
    "##.......##",
    "##.......##",
    "##.......##",
    "###########",
  ],
} as const;

export type PixelIcon = keyof typeof PIXEL_ICONS;

export function pixelIcon(name: PixelIcon): SVGSVGElement {
  const rows = PIXEL_ICONS[name];
  const cells = rows.flatMap((row, y) =>
    [...row.matchAll(/#+/g)].map((run): PixelCell => [run.index, y, run[0].length, 1]),
  );
  return pixelSvg("adv-pixel-icon", rows[0].length, rows.length, cells);
}
