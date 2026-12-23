import type { MoveDefinition } from "@pokemon-tactic/core";
import {
  DISTORTION_RADIUS,
  EffectKind,
  EffectTarget,
  FIELD_GLOBAL_RADIUS,
  FIELD_TERRAIN_RADIUS,
  SNATCH_RADIUS,
  StatusType,
} from "@pokemon-tactic/core";

/** Preview intent of a move, driving the target/AoE colour on both the ground and the tooltip grid. */
export type MoveIntent = "attack" | "buff" | "heal";

const HEAL_EFFECT_KINDS: ReadonlySet<EffectKind> = new Set([
  EffectKind.HealSelf,
  EffectKind.HealTarget,
  EffectKind.HealByTargetStat,
  EffectKind.CureTeamStatus,
  EffectKind.CureTargetStatus,
  EffectKind.PostHealOverTime,
  EffectKind.PostWish,
  // Vœu Soin (healing-wish): revives / fully heals the targeted occupant.
  EffectKind.ReviveOrHeal,
]);

/**
 * Classifies a move into a preview intent so the ground tile previews
 * (`BattleOrchestrator`) and the MoveTooltip pattern grid speak the same colour
 * language: red = attack, blue = buff, green = heal.
 *
 * A move that deals damage is always an attack (red), even if it also drains/heals.
 * A non-damaging move that restores HP / cures status reads as heal (green).
 * A non-damaging move that lowers a target's stat or inflicts status reads as an
 * attack (red). Anything else (self/ally stat boosts, screens…) is a buff (blue).
 */
export function moveIntent(move: MoveDefinition): MoveIntent {
  const hasDamage = move.effects.some(
    // Cadeau (present): mostly an attack, even though one draw in five heals.
    (effect) => effect.kind === EffectKind.Damage || effect.kind === EffectKind.Present,
  );
  if (hasDamage) {
    return "attack";
  }
  if (move.effects.some((effect) => HEAL_EFFECT_KINDS.has(effect.kind))) {
    return "heal";
  }
  const hasOffensive = move.effects.some(
    (effect) =>
      (effect.kind === EffectKind.StatChange &&
        effect.target === EffectTarget.Targets &&
        effect.stages < 0) ||
      (effect.kind === EffectKind.Status && effect.target !== EffectTarget.Self) ||
      // Prescience (future-sight): a delayed damaging strike — reads as an attack (red zone).
      effect.kind === EffectKind.PostFutureSight ||
      // Effort (endeavor) / Balance (pain-split) / Croc Fatal (super-fang): hostile HP manipulation.
      effect.kind === EffectKind.Endeavor ||
      effect.kind === EffectKind.PainSplit ||
      effect.kind === EffectKind.HalveTargetHp ||
      // Tout ou Rien (final-gambit): fixed damage equal to the caster's HP — hostile.
      effect.kind === EffectKind.FinalGambit ||
      // Phazing (Cyclone / Hurlement / Projection): forcibly ejects an enemy — hostile.
      effect.kind === EffectKind.PhazeToSpawn ||
      // Bâillement (yawn): deferred sleep on an enemy — hostile.
      effect.kind === EffectKind.Yawn ||
      // Attraction (attract): infatuates an enemy — hostile.
      effect.kind === EffectKind.Attract ||
      // Piège de Venin (venom-drench): lowers a poisoned enemy's offensive stats — hostile.
      effect.kind === EffectKind.VenomDrench,
  );
  return hasOffensive ? "attack" : "buff";
}

/**
 * Manhattan radius of a self-centred AoE effect (life-dew heal, aromatherapy cure,
 * howl / magnetic-flux ally stat buff, wide-guard cover, field terrain), or `undefined` for a single-tile
 * self move. Lets both the ground
 * preview and the tooltip grid draw the full affected zone around the caster.
 */
export function selfPreviewRadius(move: MoveDefinition): number | undefined {
  for (const effect of move.effects) {
    if (effect.kind === EffectKind.HealTarget && effect.radius !== undefined) {
      return effect.radius;
    }
    // Grondement / Magné-Contrôle: self-centred ally stat buff over a Manhattan radius.
    if (effect.kind === EffectKind.StatChange && effect.radius !== undefined) {
      return effect.radius;
    }
    if (effect.kind === EffectKind.CureTeamStatus) {
      return effect.radius;
    }
    // Garde Large: the defense also covers allies within the radius around the caster.
    if (effect.kind === EffectKind.Defensive && effect.radius !== undefined) {
      return effect.radius;
    }
    // Saisie: how far it steals a support move from.
    if (
      effect.kind === EffectKind.Status &&
      "status" in effect &&
      effect.status === StatusType.Snatching
    ) {
      return SNATCH_RADIUS;
    }
    if (effect.kind === EffectKind.PostFieldTerrain) {
      return FIELD_TERRAIN_RADIUS;
    }
    if (effect.kind === EffectKind.PostDistortion) {
      return DISTORTION_RADIUS;
    }
    if (effect.kind === EffectKind.PostFieldGlobal) {
      return FIELD_GLOBAL_RADIUS;
    }
    if (effect.kind === EffectKind.RemoveEntryHazards) {
      return effect.radius;
    }
  }
  return undefined;
}
