import { PokemonGender } from "@pokemon-tactic/core";
import type { LevelEvolution } from "./johto-evolutions";

// Évolutions par niveau des Pokémon de Kalos (PokeAPI, pokemon_evolution.csv), avec les règles de
// `kanto-evolutions.ts` ; les conditions en plus (pluie, heure, type Ténèbres dans l'équipe, console retournée) tombent.
// Attendent un objet du sac qui n'existe pas encore : Florges (Pierre Éclat), Exagide (Pierre Nuit), Iguolta (Pierre
// Soleil). Némélios n'est pas encore dans le jeu.
export const KALOS_LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "chespin", to: "quilladin", level: 16 },
  { from: "quilladin", to: "chesnaught", level: 36 },
  { from: "fennekin", to: "braixen", level: 16 },
  { from: "braixen", to: "delphox", level: 36 },
  { from: "froakie", to: "frogadier", level: 16 },
  { from: "frogadier", to: "greninja", level: 36 },
  { from: "bunnelby", to: "diggersby", level: 20 },
  { from: "fletchling", to: "fletchinder", level: 17 },
  { from: "fletchinder", to: "talonflame", level: 35 },
  { from: "scatterbug", to: "spewpa", level: 9 },
  { from: "spewpa", to: "vivillon", level: 12 },
  { from: "flabe-be", to: "floette", level: 19 },
  { from: "skiddo", to: "gogoat", level: 32 },
  { from: "pancham", to: "pangoro", level: 32 },
  { from: "espurr", to: "meowstic", level: 25, gender: PokemonGender.Male },
  { from: "espurr", to: "meowstic-f", level: 25, gender: PokemonGender.Female },
  { from: "honedge", to: "doublade", level: 35 },
  { from: "inkay", to: "malamar", level: 30 },
  { from: "binacle", to: "barbaracle", level: 39 },
  { from: "skrelp", to: "dragalge", level: 48 },
  { from: "clauncher", to: "clawitzer", level: 37 },
  { from: "tyrunt", to: "tyrantrum", level: 39 },
  { from: "amaura", to: "aurorus", level: 39 },
  { from: "goomy", to: "sliggoo", level: 40 },
  { from: "sliggoo", to: "goodra", level: 50 },
  { from: "bergmite", to: "avalugg", level: 37 },
  { from: "noibat", to: "noivern", level: 48 },
];
