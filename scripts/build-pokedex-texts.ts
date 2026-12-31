/**
 * Les textes du Pokédex, en trois langues : la description et la catégorie de chaque Pokémon.
 *
 *   node_modules/.bin/tsx scripts/build-pokedex-texts.ts --from <dossier des CSV de PokeAPI>
 *
 * Tables à y mettre (`data/v2/csv` du dépôt PokeAPI) : `pokemon_species_flavor_text`, `pokemon_species_names`,
 * `languages`, `versions`. Elles pèsent 19 Mo et ne sont pas gardées dans le dépôt.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const OUT = resolve(import.meta.dirname, "../packages/app/public/assets/pokedex");
const LANGUAGES = ["fr", "en", "es"] as const;
/** Du préféré au dernier recours. Les textes d'avant la 6G ont des mots coupés et des noms en capitales. */
const VERSIONS = [
  "shield",
  "sword",
  "scarlet",
  "violet",
  "ultra-moon",
  "ultra-sun",
  "moon",
  "sun",
  "y",
  "x",
  "alpha-sapphire",
  "omega-ruby",
  "legends-arceus",
];
/** Des mécaniques que le jeu n'a pas. */
const FOREIGN = /g[iy]gamax|d[iy]namax|t[eé]rac?ristal|terastal|tera /i;

type Row = Readonly<Record<string, string>>;

/** Les champs entre guillemets contiennent des virgules, des guillemets doublés et des retours à la ligne. */
function readTable(text: string): Row[] {
  const lines: string[][] = [[]];
  for (const [, quoted, plain, end] of text.matchAll(
    /(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|$)/g,
  )) {
    lines.at(-1)?.push(quoted?.replaceAll('""', '"') ?? plain ?? "");
    if (end === "") {
      break;
    }
    if (end !== ",") {
      lines.push([]);
    }
  }
  const [header = [], ...rows] = lines;
  return rows
    .filter((row) => row.length === header.length)
    .map((row) => Object.fromEntries(header.map((name, index) => [name, row[index] ?? ""])));
}

const { from } = parseArgs({ options: { from: { type: "string" } } }).values;
if (from === undefined) {
  throw new Error("Usage : tsx scripts/build-pokedex-texts.ts --from <dossier>");
}
const table = (name: string): Row[] =>
  readTable(readFileSync(resolve(from, `${name}.csv`), "utf8"));
const identifiers = (name: string): Map<string, string> =>
  new Map(table(name).map(({ id = "", identifier = "" }) => [id, identifier]));

const languages = identifiers("languages");
const versions = identifiers("versions");
const texts = new Map<string, string>();
for (const row of table("pokemon_species_flavor_text")) {
  const text = (row.flavor_text ?? "")
    .replaceAll("\u00ad", "")
    .replace(/[ \n\f\r]+/g, " ")
    .trim();
  const language = languages.get(row.language_id ?? "");
  texts.set(`${row.species_id} ${versions.get(row.version_id ?? "")} ${language}`, text);
}
const genera = new Map(
  table("pokemon_species_names").map((row) => [
    `${row.pokemon_species_id} ${languages.get(row.local_language_id ?? "")}`,
    // Le français des plus récents dit « Chat Plante » là où les autres disent « Pokémon Souris ».
    languages.get(row.local_language_id ?? "") === "fr" && !row.genus?.startsWith("Pokémon")
      ? `Pokémon ${row.genus}`
      : (row.genus ?? ""),
  ]),
);
const numbers = [...new Set([...texts.keys()].map((key) => Number(key.split(" ")[0])))].sort(
  (a, b) => a - b,
);

const chosen = new Map(
  numbers.map((number) => {
    const version = VERSIONS.find((name) =>
      LANGUAGES.every((language) => {
        const text = texts.get(`${number} ${name} ${language}`);
        return text !== undefined && text !== "" && !FOREIGN.test(text);
      }),
    );
    if (version === undefined) {
      throw new Error(`Aucun texte dans les trois langues pour le n° ${number}`);
    }
    return [number, version];
  }),
);

mkdirSync(OUT, { recursive: true });
for (const language of LANGUAGES) {
  const entries = numbers.map((number) => [
    number,
    {
      genus: genera.get(`${number} ${language}`) ?? "",
      text: texts.get(`${number} ${chosen.get(number)} ${language}`) ?? "",
    },
  ]);
  writeFileSync(
    resolve(OUT, `${language}.json`),
    `${JSON.stringify(Object.fromEntries(entries), null, 1)}\n`,
  );
}
process.stdout.write(`${numbers.length} Pokémon, ${LANGUAGES.length} langues\n`);
