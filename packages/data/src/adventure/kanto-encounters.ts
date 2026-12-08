// Rencontres sauvages de Kanto (herbe et grottes), version Rouge Feu.
// Source : pret/pokefirered, src/data/wild_encounters.json. Le poids est la part des 12 créneaux (en %).

export interface WildEncounterSlot {
  readonly species: string;
  readonly minLevel: number;
  readonly maxLevel: number;
  readonly weight: number;
}

export const KANTO_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
  "route-1-1": [
    { species: "pidgey", minLevel: 2, maxLevel: 5, weight: 50 },
    { species: "rattata", minLevel: 2, maxLevel: 4, weight: 50 },
  ],
  "route-1-2": [
    { species: "pidgey", minLevel: 2, maxLevel: 5, weight: 50 },
    { species: "rattata", minLevel: 2, maxLevel: 4, weight: 50 },
  ],
  "route-2-1": [
    { species: "rattata", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "pidgey", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "caterpie", minLevel: 4, maxLevel: 5, weight: 5 },
    { species: "weedle", minLevel: 4, maxLevel: 5, weight: 5 },
  ],
  "route-2-2": [
    { species: "rattata", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "pidgey", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "caterpie", minLevel: 4, maxLevel: 5, weight: 5 },
    { species: "weedle", minLevel: 4, maxLevel: 5, weight: 5 },
  ],
  "route-22-1": [
    { species: "rattata", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "mankey", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "spearow", minLevel: 3, maxLevel: 5, weight: 10 },
  ],
  "route-22-2": [
    { species: "rattata", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "mankey", minLevel: 2, maxLevel: 5, weight: 45 },
    { species: "spearow", minLevel: 3, maxLevel: 5, weight: 10 },
  ],
  "route-3-1": [
    { species: "spearow", minLevel: 6, maxLevel: 8, weight: 35 },
    { species: "pidgey", minLevel: 6, maxLevel: 7, weight: 30 },
    { species: "mankey", minLevel: 7, maxLevel: 7, weight: 10 },
    { species: "nidoran-m", minLevel: 6, maxLevel: 7, weight: 14 },
    { species: "jigglypuff", minLevel: 3, maxLevel: 7, weight: 10 },
    { species: "nidoran-f", minLevel: 6, maxLevel: 6, weight: 1 },
  ],
  "route-3-2": [
    { species: "spearow", minLevel: 6, maxLevel: 8, weight: 35 },
    { species: "pidgey", minLevel: 6, maxLevel: 7, weight: 30 },
    { species: "mankey", minLevel: 7, maxLevel: 7, weight: 10 },
    { species: "nidoran-m", minLevel: 6, maxLevel: 7, weight: 14 },
    { species: "jigglypuff", minLevel: 3, maxLevel: 7, weight: 10 },
    { species: "nidoran-f", minLevel: 6, maxLevel: 6, weight: 1 },
  ],
  "route-3-3": [
    { species: "spearow", minLevel: 6, maxLevel: 8, weight: 35 },
    { species: "pidgey", minLevel: 6, maxLevel: 7, weight: 30 },
    { species: "mankey", minLevel: 7, maxLevel: 7, weight: 10 },
    { species: "nidoran-m", minLevel: 6, maxLevel: 7, weight: 14 },
    { species: "jigglypuff", minLevel: 3, maxLevel: 7, weight: 10 },
    { species: "nidoran-f", minLevel: 6, maxLevel: 6, weight: 1 },
  ],
  "route-3-4": [
    { species: "spearow", minLevel: 6, maxLevel: 8, weight: 35 },
    { species: "pidgey", minLevel: 6, maxLevel: 7, weight: 30 },
    { species: "mankey", minLevel: 7, maxLevel: 7, weight: 10 },
    { species: "nidoran-m", minLevel: 6, maxLevel: 7, weight: 14 },
    { species: "jigglypuff", minLevel: 3, maxLevel: 7, weight: 10 },
    { species: "nidoran-f", minLevel: 6, maxLevel: 6, weight: 1 },
  ],
  "route-4-1": [
    { species: "spearow", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "rattata", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "ekans", minLevel: 6, maxLevel: 12, weight: 25 },
    { species: "mankey", minLevel: 10, maxLevel: 12, weight: 5 },
  ],
  "route-4-2": [
    { species: "spearow", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "rattata", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "ekans", minLevel: 6, maxLevel: 12, weight: 25 },
    { species: "mankey", minLevel: 10, maxLevel: 12, weight: 5 },
  ],
  "route-4-3": [
    { species: "spearow", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "rattata", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "ekans", minLevel: 6, maxLevel: 12, weight: 25 },
    { species: "mankey", minLevel: 10, maxLevel: 12, weight: 5 },
  ],
  "route-4-4": [
    { species: "spearow", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "rattata", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "ekans", minLevel: 6, maxLevel: 12, weight: 25 },
    { species: "mankey", minLevel: 10, maxLevel: 12, weight: 5 },
  ],
  "route-4-5": [
    { species: "spearow", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "rattata", minLevel: 8, maxLevel: 12, weight: 35 },
    { species: "ekans", minLevel: 6, maxLevel: 12, weight: 25 },
    { species: "mankey", minLevel: 10, maxLevel: 12, weight: 5 },
  ],
  "route-24-1": [
    { species: "weedle", minLevel: 7, maxLevel: 7, weight: 20 },
    { species: "caterpie", minLevel: 7, maxLevel: 7, weight: 20 },
    { species: "pidgey", minLevel: 11, maxLevel: 13, weight: 15 },
    { species: "oddish", minLevel: 12, maxLevel: 14, weight: 25 },
    { species: "abra", minLevel: 8, maxLevel: 12, weight: 15 },
    { species: "kakuna", minLevel: 8, maxLevel: 8, weight: 4 },
    { species: "metapod", minLevel: 8, maxLevel: 8, weight: 1 },
  ],
  "route-24-2": [
    { species: "weedle", minLevel: 7, maxLevel: 7, weight: 20 },
    { species: "caterpie", minLevel: 7, maxLevel: 7, weight: 20 },
    { species: "pidgey", minLevel: 11, maxLevel: 13, weight: 15 },
    { species: "oddish", minLevel: 12, maxLevel: 14, weight: 25 },
    { species: "abra", minLevel: 8, maxLevel: 12, weight: 15 },
    { species: "kakuna", minLevel: 8, maxLevel: 8, weight: 4 },
    { species: "metapod", minLevel: 8, maxLevel: 8, weight: 1 },
  ],
  "route-25-1": [
    { species: "weedle", minLevel: 8, maxLevel: 8, weight: 20 },
    { species: "caterpie", minLevel: 8, maxLevel: 8, weight: 20 },
    { species: "pidgey", minLevel: 11, maxLevel: 13, weight: 15 },
    { species: "oddish", minLevel: 12, maxLevel: 14, weight: 25 },
    { species: "abra", minLevel: 9, maxLevel: 13, weight: 15 },
    { species: "kakuna", minLevel: 9, maxLevel: 9, weight: 4 },
    { species: "metapod", minLevel: 9, maxLevel: 9, weight: 1 },
  ],
  "route-25-2": [
    { species: "weedle", minLevel: 8, maxLevel: 8, weight: 20 },
    { species: "caterpie", minLevel: 8, maxLevel: 8, weight: 20 },
    { species: "pidgey", minLevel: 11, maxLevel: 13, weight: 15 },
    { species: "oddish", minLevel: 12, maxLevel: 14, weight: 25 },
    { species: "abra", minLevel: 9, maxLevel: 13, weight: 15 },
    { species: "kakuna", minLevel: 9, maxLevel: 9, weight: 4 },
    { species: "metapod", minLevel: 9, maxLevel: 9, weight: 1 },
  ],
  "viridian-forest-south": [
    { species: "caterpie", minLevel: 3, maxLevel: 5, weight: 40 },
    { species: "weedle", minLevel: 3, maxLevel: 5, weight: 40 },
    { species: "metapod", minLevel: 5, maxLevel: 5, weight: 5 },
    { species: "kakuna", minLevel: 4, maxLevel: 6, weight: 10 },
    { species: "pikachu", minLevel: 3, maxLevel: 5, weight: 5 },
  ],
  "viridian-forest-2": [
    { species: "caterpie", minLevel: 3, maxLevel: 5, weight: 40 },
    { species: "weedle", minLevel: 3, maxLevel: 5, weight: 40 },
    { species: "metapod", minLevel: 5, maxLevel: 5, weight: 5 },
    { species: "kakuna", minLevel: 4, maxLevel: 6, weight: 10 },
    { species: "pikachu", minLevel: 3, maxLevel: 5, weight: 5 },
  ],
  "viridian-forest-north": [
    { species: "caterpie", minLevel: 3, maxLevel: 5, weight: 40 },
    { species: "weedle", minLevel: 3, maxLevel: 5, weight: 40 },
    { species: "metapod", minLevel: 5, maxLevel: 5, weight: 5 },
    { species: "kakuna", minLevel: 4, maxLevel: 6, weight: 10 },
    { species: "pikachu", minLevel: 3, maxLevel: 5, weight: 5 },
  ],
  "mt-moon-west": [
    { species: "zubat", minLevel: 7, maxLevel: 10, weight: 69 },
    { species: "geodude", minLevel: 7, maxLevel: 9, weight: 25 },
    { species: "paras", minLevel: 8, maxLevel: 8, weight: 5 },
    { species: "clefairy", minLevel: 8, maxLevel: 8, weight: 1 },
  ],
  "mt-moon-2": [{ species: "paras", minLevel: 5, maxLevel: 10, weight: 100 }],
  "mt-moon-east": [
    { species: "zubat", minLevel: 8, maxLevel: 11, weight: 49 },
    { species: "geodude", minLevel: 9, maxLevel: 10, weight: 30 },
    { species: "paras", minLevel: 10, maxLevel: 12, weight: 15 },
    { species: "clefairy", minLevel: 10, maxLevel: 12, weight: 6 },
  ],
};
