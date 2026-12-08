import { StatusType } from "../../enums/status-type";
import { AdventureItemEffectKind } from "./adventure-item-effect-kind";

/** Objets du sac de l'Aventure, ids de PokeAPI (icônes `adventure-items.png`). */
export const AdventureItemId = {
  PokeBall: "poke-ball",
  GreatBall: "great-ball",
  UltraBall: "ultra-ball",
  /** Ne se vend pas : Sylphe SARL la donne (plan 259). Capture toujours. */
  MasterBall: "master-ball",
  Potion: "potion",
  SuperPotion: "super-potion",
  Antidote: "antidote",
  FireStone: "fire-stone",
  ThunderStone: "thunder-stone",
  WaterStone: "water-stone",
  LeafStone: "leaf-stone",
  MoonStone: "moon-stone",
  /** Remplace l'échange (décision de l'humain du 2026-12-08) : il fait évoluer qui évolue par échange. */
  LinkingCord: "linking-cord",
} as const;

export type AdventureItemId = (typeof AdventureItemId)[keyof typeof AdventureItemId];

export type AdventureItemEffect =
  | { kind: typeof AdventureItemEffectKind.Ball; ballBonus: number }
  | { kind: typeof AdventureItemEffectKind.Heal; hp: number }
  | { kind: typeof AdventureItemEffectKind.Cure; statuses: readonly StatusType[] }
  | { kind: typeof AdventureItemEffectKind.Evolve };

export interface AdventureItemDefinition {
  id: AdventureItemId;
  price: number;
  effect: AdventureItemEffect;
}

/** Prix de Rouge Feu au Centre Commercial de Céladopole. */
const EVOLUTION_ITEM_PRICE = 2100;

function evolutionItem(id: AdventureItemId): AdventureItemDefinition {
  return { id, price: EVOLUTION_ITEM_PRICE, effect: { kind: AdventureItemEffectKind.Evolve } };
}

/** Valeurs de Rouge Feu / Vert Feuille. */
export const ADVENTURE_ITEMS: Readonly<Record<AdventureItemId, AdventureItemDefinition>> = {
  [AdventureItemId.PokeBall]: {
    id: AdventureItemId.PokeBall,
    price: 200,
    effect: { kind: AdventureItemEffectKind.Ball, ballBonus: 1 },
  },
  [AdventureItemId.GreatBall]: {
    id: AdventureItemId.GreatBall,
    price: 600,
    effect: { kind: AdventureItemEffectKind.Ball, ballBonus: 1.5 },
  },
  [AdventureItemId.UltraBall]: {
    id: AdventureItemId.UltraBall,
    price: 1200,
    effect: { kind: AdventureItemEffectKind.Ball, ballBonus: 2 },
  },
  [AdventureItemId.MasterBall]: {
    id: AdventureItemId.MasterBall,
    price: 0,
    // Assez pour franchir le plafond de 255 même au taux de capture le plus bas (3), PV pleins.
    effect: { kind: AdventureItemEffectKind.Ball, ballBonus: 255 },
  },
  [AdventureItemId.Potion]: {
    id: AdventureItemId.Potion,
    price: 300,
    effect: { kind: AdventureItemEffectKind.Heal, hp: 20 },
  },
  [AdventureItemId.SuperPotion]: {
    id: AdventureItemId.SuperPotion,
    price: 700,
    effect: { kind: AdventureItemEffectKind.Heal, hp: 50 },
  },
  [AdventureItemId.Antidote]: {
    id: AdventureItemId.Antidote,
    price: 100,
    effect: {
      kind: AdventureItemEffectKind.Cure,
      statuses: [StatusType.Poisoned, StatusType.BadlyPoisoned],
    },
  },
  [AdventureItemId.FireStone]: evolutionItem(AdventureItemId.FireStone),
  [AdventureItemId.ThunderStone]: evolutionItem(AdventureItemId.ThunderStone),
  [AdventureItemId.WaterStone]: evolutionItem(AdventureItemId.WaterStone),
  [AdventureItemId.LeafStone]: evolutionItem(AdventureItemId.LeafStone),
  [AdventureItemId.MoonStone]: evolutionItem(AdventureItemId.MoonStone),
  [AdventureItemId.LinkingCord]: evolutionItem(AdventureItemId.LinkingCord),
};

export function isAdventureItemId(value: string): value is AdventureItemId {
  return Object.hasOwn(ADVENTURE_ITEMS, value);
}
