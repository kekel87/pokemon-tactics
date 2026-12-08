import { StatusType } from "../../enums/status-type";

/** Objets du sac de l'Aventure, ids de PokeAPI (icônes `adventure-items.png`). */
export const AdventureItemId = {
  PokeBall: "poke-ball",
  GreatBall: "great-ball",
  Potion: "potion",
  SuperPotion: "super-potion",
  Antidote: "antidote",
} as const;

export type AdventureItemId = (typeof AdventureItemId)[keyof typeof AdventureItemId];

export type AdventureItemEffect =
  | { kind: "ball"; ballBonus: number }
  | { kind: "heal"; hp: number }
  | { kind: "cure"; statuses: readonly StatusType[] };

export interface AdventureItemDefinition {
  id: AdventureItemId;
  price: number;
  effect: AdventureItemEffect;
}

/** Valeurs de Rouge Feu / Vert Feuille. */
export const ADVENTURE_ITEMS: Readonly<Record<AdventureItemId, AdventureItemDefinition>> = {
  [AdventureItemId.PokeBall]: {
    id: AdventureItemId.PokeBall,
    price: 200,
    effect: { kind: "ball", ballBonus: 1 },
  },
  [AdventureItemId.GreatBall]: {
    id: AdventureItemId.GreatBall,
    price: 600,
    effect: { kind: "ball", ballBonus: 1.5 },
  },
  [AdventureItemId.Potion]: {
    id: AdventureItemId.Potion,
    price: 300,
    effect: { kind: "heal", hp: 20 },
  },
  [AdventureItemId.SuperPotion]: {
    id: AdventureItemId.SuperPotion,
    price: 700,
    effect: { kind: "heal", hp: 50 },
  },
  [AdventureItemId.Antidote]: {
    id: AdventureItemId.Antidote,
    price: 100,
    effect: { kind: "cure", statuses: [StatusType.Poisoned, StatusType.BadlyPoisoned] },
  },
};

export function isAdventureItemId(value: string): value is AdventureItemId {
  return Object.hasOwn(ADVENTURE_ITEMS, value);
}
