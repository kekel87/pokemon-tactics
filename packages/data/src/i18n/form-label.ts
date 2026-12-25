import { POKEMON_INDEX } from "../loaders/reference-index";
import { getLegalMoves } from "../team/learnset-resolver";

/**
 * How the games end a form's name once it stands alone, where English keeps it before the species
 * (`Midnight Lycanroc`) and drops the end. Source: PokeAPI `pokemon_form_names`.
 */
const ENGLISH_ENDINGS: Readonly<Record<string, string>> = {
  "basculin-white-striped": "Form",
  "floette-eternal": "Flower",
  "lycanroc-dusk": "Form",
  "lycanroc-midnight": "Form",
  "oricorio-pau": "Style",
  "oricorio-pom-pom": "Style",
  "oricorio-sensu": "Style",
  "shaymin-sky": "Forme",
  "toxtricity-low-key": "Form",
  "urshifu-rapid-strike": "Style",
  "wormadam-sandy": "Cloak",
  "wormadam-trash": "Cloak",
};

/** `d'Alola` → `Forme d'Alola`, `Alolan` → `Alolan Form`: what the full name adds, standing alone. */
export function formLabel(formId: string, addedName: string, language: string): string {
  switch (language) {
    case "fr":
      return addedName.replace(/^(?=d'|de )/, "Forme ");
    case "es":
      return addedName.replace(/^(?=de )/, "Forma ");
    default: {
      const ending = ENGLISH_ENDINGS[formId];
      return ending === undefined
        ? addedName.replace(/^(?:Alolan|Galarian|Hisuian|Paldean)\b/, "$& Form")
        : `${addedName} ${ending}`;
    }
  }
}

/** Its types or its moves aren't those of the species: the player has to know which one it faces. */
export function playsUnlikeItsSpecies(formId: string): boolean {
  const form = POKEMON_INDEX.get(formId);
  const species = form && POKEMON_INDEX.get(form.speciesId);
  if (!form || !species) {
    return false;
  }
  const isSame = (ours: ReadonlySet<string>, theirs: ReadonlySet<string>): boolean =>
    ours.size === theirs.size && [...ours].every((value) => theirs.has(value));
  return (
    !isSame(new Set(form.types), new Set(species.types)) ||
    !isSame(getLegalMoves(formId), getLegalMoves(species.id))
  );
}
