/**
 * Les cartes à juger, écrites case par case. Trois dessins de même taille par carte :
 * `hauteurs` en demi-blocs, `sols`, `objets`. La case (0, 0) est au fond de la vue de départ.
 */
const SOLS = {
  g: "grass",
  h: "tall-grass",
  p: "path",
  r: "rock",
  s: "snow",
  i: "ice",
  a: "sand",
  b: "wood",
  w: "water",
  W: "deep-water",
};
const OBJETS = {
  C: "arbre-large",
  R: "arbre-rond",
  P: "arbre-petit",
  F: "faux-arbre",
  D: "arbre-mort",
  U: "saule",
  V: "sapin",
  N: "sapin-neige",
  K: "palmier",
  Y: "arbre-baies",
  b: "buisson",
  B: "buisson-baies",
  M: "rocher-mousse",
  T: "rochers-tas",
  O: "orgues",
  S: "stalagmites",
  X: "cristaux",
  G: "glace",
  E: "tente",
  H: "lampadaire",
  J: "banc",
};

/** La moitié du fond, puis la même retournée d'un demi-tour : les deux équipes ont le même terrain. */
const demiTour = (moitie) => [
  ...moitie,
  ...moitie.toReversed().map((ligne) => [...ligne].reverse().join("")),
];
/** La moitié gauche de chaque ligne, puis son reflet. */
const reflet = (moities) => moities.map((ligne) => ligne + [...ligne].reverse().join(""));

const rectangle = (x, y, largeur, hauteur) =>
  Array.from({ length: largeur * hauteur }, (_, i) => [
    x + (i % largeur),
    y + Math.floor(i / largeur),
  ]);

function pile(sol, demiBlocs) {
  const bloc = SOLS[sol];
  const pleins = Array.from({ length: Math.floor(demiBlocs / 2) }, () => bloc);
  return demiBlocs % 2 === 0 ? pleins : [...pleins, `${bloc}-half`];
}

/** Le fichier de carte du jeu (`custom-map-file.ts`). */
function fichier({ id, nom, hauteurs, sols, objets, departs }) {
  const height = hauteurs.length;
  const width = hauteurs[0].length;
  for (const [quoi, dessin] of Object.entries({ hauteurs, sols, objets })) {
    if (dessin.length !== height || dessin.some((ligne) => ligne.length !== width)) {
      throw new Error(`${id} : ${quoi} n'a pas ${width} × ${height} cases`);
    }
  }
  const piles = sols.flatMap((ligne, y) =>
    [...ligne].map((sol, x) => pile(sol, Number(hauteurs[y][x]))),
  );
  const palette = [...new Set(piles.flat())];
  return {
    format: "pokemon-tactics-map",
    schemaVersion: 1,
    id,
    name: nom,
    width,
    height,
    palette,
    columns: piles.map((blocs) => blocs.map((bloc) => palette.indexOf(bloc))),
    decorations: objets.flatMap((ligne, y) =>
      [...ligne].flatMap((lettre, x) => (lettre === "." ? [] : [{ kind: OBJETS[lettre], x, y }])),
    ),
    spawns: { 2: departs },
  };
}

