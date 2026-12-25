/**
 * Relève les sources des données de Paldea (plan 333) dans un dossier hors git, lu par `build-paldea-data`.
 *
 * Usage : pnpm fetch-paldea-sources --out <dossier>
 */
import { fetchWikiSources } from "./wiki-sources.js";

const areas = (province: string, count: number): string[] =>
  ["One", "Two", "Three", "Four", "Five", "Six"]
    .slice(0, count)
    .map((number) => `${province} Province (Area ${number})`);
const PLACES = [
  ...areas("South", 6),
  ...areas("East", 3),
  ...areas("West", 3),
  ...areas("North", 3),
  "Cabo Poco",
  "Poco Path",
  "Inlet Grotto",
  "Los Platos",
  "Mesagoza",
  "Naranja Academy",
  "Cortondo",
  "Artazon",
  "Levincia",
  "Cascarrafa",
  "Medali",
  "Montenevera",
  "Alfornada",
  "Alfornada Cavern",
  "Porto Marinada",
  "Zapapico",
  "Tagtree Thicket",
  "Asado Desert",
  "Casseroya Lake",
  "Glaseado Mountain",
  "Dalizapa Passage",
  "Socarrat Trail",
  "Area Zero",
  "Zero Gate",
  ...[
    "Cortondo",
    "Artazon",
    "Levincia",
    "Cascarrafa",
    "Medali",
    "Montenevera",
    "Alfornada",
    "Glaseado",
  ].map((town) => `${town} Gym`),
  "Pokémon League (Paldea)",
];
const PEOPLE = [
  "Nemona",
  "Arven",
  "Penny",
  "Clavell",
  "Jacq",
  "Professor Sada",
  "Geeta",
  "Rika",
  "Poppy",
  "Larry",
  "Hassel",
  "Katy",
  "Brassius",
  "Iono",
  "Kofu",
  "Ryme",
  "Tulip",
  "Grusha",
  "Team Star",
  "Team Star Grunt",
  "Giacomo",
  "Mela",
  "Atticus",
  "Ortega",
  "Eri",
  "Titan Pokémon",
  "Badge",
  "Obedience",
  "Academy Ace Tournament",
  "Paradox Pokémon",
  "Treasures of Ruin",
  "Koraidon (Pokémon)",
  "Walkthrough:Pokémon Scarlet and Violet",
];
const FRENCH = [
  "Menzi",
  "Pepper",
  "Pania",
  "Clavel",
  "Professeure Olim",
  "Alisma",
  "Team Star",
  "Pokémon Dominant",
  "Paldea",
  "Badge",
  "Ligue Pokémon (Paldea)",
  "Zone Zéro",
  "Mesaledo",
  "Trésors du Fléau",
];

await fetchWikiSources({
  region: "paldea",
  bulbapedia: [...PLACES, ...PEOPLE],
  pokepedia: FRENCH,
});
