const SKULL_BASH_LEARNERS: readonly string[] = [
  "charizard",
  "blastoise",
  "beedrill",
  "raticate",
  "fearow",
  "arbok",
  "raichu",
  "sandslash",
  "nidoqueen",
  "nidoking",
  "clefable",
  "ninetales",
  "wigglytuff",
  "parasect",
  "persian",
  "golduck",
  "primeape",
  "arcanine",
  "poliwrath",
  "alakazam",
  "machamp",
  "tentacruel",
  "rapidash",
  "slowbro",
  "farfetch-d",
  "dodrio",
  "dewgong",
  "gengar",
  "onix",
  "hypno",
  "electrode",
  "marowak",
  "hitmonlee",
  "hitmonchan",
  "lickitung",
  "rhydon",
  "chansey",
  "tangela",
  "kangaskhan",
  "seadra",
  "seaking",
  "starmie",
  "mr-mime",
  "scyther",
  "jynx",
  "electabuzz",
  "magmar",
  "tauros",
  "gyarados",
  "lapras",
  "vaporeon",
  "jolteon",
  "flareon",
  "porygon",
  "omastar",
  "kabutops",
  "snorlax",
  "dragonite",
  "mewtwo",
  "mew",
];

const RAZOR_WIND_LEARNERS: readonly string[] = [
  "butterfree",
  "beedrill",
  "pidgeot",
  "fearow",
  "golbat",
  "venomoth",
  "farfetch-d",
  "scyther",
  "articuno",
  "zapdos",
  "moltres",
  "dragonite",
  "mew",
];

/** Moves of a past generation that a build of ours uses, gone from the learnsets we read (the latest). */
const PAST_GENERATION_MOVES: Readonly<Record<string, readonly string[]>> = {
  beedrill: ["twineedle"],
  fearow: ["quick-attack"],
  vaporeon: ["toxic"],
};

/** Moves never learnt in any game, once offered by our builds: a saved team that has one stays legal. */
export const ONCE_OFFERED_MOVES: Readonly<Record<string, readonly string[]>> = {
  beedrill: ["leech-life", "quiver-dance"],
  parasect: ["razor-leaf"],
  starmie: ["taunt"],
};

/** Those of `getExtraLearnsetMoves` that some game did teach. */
export function getPastGameMoves(pokemonId: string): readonly string[] {
  return [...getExtraLearnsetMoves(pokemonId)].filter(
    (moveId) => ONCE_OFFERED_MOVES[pokemonId]?.includes(moveId) !== true,
  );
}

const EXTRA_MOVES_BY_POKEMON: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>();
  const add = (pokemonId: string, moveId: string): void => {
    let set = map.get(pokemonId);
    if (set === undefined) {
      set = new Set<string>();
      map.set(pokemonId, set);
    }
    set.add(moveId);
  };
  for (const id of SKULL_BASH_LEARNERS) {
    add(id, "skull-bash");
  }
  for (const id of RAZOR_WIND_LEARNERS) {
    add(id, "razor-wind");
  }
  for (const movesByPokemon of [PAST_GENERATION_MOVES, ONCE_OFFERED_MOVES]) {
    for (const [id, moveIds] of Object.entries(movesByPokemon)) {
      for (const moveId of moveIds) {
        add(id, moveId);
      }
    }
  }
  return map;
})();

export function getExtraLearnsetMoves(pokemonId: string): ReadonlySet<string> {
  return EXTRA_MOVES_BY_POKEMON.get(pokemonId) ?? new Set<string>();
}
