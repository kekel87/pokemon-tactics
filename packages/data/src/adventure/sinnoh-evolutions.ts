import type { LevelEvolution } from "./johto-evolutions";

// Évolutions par niveau des Pokémon de Sinnoh (PokeAPI, pokemon_evolution.csv), avec les règles de
// `kanto-evolutions.ts`.
export const SINNOH_LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "turtwig", to: "grotle", level: 18 },
  { from: "grotle", to: "torterra", level: 32 },
  { from: "chimchar", to: "monferno", level: 14 },
  { from: "monferno", to: "infernape", level: 36 },
  { from: "piplup", to: "prinplup", level: 16 },
  { from: "prinplup", to: "empoleon", level: 36 },
  { from: "starly", to: "staravia", level: 14 },
  { from: "staravia", to: "staraptor", level: 34 },
  { from: "bidoof", to: "bibarel", level: 15 },
  { from: "kricketot", to: "kricketune", level: 10 },
  { from: "shinx", to: "luxio", level: 15 },
  { from: "luxio", to: "luxray", level: 30 },
  { from: "cranidos", to: "rampardos", level: 30 },
  { from: "shieldon", to: "bastiodon", level: 30 },
  // Selon le sexe dans le jeu, que l'Aventure ne tient pas : la personnalité du Pokémon décide.
  { from: "burmy", to: "wormadam", level: 20, half: "low" },
  { from: "burmy", to: "mothim", level: 20, half: "high" },
  // Seules les femelles dans le jeu.
  { from: "combee", to: "vespiquen", level: 21 },
  { from: "buizel", to: "floatzel", level: 26 },
  { from: "cherubi", to: "cherrim", level: 25 },
  { from: "shellos", to: "gastrodon", level: 30 },
  { from: "drifloon", to: "drifblim", level: 28 },
  { from: "glameow", to: "purugly", level: 38 },
  { from: "stunky", to: "skuntank", level: 34 },
  { from: "bronzor", to: "bronzong", level: 33 },
  { from: "gible", to: "gabite", level: 24 },
  { from: "gabite", to: "garchomp", level: 48 },
  { from: "hippopotas", to: "hippowdon", level: 34 },
  { from: "skorupi", to: "drapion", level: 40 },
  { from: "croagunk", to: "toxicroak", level: 37 },
  { from: "finneon", to: "lumineon", level: 31 },
  { from: "snover", to: "abomasnow", level: 40 },
  // Bonheur ou capacité apprise dans le jeu : un niveau ici.
  { from: "budew", to: "roselia", level: 15 },
  { from: "mime-jr", to: "mr-mime", level: 18 },
  { from: "bonsly", to: "sudowoodo", level: 17 },
  { from: "chingling", to: "chimecho", level: 20 },
  { from: "mantyke", to: "mantine", level: 20 },
  { from: "happiny", to: "chansey", level: 20 },
  { from: "buneary", to: "lopunny", level: 25 },
  { from: "riolu", to: "lucario", level: 25 },
  { from: "munchlax", to: "snorlax", level: 30 },
];
