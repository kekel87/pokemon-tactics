/**
 * Relève les sources des données d'Unys (plan 329) dans un dossier hors git, lu par `build-unova-data` : aucune
 * décompilation de Noir et Blanc ne donne ces données en clair.
 *
 *   - Bulbapedia, texte des pages de lieux et de personnages : dresseurs, équipes, primes ;
 *   - Poképédia, texte des pages de personnages : noms français, et liens vers les autres langues ;
 *   - PokeAPI (CSV) : rencontres sauvages.
 *
 * L'interface MediaWiki des deux wikis rend vingt pages par appel ; un appel toutes les cinq secondes, et l'arrêt
 * au premier refus.
 *
 * Usage : pnpm fetch-unova-sources --out <dossier>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { parseArgs } from "node:util";

const { out } = parseArgs({ options: { out: { type: "string" } } }).values;
if (out === undefined) {
  throw new Error("Usage : pnpm fetch-unova-sources --out <dossier>");
}
mkdirSync(out, { recursive: true });

const ROUTES = Array.from({ length: 18 }, (_, index) => `Unova Route ${index + 1}`);
const PLACES = [
  "Nuvema Town",
  "Accumula Town",
  "Striaton City",
  "Striaton Gym",
  "Dreamyard",
  "Wellspring Cave",
  "Nacrene City",
  "Nacrene Gym",
  "Pinwheel Forest",
  "Castelia City",
  "Castelia Gym",
  "Liberty Garden",
  "Desert Resort",
  "Relic Castle",
  "Nimbasa City",
  "Nimbasa Gym",
  "Lostlorn Forest",
  "Driftveil Drawbridge",
  "Driftveil City",
  "Driftveil Gym",
  "Cold Storage",
  "Chargestone Cave",
  "Mistralton City",
  "Mistralton Gym",
  "Mistralton Cave",
  "Celestial Tower",
  "Twist Mountain",
  "Icirrus City",
  "Icirrus Gym",
  "Dragonspiral Tower",
  "Moor of Icirrus",
  "Tubeline Bridge",
  "Challenger's Cave",
  "Opelucid City",
  "Opelucid Gym",
  "Victory Road (Unova)",
  "Pokémon League (Unova)",
  "N's Castle",
  "Village Bridge",
  "Lacunosa Town",
  "Giant Chasm",
  "Undella Town",
  "Undella Bay",
  "Abundant Shrine",
  "Black City",
  "Marvelous Bridge",
  "P2 Laboratory",
];
const PEOPLE = [
  "Bianca",
  "Cheren",
  "Professor Juniper",
  "Fennel",
  "Team Plasma",
  "N",
  "Ghetsis",
  "Cilan",
  "Chili",
  "Cress",
  "Lenora",
  "Hawes",
  "Burgh",
  "Elesa",
  "Clay",
  "Skyla",
  "Brycen",
  "Drayden",
  "Iris",
  "Alder",
  "Shauntal",
  "Grimsley",
  "Caitlin",
  "Marshal",
  "Badge",
  "Trainer class",
];
const FRENCH = [
  "Bianca (Unys)",
  "Tcheren",
  "Professeur Keteleeria",
  "Oryse",
  "Team Plasma",
  "N",
  "Ghetis",
  "Rachid",
  "Noa",
  "Armando",
  "Aloé",
  "Artie",
  "Inezia",
  "Bardane",
  "Carolina",
  "Zhu",
  "Watson",
  "Iris",
  "Goyah",
  "Anis",
  "Pieris",
  "Percila",
  "Kunz",
  "Badge",
  "Classe de Dresseurs",
  "Renouet",
  "Arabelle",
  "Ogoesse",
  "Maillard",
  "Vestiges du Rêve",
];
const TABLES = [
  "encounters",
  "encounter_slots",
  "location_areas",
  "locations",
  "location_names",
  "pokemon_species",
  "pokemon_evolution",
];

const DELAY = 5000;
const PAGES_PER_CALL = 20;

async function get(url: string): Promise<Response> {
  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; wiki-reader/1.0)" },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${url} : arrêt`);
  }
  await setTimeout(DELAY);
  return response;
}

interface PageQuery {
  readonly query: {
    readonly pages: readonly {
      readonly title: string;
      readonly revisions?: readonly {
        readonly slots: { readonly main: { readonly content: string } };
      }[];
    }[];
  };
}

/** Écrit chaque page en texte wiki sous son titre ; une redirection donne la page où elle mène. */
async function savePages(api: string, prefix: string, titles: readonly string[]): Promise<void> {
  for (let start = 0; start < titles.length; start += PAGES_PER_CALL) {
    const query = new URLSearchParams({
      action: "query",
      prop: "revisions",
      rvprop: "content",
      rvslots: "main",
      redirects: "1",
      format: "json",
      formatversion: "2",
      titles: titles.slice(start, start + PAGES_PER_CALL).join("|"),
    });
    const { pages } = ((await (await get(`${api}?${query}`)).json()) as PageQuery).query;
    for (const { title, revisions } of pages) {
      const content = revisions?.[0]?.slots.main.content;
      if (content === undefined) {
        process.stdout.write(`page absente : ${prefix}${title}\n`);
        continue;
      }
      writeFileSync(resolve(out ?? "", `${prefix}${title.replaceAll(" ", "_")}.txt`), content);
    }
  }
}

await savePages("https://bulbapedia.bulbagarden.net/w/api.php", "", [
  ...ROUTES,
  ...PLACES,
  ...PEOPLE,
]);
await savePages("https://www.pokepedia.fr/api.php", "fr-", FRENCH);
for (const table of TABLES) {
  const url = `https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${table}.csv`;
  writeFileSync(resolve(out, `${table}.csv`), await (await get(url)).text());
}
