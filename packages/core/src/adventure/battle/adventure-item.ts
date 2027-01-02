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
  HyperPotion: "hyper-potion",
  ParalyzeHeal: "paralyze-heal",
  BurnHeal: "burn-heal",
  IceHeal: "ice-heal",
  Awakening: "awakening",
  FullHeal: "full-heal",
  FireStone: "fire-stone",
  ThunderStone: "thunder-stone",
  WaterStone: "water-stone",
  LeafStone: "leaf-stone",
  MoonStone: "moon-stone",
  SunStone: "sun-stone",
  ShinyStone: "shiny-stone",
  DuskStone: "dusk-stone",
  DawnStone: "dawn-stone",
  IceStone: "ice-stone",
  /** Remplace l'échange (décision de l'humain du 2026-12-08) : il fait évoluer qui évolue par échange. */
  LinkingCord: "linking-cord",
  Repel: "repel",
  SuperRepel: "super-repel",
  MaxRepel: "max-repel",
  Honey: "honey",
} as const;

export type AdventureItemId = (typeof AdventureItemId)[keyof typeof AdventureItemId];

export type AdventureItemEffect =
  | { kind: typeof AdventureItemEffectKind.Ball; ballBonus: number }
  | { kind: typeof AdventureItemEffectKind.Heal; hp: number }
  | {
      kind: typeof AdventureItemEffectKind.Cure;
      statuses: readonly StatusType[];
      /** Ce que le texte dit qu'il soigne. */
      cures: CureLabel;
    }
  | { kind: typeof AdventureItemEffectKind.Evolve }
  | { kind: typeof AdventureItemEffectKind.Repel; steps: number }
  | { kind: typeof AdventureItemEffectKind.Lure };

/** Le statut soigné, pour le texte du sac ; `all` pour Total Soin. */
export type CureLabel = "poison" | "paralysis" | "burn" | "freeze" | "sleep" | "all";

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

/** Dans les proportions des jeux (100, 200, 250 pas), comptées en étapes de la carte. */
function repelItem(id: AdventureItemId, price: number, steps: number): AdventureItemDefinition {
  return { id, price, effect: { kind: AdventureItemEffectKind.Repel, steps } };
}

function cureItem(
  id: AdventureItemId,
  price: number,
  cures: CureLabel,
  statuses: readonly StatusType[],
): AdventureItemDefinition {
  return { id, price, effect: { kind: AdventureItemEffectKind.Cure, statuses, cures } };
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
      cures: "poison",
    },
  },
  [AdventureItemId.HyperPotion]: {
    id: AdventureItemId.HyperPotion,
    price: 1200,
    effect: { kind: AdventureItemEffectKind.Heal, hp: 200 },
  },
  [AdventureItemId.ParalyzeHeal]: cureItem(AdventureItemId.ParalyzeHeal, 200, "paralysis", [
    StatusType.Paralyzed,
  ]),
  [AdventureItemId.BurnHeal]: cureItem(AdventureItemId.BurnHeal, 250, "burn", [StatusType.Burned]),
  [AdventureItemId.IceHeal]: cureItem(AdventureItemId.IceHeal, 250, "freeze", [StatusType.Frozen]),
  [AdventureItemId.Awakening]: cureItem(AdventureItemId.Awakening, 250, "sleep", [
    StatusType.Asleep,
  ]),
  [AdventureItemId.FullHeal]: cureItem(AdventureItemId.FullHeal, 600, "all", [
    StatusType.Poisoned,
    StatusType.BadlyPoisoned,
    StatusType.Paralyzed,
    StatusType.Burned,
    StatusType.Frozen,
    StatusType.Asleep,
    StatusType.Confused,
  ]),
  [AdventureItemId.FireStone]: evolutionItem(AdventureItemId.FireStone),
  [AdventureItemId.ThunderStone]: evolutionItem(AdventureItemId.ThunderStone),
  [AdventureItemId.WaterStone]: evolutionItem(AdventureItemId.WaterStone),
  [AdventureItemId.LeafStone]: evolutionItem(AdventureItemId.LeafStone),
  [AdventureItemId.MoonStone]: evolutionItem(AdventureItemId.MoonStone),
  [AdventureItemId.SunStone]: evolutionItem(AdventureItemId.SunStone),
  [AdventureItemId.ShinyStone]: evolutionItem(AdventureItemId.ShinyStone),
  [AdventureItemId.DuskStone]: evolutionItem(AdventureItemId.DuskStone),
  [AdventureItemId.DawnStone]: evolutionItem(AdventureItemId.DawnStone),
  [AdventureItemId.IceStone]: evolutionItem(AdventureItemId.IceStone),
  [AdventureItemId.LinkingCord]: evolutionItem(AdventureItemId.LinkingCord),
  [AdventureItemId.Repel]: repelItem(AdventureItemId.Repel, 350, 20),
  [AdventureItemId.SuperRepel]: repelItem(AdventureItemId.SuperRepel, 500, 40),
  [AdventureItemId.MaxRepel]: repelItem(AdventureItemId.MaxRepel, 700, 50),
  // Prix de Diamant et Perle, où les sauvages viennent aux arbres à miel.
  [AdventureItemId.Honey]: {
    id: AdventureItemId.Honey,
    price: 100,
    effect: { kind: AdventureItemEffectKind.Lure },
  },
};

const BATTLE_KINDS: ReadonlySet<AdventureItemEffectKind> = new Set([
  AdventureItemEffectKind.Ball,
  AdventureItemEffectKind.Heal,
  AdventureItemEffectKind.Cure,
]);

/** Une pierre, une Repousse ou du Miel ne servent pas en combat. */
export function servesInBattle(itemId: AdventureItemId): boolean {
  return BATTLE_KINDS.has(ADVENTURE_ITEMS[itemId].effect.kind);
}

export function isAdventureItemId(value: string): value is AdventureItemId {
  return Object.hasOwn(ADVENTURE_ITEMS, value);
}
