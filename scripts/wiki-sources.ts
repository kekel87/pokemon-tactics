/**
 * Le relevé des sources d'une région dont aucune décompilation ne donne les données en clair (plans 329 et 330) :
 *
 *   - Bulbapedia, texte des pages de lieux et de personnages : dresseurs, équipes, primes ;
 *   - Poképédia, texte des pages de personnages : noms français, et liens vers les autres langues ;
 *   - PokeAPI (CSV) : rencontres sauvages.
 *
 * L'interface MediaWiki des deux wikis rend vingt pages par appel ; un appel toutes les cinq secondes, et l'arrêt
 * au premier refus.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { parseArgs } from "node:util";

const TABLES = [
  "encounters",
  "encounter_slots",
  "location_areas",
  "locations",
  "location_names",
  "pokemon",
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
async function savePages(
  out: string,
  api: string,
  prefix: string,
  titles: readonly string[],
): Promise<void> {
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
      writeFileSync(resolve(out, `${prefix}${title.replaceAll(" ", "_")}.txt`), content);
    }
  }
}

/** Écrit dans le dossier `--out` les pages d'une région et les tableaux de PokeAPI. */
export async function fetchWikiSources({
  region,
  bulbapedia,
  pokepedia,
}: {
  readonly region: string;
  readonly bulbapedia: readonly string[];
  readonly pokepedia: readonly string[];
}): Promise<void> {
  const { out } = parseArgs({ options: { out: { type: "string" } } }).values;
  if (out === undefined) {
    throw new Error(`Usage : pnpm fetch-${region}-sources --out <dossier>`);
  }
  mkdirSync(out, { recursive: true });
  await savePages(out, "https://bulbapedia.bulbagarden.net/w/api.php", "", bulbapedia);
  await savePages(out, "https://www.pokepedia.fr/api.php", "fr-", pokepedia);
  for (const table of TABLES) {
    const url = `https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${table}.csv`;
    writeFileSync(resolve(out, `${table}.csv`), await (await get(url)).text());
  }
}
