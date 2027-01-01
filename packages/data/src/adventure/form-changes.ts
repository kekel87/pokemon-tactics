/**
 * Les Pokémon qui changent de forme à volonté (jeux : Catalogue Motisma, Météorite, Gracidée, Miroir Sacré, Pointeau
 * ADN, Vase Scellé, Cube de Zygarde). L'Aventure se passe de l'objet : la fiche de l'Équipe suffit.
 */
const FORM_GROUPS: readonly (readonly string[])[] = [
  ["rotom", "rotom-heat", "rotom-wash", "rotom-frost", "rotom-fan", "rotom-mow"],
  ["deoxys", "deoxys-attack", "deoxys-defense", "deoxys-speed"],
  ["shaymin", "shaymin-sky"],
  ["landorus", "landorus-therian"],
  ["enamorus", "enamorus-therian"],
  ["kyurem", "kyurem-white", "kyurem-black"],
  ["hoopa", "hoopa-unbound"],
  ["zygarde", "zygarde-10"],
  // La cape suit le lieu du dernier combat de Cheniti dans le jeu : elle se choisit ici une fois Cheniselle.
  ["wormadam", "wormadam-sandy", "wormadam-trash"],
];

/** L'attaque qui vient avec la forme. */
const FORM_MOVES: Readonly<Record<string, string>> = {
  "rotom-heat": "overheat",
  "rotom-wash": "hydro-pump",
  "rotom-frost": "blizzard",
  "rotom-fan": "air-slash",
  "rotom-mow": "leaf-storm",
  "kyurem-white": "ice-burn",
  "kyurem-black": "freeze-shock",
  "hoopa-unbound": "hyperspace-fury",
};

/** Qui doit être avec lui pour prendre cette forme. */
const FORM_PARTNERS: Readonly<Record<string, string>> = {
  "kyurem-white": "reshiram",
  "kyurem-black": "zekrom",
};

/** Toutes les formes que prend ce Pokémon, la sienne comprise ; aucune s'il n'en change pas. */
export function formsOf(species: string): readonly string[] {
  return FORM_GROUPS.find((group) => group.includes(species)) ?? [];
}

export const formMoveOf = (species: string): string | undefined => FORM_MOVES[species];
export const formPartnerOf = (species: string): string | undefined => FORM_PARTNERS[species];
