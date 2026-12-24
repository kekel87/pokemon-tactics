// Combining diacritical marks (U+0300–U+036F) left behind by NFD decomposition.
const DIACRITICS = /[\u0300-\u036f]/g;
const SEPARATORS = /[-\s'’]+/g;
/** Linking words of a form's name (`Feunard d'Alola`, `Ninetales de Alola`), optional in a query. */
const LINKING_WORDS: ReadonlySet<string> = new Set(["d", "de"]);
const TERM_SEPARATOR = "|";

/**
 * Accent- and separator-tolerant text normalization for picker search.
 *
 * Lowercases, strips diacritics (é → e) and drops hyphens/spaces/apostrophes so a query like
 * "leviator" matches "Léviator" and "lamederoc" matches "Lame de Roc".
 */
function normalizeSearchText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(DIACRITICS, "").replace(SEPARATORS, "");
}

/**
 * Build a normalized search haystack from several terms (FR name, EN name, id).
 * Terms are joined with "|" — never produced by {@link normalizeSearchText} — so a
 * normalized query can never straddle two terms and false-match.
 */
export function buildSearchText(...terms: string[]): string {
  return terms.map(normalizeSearchText).join(TERM_SEPARATOR);
}

/**
 * Whether a {@link buildSearchText} haystack answers what the player typed: the query as a whole, or
 * each of its words within ONE term, so "feunard alola" finds "Feunard d'Alola" while words picked
 * from two languages never add up to a match.
 */
export function matchesSearch(searchText: string, query: string): boolean {
  if (searchText.includes(normalizeSearchText(query))) {
    return true;
  }
  const words = query
    .split(SEPARATORS)
    .map(normalizeSearchText)
    .filter((word) => word !== "" && !LINKING_WORDS.has(word));
  return (
    words.length > 0 &&
    searchText.split(TERM_SEPARATOR).some((term) => words.every((word) => term.includes(word)))
  );
}
