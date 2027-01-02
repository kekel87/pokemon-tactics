import { ADVENTURE_ITEMS, AdventureItemEffectKind, AdventureItemId } from "@pokemon-tactic/core";
import type { WildFoe } from "./adventure-combat";
import type { AdventureSave } from "./adventure-save";

/** Ce qui change les rencontres sauvages sur la carte : Repousses, Miel et Flûtes. */
export interface WildLures {
  /** Étapes encore protégées ; à zéro, Red traverse la dernière. */
  repelSteps?: number;
  honey?: boolean;
  flute?: WildFlute;
}

/** Les rôles des jeux : la Blanche fait venir plus de sauvages, la Noire moins. */
export const WILD_FLUTES = ["white-flute", "black-flute"] as const;
export type WildFlute = (typeof WILD_FLUTES)[number];

export function isWildFlute(item: string): item is WildFlute {
  return WILD_FLUTES.some((flute) => flute === item);
}

export function isRepelled({ lures }: AdventureSave): boolean {
  return lures?.repelSteps !== undefined;
}

/** Cet objet sert-il sur la carte sans qu'un autre du même genre agisse encore ? */
export function canUseLure({ bag, lures }: AdventureSave, itemId: AdventureItemId): boolean {
  if ((bag[itemId] ?? 0) <= 0) {
    return false;
  }
  const { kind } = ADVENTURE_ITEMS[itemId].effect;
  return (
    (kind === AdventureItemEffectKind.Repel && (lures?.repelSteps ?? 0) === 0) ||
    (kind === AdventureItemEffectKind.Lure && lures?.honey !== true)
  );
}

export function useLure(save: AdventureSave, itemId: AdventureItemId): void {
  if (!canUseLure(save, itemId)) {
    return;
  }
  const { effect } = ADVENTURE_ITEMS[itemId];
  save.bag[itemId] = (save.bag[itemId] ?? 0) - 1;
  save.lures =
    effect.kind === AdventureItemEffectKind.Repel
      ? { ...save.lures, repelSteps: effect.steps }
      : { ...save.lures, honey: true };
}

/** La flûte se joue jusqu'à ce qu'on la range ; une seule à la fois. */
export function toggleFlute(save: AdventureSave, flute: WildFlute): void {
  const { flute: played, ...others } = save.lures ?? {};
  save.lures = played === flute ? others : { ...others, flute };
}

/** Red traverse une étape de plus. */
export function wearRepel(save: AdventureSave): void {
  const { repelSteps, ...others } = save.lures ?? {};
  if (repelSteps !== undefined) {
    save.lures = repelSteps === 0 ? others : { ...others, repelSteps: repelSteps - 1 };
  }
}

/** Le Miel est parti avec l'évolué qu'il a fait venir ; sans évolué, il attend encore. */
export function spendHoney(save: AdventureSave, foes: readonly WildFoe[]): void {
  if (save.lures?.honey === true && foes.some(({ isElder }) => isElder === true)) {
    const { honey: _, ...others } = save.lures;
    save.lures = others;
  }
}

/** Ce qui agit en ce moment, à montrer sur la carte. */
export function activeLures({ lures }: AdventureSave): { item: string; steps?: number }[] {
  const { repelSteps = 0, honey, flute } = lures ?? {};
  return [
    ...(repelSteps > 0 ? [{ item: AdventureItemId.Repel, steps: repelSteps }] : []),
    ...(honey === true ? [{ item: AdventureItemId.Honey }] : []),
    ...(flute === undefined ? [] : [{ item: flute }]),
  ];
}