const CARTES = [
  {
    id: "bois-aux-chenes",
    nom: "Bois aux Chênes",
    region: "Johto",
    lieu: "La forêt sombre entre Écorcia et Doublonville.",
    intention:
      "Un sentier qui serpente entre de vieux chênes, deux mares et deux buttes moussues. On se cache, on contourne, on ne voit jamais toute la forêt. Un des arbres ment.",
    hauteurs: demiTour([
      "22222222223344",
      "22222222223344",
      "22233222222344",
      "22344322222233",
      "22344322222222",
      "22233222222222",
      "22222222222222",
    ]),
    sols: demiTour([
      "ggggppgggggggg",
      "gggggppggggggg",
      "ghhgggppghhggg",
      "ghggggpppggggg",
      "ghgggggppwwwgg",
      "ghhggggppwwwwg",
      "ghgggppppgwwgg",
    ]),
    objets: [
      "CR..........RC",
      "R.b..........R",
      "C.........b...",
      "......P.......",
      "..M..........C",
      ".....b.......P",
      "P....C........",
      "........R....C",
      "C.......b.....",
      "...........M..",
      "R......F......",
      "...b.........R",
      "R..........b.C",
      "CR..........RC",
    ],
    departs: [rectangle(4, 12, 6, 2), rectangle(4, 0, 6, 2)],
    pokemon: [
      ["noctowl", 3, 3, 1, 0],
      ["oddish", 2, 5, 1, 0],
      ["sudowoodo", 8, 10, 0, 2],
      ["pikachu", 7, 8, 0, 2],
      ["ledyba", 6, 5, 1, 0],
      ["quagsire", 3, 9, 0, 2],
    ],
  },
  {
    id: "grotte-miroitante",
    nom: "Grotte Miroitante",
    region: "Kalos",
    lieu: "La grotte de cristal entre Yantreizh et la Route 11.",
    intention:
      "Une caverne en gradins où les cristaux poussent par grappes. Celui qui tient le plateau du milieu voit tout, mais on y monte de deux côtés.",
    hauteurs: demiTour([
      "66544322222222",
      "55443322222222",
      "44333222222222",
      "33322222222233",
      "22222223322334",
      "22222233332344",
      "22222344443233",
    ]),
    sols: demiTour([
      "rrrrrrrrrrrrrr",
      "rrrrrrrrrrrrrr",
      "rrrrrrrrrwwrrr",
      "rrrrrrrrrwwwrr",
      "rrwwwwrrrrrrrr",
      "rrrwwwrrrrrrrr",
      "rrrrrrrrrrrrrr",
    ]),
    objets: [
      "OX...........O",
      "O............S",
      "..T..........X",
      "X.......S.....",
      "...........X.O",
      "S.X.......X..O",
      ".......X......",
      "......S.......",
      "O..X.......X.S",
      "O.X...........",
      ".....S.......X",
      "X..........T..",
      "S............O",
      "O...........XO",
    ],
    departs: [rectangle(2, 12, 6, 2), rectangle(6, 0, 6, 2)],
    pokemon: [
      ["carbink", 7, 5, 1, 0],
      ["sableye", 3, 2, 1, 0],
      ["mawile", 5, 8, 0, 2],
      ["solrock", 8, 7, 0, 2],
      ["wobbuffet", 7, 10, 0, 2],
      ["roggenrola", 9, 2, 1, 0],
    ],
  },
  {
    id: "lac-savoir",
    nom: "Lac Savoir",
    region: "Sinnoh",
    lieu: "Le lac gelé au nord de Frimapic, là où dort Créhelf.",
    intention:
      "Une cuvette de neige autour d'un lac pris par la glace, crevé au milieu. Les berges sont hautes et lentes, la glace est courte et à découvert. Quelqu'un a planté sa tente.",
    hauteurs: demiTour([
      "55443333334455",
      "54433222223345",
      "44322222222334",
      "43222222222233",
      "33222222222222",
      "32222222222222",
      "32222222222223",
    ]),
    sols: demiTour([
      "ssssssssssssss",
      "ssssssssssssss",
      "ssssssssssssss",
      "sssssiiiisssss",
      "ssssiiiiiissss",
      "sssiiiwwiiisss",
      "sssiiwwwiiisss",
    ]),
    objets: [
      "NN........N.NN",
      "N...........VN",
      "N.............",
      ".............N",
      "...G..........",
      "N.........G..D",
      "........G.....",
      ".....G........",
      "D..G.......E..",
      "..........G...",
      "N.............",
      ".............N",
      "NV...........N",
      "NN.N........NN",
    ],
    departs: [rectangle(3, 11, 6, 2), rectangle(5, 1, 6, 2)],
    pokemon: [
      ["uxie", 6, 4, 1, 0],
      ["snover", 2, 2, 1, 0],
      ["glaceon", 9, 5, 1, 0],
      ["mamoswine", 5, 10, 0, 2],
      ["piplup", 8, 8, 0, 2],
      ["sneasel", 8, 11, 0, 2],
    ],
  },
  {
    id: "plage-hano-hano",
    nom: "Plage Hano-Hano",
    region: "Alola",
    lieu: "La plage du grand hôtel, au sud d'Akala.",
    intention:
      "Une dune à palmiers qui descend vers la mer, et un ponton qui coupe la plage en deux. Le sable au milieu, l'eau devant, la hauteur derrière : trois façons de passer.",
    hauteurs: reflet([
      "5554444",
      "5544443",
      "4443333",
      "4333222",
      "3332222",
      "3322222",
      "2222222",
      "2222222",
      "2222223",
      "2222223",
      "2222223",
      "2222223",
      "2222223",
      "2222233",
    ]),
    sols: reflet([
      "ggggggg",
      "gghgggg",
      "ggaaaaa",
      "aaaaaaa",
      "aaaaaaa",
      "aaaaaaa",
      "aaaaaaa",
      "aaaaaaa",
      "aaaaaab",
      "waaaaab",
      "wwaaaab",
      "wwwwwwb",
      "Wwwwwwb",
      "WWWWWbb",
    ]),
    objets: [
      "KB..K....K..BK",
      "K...........bK",
      ".....B......K.",
      "K........J....",
      "......T......K",
      ".....K........",
      "........T.....",
      ".........K....",
      "K....H.......K",
      ".T..........T.",
      "....K.........",
      "..T........T..",
      "..............",
      "..............",
    ],
    departs: [rectangle(1, 3, 2, 6), rectangle(11, 3, 2, 6)],
    pokemon: [
      ["sandygast", 3, 7, 0, 3],
      ["wingull", 6, 12, 0, 0],
      ["crabrawler", 2, 4, 0, 3],
      ["pyukumuku", 9, 8, 1, 1],
      ["vaporeon", 10, 11, 1, 1],
      ["exeggutor-alola", 8, 1, 1, 0],
    ],
  },
];

export const cartes = CARTES.map(({ hauteurs, sols, objets, departs, ...fiche }) => ({
  ...fiche,
  carte: fichier({ id: fiche.id, nom: fiche.nom, hauteurs, sols, objets, departs }),
}));
