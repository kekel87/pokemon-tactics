import type { PokemonType } from "@pokemon-tactic/core";
import { getPokemonName } from "../src/i18n/index";
import { getTypeName } from "../src/i18n/type-names";
import { getSpeciesId } from "../src/loaders/reference-index";
import { BATTLE_FORMS, getBattleFormName } from "../src/playable/battle-forms";
import { nameOfMega, readMegaStones } from "../src/playable/mega-stones";
import type { AbilityEntry, ItemEntry, PokemonEntry } from "./build-reference";
import type { DescriptionOverride } from "./description-overrides";

type Language = keyof DescriptionOverride;

const TEXTS: Readonly<
  Record<
    Language,
    { allows: (species: string, mega: string) => string; types: [string, string]; ability: string }
  >
> = {
  en: {
    allows: (species, mega) => `Allows ${species} to Mega Evolve into ${mega}.`,
    types: ["Type: ", "Types: "],
    ability: "Ability: ",
  },
  fr: {
    allows: (species, mega) => `Permet à ${species} de méga-évoluer en ${mega}.`,
    types: ["Type : ", "Types : "],
    ability: "Talent : ",
  },
  es: {
    allows: (species, mega) => `Permite a ${species} megaevolucionar en ${mega}.`,
    types: ["Tipo: ", "Tipos: "],
    ability: "Habilidad: ",
  },
};

const FORMS_TAKEN_IN_BATTLE: ReadonlySet<string> = new Set(Object.values(BATTLE_FORMS).flat());

/** The species, and the form it must take first (Zygarde). */
function nameOfHolder(holderId: string, language: Language): string {
  const species = getPokemonName(getSpeciesId(holderId), language);
  const form = FORMS_TAKEN_IN_BATTLE.has(holderId) ? getBattleFormName(holderId, language) : null;
  return form === null ? species : `${species} (${form})`;
}

/** What each Mega Stone gives, from the data: PokeAPI says the same of Dracaufite X and of Dracaufite Y. The Megas of one stone share their types and their talent. */
export function megaStoneDescriptions(
  items: readonly ItemEntry[],
  pokemon: readonly PokemonEntry[],
  abilities: readonly AbilityEntry[],
): Record<string, DescriptionOverride> {
  const forms = new Map(pokemon.flatMap((species) => species.forms.map((form) => [form.id, form])));
  const abilityNames = new Map(abilities.map(({ id, names }) => [id, names]));
  return Object.fromEntries(
    [...readMegaStones(items)].map(([itemId, [stone]]) => {
      const mega = forms.get(stone.definitionId);
      const abilityName = abilityNames.get(mega?.abilities.ability1 ?? "");
      if (mega === undefined || abilityName === undefined) {
        throw new Error(`Mega Stone "${itemId}" gives a Mega without a talent`);
      }
      const describe = (language: Language): string => {
        const { allows, types, ability } = TEXTS[language];
        const typeNames = mega.types.map((type) => getTypeName(type as PokemonType, language));
        return [
          allows(nameOfHolder(stone.holderId, language), nameOfMega(stone.definitionId, language)),
          `${types[typeNames.length > 1 ? 1 : 0]}${typeNames.join(", ")}.`,
          `${ability}${abilityName[language]}.`,
        ].join(" ");
      };
      return [itemId, { en: describe("en"), fr: describe("fr"), es: describe("es") }];
    }),
  );
}
