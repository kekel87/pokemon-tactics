/**
 * Écrit `reference/adventure-forms.json` : ce que l'Aventure lit d'une forme jouable (`rattata-alola`, `meowstic-f`),
 * que `level-up-moves.json` ne donne que par espèce. Même règle que `levelUpList` : un seul jeu, le plus récent qui
 * a la forme ; Légendes Arceus ne sert qu'à défaut, ses listes suivent d'autres règles.
 *
 * Source (hors git) : les CSV de PokeAPI (`data/v2/csv`) : `pokemon`, `moves`, `pokemon_moves`, `version_groups`.
 *
 * Usage : npx tsx packages/data/scripts/build-adventure-forms.ts --sources <dossier des CSV>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import levelUpReference from "../reference/level-up-moves.json" with { type: "json" };
import movesReference from "../reference/moves.json" with { type: "json" };
import pokemonReference from "../reference/pokemon.json" with { type: "json" };
import { playablePokemon } from "../src/playable/playable-pokemon";

/** Du plus récent au plus ancien, comme `levelUpList`. */
const GAMES = [
  "scarlet-violet",
  "sword-shield",
  "brilliant-diamond-shining-pearl",
  "ultra-sun-ultra-moon",
  "legends-arceus",
];
const LEVEL_UP_METHOD = "1";
/** PokeAPI nomme ainsi des formes que le jeu écrit autrement. */
const POKEAPI_NAMES: Readonly<Record<string, string>> = {
  "farfetch-d-galar": "farfetchd-galar",
  "meowstic-f": "meowstic-female",
  "indeedee-f": "indeedee-female",
  "basculegion-f": "basculegion-female",
  "tauros-paldea-combat": "tauros-paldea-combat-breed",
  "tauros-paldea-blaze": "tauros-paldea-blaze-breed",
  "tauros-paldea-aqua": "tauros-paldea-aqua-breed",
  "darmanitan-galar": "darmanitan-galar-standard",
};

const { values } = parseArgs({ options: { sources: { type: "string" } } });
if (values.sources === undefined) {
  throw new Error("Usage : --sources <dossier des CSV de PokeAPI>");
}
const sources = resolve(values.sources);

function table(name: string): Record<string, string>[] {
  const [header = "", ...lines] = readFileSync(join(sources, `${name}.csv`), "utf8")
    .trim()
    .split("\n");
  const columns = header.split(",");
  return lines.map((line) => {
    const cells = line.split(",");
    return Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ""]));
  });
}

const flat = (id: string): string => id.replace(/[^a-z0-9]/g, "");
const moveIds = new Map(movesReference.map(({ id }) => [flat(id), id]));
/** L'ancienne graphie de Force Poigne, que PokeAPI garde. */
moveIds.set("vicegrip", "vise-grip");
const moveNames = new Map(
  table("moves").map(({ id, identifier = "" }) => [
    id,
    moveIds.get(flat(identifier)) ?? identifier,
  ]),
);
const gameNames = new Map(table("version_groups").map(({ id, identifier }) => [id, identifier]));
const pokemon = new Map(table("pokemon").map((entry) => [entry.identifier, entry]));

type LearnedMove = { level: number; move: string; order: number };
const learned = new Map<string, LearnedMove[]>();
for (const entry of table("pokemon_moves")) {
  if (entry.pokemon_move_method_id !== LEVEL_UP_METHOD) {
    continue;
  }
  const key = `${entry.pokemon_id}:${gameNames.get(entry.version_group_id)}`;
  const list = learned.get(key) ?? [];
  list.push({
    level: Number(entry.level),
    move: moveNames.get(entry.move_id) ?? "",
    order: Number(entry.order),
  });
  learned.set(key, list);
}

function levelUpOf(pokemonId: string | undefined): { level: number; move: string }[] {
  const game = GAMES.find((name) => learned.has(`${pokemonId}:${name}`));
  return (learned.get(`${pokemonId}:${game}`) ?? [])
    .sort((a, b) => a.level - b.level || a.order - b.order || a.move.localeCompare(b.move))
    .map(({ level, move }) => ({ level, move }));
}

// Le contrôle : sur les espèces, cette lecture doit rendre la liste de référence.
const speciesLists = Object.entries(levelUpReference);
const signature = (list: readonly { level: number; move: string }[]): string =>
  list
    .map(({ level, move }) => `${level}:${move}`)
    .sort()
    .join();
const differing = speciesLists.filter(([id, list]) => {
  const { dexNumber } = pokemonReference.find((entry) => entry.id === id) ?? {};
  return signature(levelUpOf(String(dexNumber))) !== signature(list);
});
process.stdout.write(
  `Espèces relues à l'identique : ${speciesLists.length - differing.length} sur ${speciesLists.length}\n`,
);
process.stdout.write(`Différentes : ${differing.map(([id]) => id).join(", ")}\n`);

const species = new Set(pokemonReference.map(({ id }) => id));
const forms = playablePokemon
  .map(({ id }) => id)
  .filter((id) => !species.has(id) && id !== "dummy")
  .map((id) => {
    const entry = pokemon.get(POKEAPI_NAMES[id] ?? id);
    const levelUp = levelUpOf(entry?.id);
    if (levelUp.length === 0) {
      process.stdout.write(`Sans liste propre, celle de l'espèce sert : ${id}\n`);
    }
    const baseExperience = Number(entry?.base_experience || 0);
    return [id, { ...(baseExperience > 0 && { baseExperience }), levelUp }] as const;
  });

writeFileSync(
  resolve(import.meta.dirname, "../reference/adventure-forms.json"),
  `{\n${forms.map(([id, form]) => `"${id}":${JSON.stringify(form)}`).join(",\n")}\n}\n`,
);
process.stdout.write(`${forms.length} formes écrites\n`);
