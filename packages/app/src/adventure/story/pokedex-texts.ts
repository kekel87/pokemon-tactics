import { getLanguage } from "../../i18n";
import { manifestUrl } from "../../utils/manifest-url";

export interface PokedexText {
  /** « Pokémon Graine ». */
  readonly genus: string;
  readonly text: string;
}

type PokedexTexts = Readonly<Record<string, PokedexText>>;

const loaded = new Map<string, PokedexTexts>();

/** Les textes de la langue en cours, chargés à l'ouverture du Pokédex ; `null` tant qu'ils n'y sont pas. */
export function pokedexText(dexNumber: number): PokedexText | null {
  return loaded.get(getLanguage())?.[dexNumber] ?? null;
}

/** Rend `true` si des textes viennent d'arriver. Un chargement raté se retente à l'ouverture suivante. */
export async function loadPokedexTexts(): Promise<boolean> {
  const language = getLanguage();
  if (loaded.has(language)) {
    return false;
  }
  const response = await fetch(manifestUrl(`assets/pokedex/${language}.json`));
  if (!response.ok) {
    throw new Error(`Pokédex texts: ${response.status}`);
  }
  loaded.set(language, (await response.json()) as PokedexTexts);
  return true;
}
