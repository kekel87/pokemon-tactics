// Ce que `checkCustomMap` ne dit pas (la page le lance, `window.controle`) : objets permis, herbe haute
// au flanc visible, et ce que chaque camp atteint à pied en premier. Échoue si un point ne va pas.
import { cartes } from "./cartes.mjs";
import { GARDES } from "./objets-gardes.mjs";

const COTES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
let fautes = 0;
const dire = (ligne) => process.stdout.write(`${ligne}\n`);

for (const { id, carte } of cartes) {
  const { width, height, palette, columns, decorations, spawns } = carte;
  const dedans = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const blocs = (x, y) => columns[y * width + x].map((rang) => palette[rang]);
  const sol = (x, y) => blocs(x, y).at(-1).replace("-half", "");
  const hauteur = (x, y) =>
    blocs(x, y).reduce((total, bloc) => total + (bloc.endsWith("-half") ? 0.5 : 1), 0);
  const prises = new Set(
    decorations.flatMap(({ kind, x, y }) =>
      kind === "tente"
        ? [`${x},${y}`, `${x + 1},${y}`, `${x},${y - 1}`, `${x + 1},${y - 1}`]
        : [`${x},${y}`],
    ),
  );
  const cases = columns.map((_, rang) => [rang % width, Math.floor(rang / width)]);
  const flancs = cases.filter(
    ([x, y]) =>
      sol(x, y) === "tall-grass" &&
      COTES.some(
        ([dx, dy]) =>
          !dedans(x + dx, y + dy) ||
          hauteur(x + dx, y + dy) < hauteur(x, y) ||
          sol(x + dx, y + dy).endsWith("water"),
      ),
  );
  const interdits = decorations.filter(({ kind }) => !GARDES.includes(kind));

  const pas = (departs) => {
    const distances = new Map(departs.map(([x, y]) => [`${x},${y}`, 0]));
    const file = [...departs];
    for (const [x, y] of file) {
      for (const [dx, dy] of COTES) {
        const [a, b] = [x + dx, y + dy];
        const cle = `${a},${b}`;
        if (!dedans(a, b) || distances.has(cle) || prises.has(cle) || sol(a, b) === "deep-water") {
          continue;
        }
        const marche = hauteur(a, b) - hauteur(x, y);
        if (marche <= 0.5 && marche >= -1) {
          distances.set(cle, distances.get(`${x},${y}`) + 1);
          file.push([a, b]);
        }
      }
    }
    return distances;
  };
  const [nous, eux] = spawns[2].map(pas);
  const libres = cases
    .map(String)
    .filter((cle) => !prises.has(cle) && sol(...cle.split(",").map(Number)) !== "deep-water");
  const isolees = libres.filter((cle) => !nous.has(cle) || !eux.has(cle));
  const plusPres = (a, b) => libres.filter((cle) => a.get(cle) < b.get(cle)).length;
  const ecart = Math.abs(plusPres(nous, eux) - plusPres(eux, nous));
  const enFace = Math.min(
    ...spawns[2][1].map((cle) => nous.get(String(cle)) ?? Number.POSITIVE_INFINITY),
  );
  dire(
    `${id} : ${width}×${height}, ${decorations.length} objets, ${enFace} pas entre les camps, ` +
      `terrain plus proche ${plusPres(nous, eux)} / ${plusPres(eux, nous)}`,
  );
  for (const [quoi, liste] of Object.entries({ flancs, interdits, isolees })) {
    if (liste.length > 0) {
      dire(`  ${quoi} : ${JSON.stringify(liste)}`);
      fautes += 1;
    }
  }
  if (ecart > 4) {
    dire(`  camps inégaux de ${ecart} cases`);
    fautes += 1;
  }
}
process.exitCode = fautes > 0 ? 1 : 0;
