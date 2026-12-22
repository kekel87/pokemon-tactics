import type { MoveBlockReason, MoveDefinition } from "@pokemon-tactic/core";
import {
  AttackStatSource,
  breaksScreens,
  CallMoveSourceKind,
  Category,
  ChargeReaction,
  ConditionKind,
  CT_SLOWEST_MOVE,
  CT_TEMPO_MAX,
  DefensiveKind,
  DynamicPowerKind,
  EffectKind,
  EffectTarget,
  FieldTerrain,
  floatsOnLiquid,
  HeldItemTypeSource,
  StatusType,
  TARGET_HP_SCALED_DEFAULT_MAX,
  TargetingKind,
  Weather,
} from "@pokemon-tactic/core";
import { getMoveName, getPokemonName, getTypeName } from "@pokemon-tactic/data";
import type { AttackSubmenuMoveView, ContextualStat } from "@pokemon-tactic/render-ports";
import { type MoveIntent, moveIntent, selfPreviewRadius } from "@pokemon-tactic/view-core";
import { createChip } from "./chip.js";
import type { UiDomConfig } from "./config.js";
import { el } from "./dom-helpers.js";
import { effectLines, toPercent } from "./move-effect-lines.js";
import { buildPatternPreview, type PatternCell } from "./pattern-preview.js";
import { createTypeChip } from "./type-chip.js";

/**
 * MoveTooltip — DOM/CSS move tooltip (plan 121 step
 * 4b-2). Hover over a move in the attack submenu shows its category, power,
 * accuracy, targeting pattern (+ a mini grid preview) and any special tags.
 * Reads the `MoveDefinition` directly; pure view, no state.
 */

const FIELD_TERRAIN_TOOLTIP_KEY: Record<FieldTerrain, string> = {
  grassy: "moveTooltip.tag.fieldTerrain.grassy",
  electric: "moveTooltip.tag.fieldTerrain.electric",
  misty: "moveTooltip.tag.fieldTerrain.misty",
  psychic: "moveTooltip.tag.fieldTerrain.psychic",
};

const PATTERN_TRANSLATION_KEY: Record<string, string> = {
  [TargetingKind.Single]: "pattern.single",
  [TargetingKind.Self]: "pattern.self",
  [TargetingKind.Line]: "pattern.line",
  [TargetingKind.Cone]: "pattern.cone",
  [TargetingKind.Slash]: "pattern.slash",
  [TargetingKind.Cross]: "pattern.cross",
  [TargetingKind.Zone]: "pattern.zone",
  [TargetingKind.Dash]: "pattern.dash",
  [TargetingKind.Blast]: "pattern.blast",
  [TargetingKind.Teleport]: "pattern.teleport",
  [TargetingKind.HitAndRun]: "pattern.hit-and-run",
  [TargetingKind.GroundTarget]: "pattern.ground-target",
};

export const BLOCK_REASON_KEY: Record<MoveBlockReason, string> = {
  frozen: "moveTooltip.tag.frozenBlocked",
  asleep: "moveTooltip.blocked.asleep",
  "not-asleep": "moveTooltip.blocked.notAsleep",
  paralyzed: "moveTooltip.blocked.paralyzed",
  taunt: "moveTooltip.tag.tauntBlocked",
  torment: "moveTooltip.tag.tormentBlocked",
  repeat: "moveTooltip.tag.cannotRepeat",
  disable: "moveTooltip.tag.disableBlocked",
  encore: "moveTooltip.tag.encoreBlocked",
  "held-item": "moveTooltip.blocked.heldItem",
  gravity: "moveTooltip.blocked.gravity",
  imprison: "moveTooltip.blocked.imprison",
  "heal-block": "moveTooltip.blocked.healBlock",
  "sound-block": "moveTooltip.blocked.soundBlock",
  grudge: "moveTooltip.blocked.grudge",
  "choice-lock": "moveTooltip.blocked.choiceLock",
  "lock-in": "moveTooltip.blocked.lockIn",
  "first-action-only": "moveTooltip.blocked.firstActionOnly",
  "other-moves-first": "moveTooltip.blocked.otherMovesFirst",
  spent: "moveTooltip.blocked.spent",
  "no-berry": "moveTooltip.blocked.noBerry",
  "no-eaten-berry": "moveTooltip.blocked.noEatenBerry",
  "nothing-to-fling": "moveTooltip.blocked.nothingToFling",
  "wrong-species": "moveTooltip.blocked.wrongSpecies",
  "wrong-weather": "moveTooltip.blocked.wrongWeather",
  "no-target": "moveTooltip.blocked.noTarget",
};

const EFFECT_TAG_KEY: Partial<Record<EffectKind, string>> = {
  [EffectKind.ReduceWeight]: "moveTooltip.tag.reduceWeight",
  [EffectKind.SwapOwnAttackDefense]: "moveTooltip.tag.swapOwnAttackDefense",
  [EffectKind.EatOwnBerry]: "moveTooltip.tag.eatOwnBerry",
  [EffectKind.EverybodyEatsBerry]: "moveTooltip.tag.everybodyEatsBerry",
  [EffectKind.BreakFree]: "moveTooltip.tag.breakFree",
  [EffectKind.RemoveSubstitutes]: "moveTooltip.tag.removeSubstitutes",
  [EffectKind.ShareTargetAbility]: "moveTooltip.tag.shareTargetAbility",
  [EffectKind.SwapAuras]: "moveTooltip.tag.swapAuras",
  [EffectKind.TransferStatus]: "moveTooltip.tag.transferStatus",
  [EffectKind.ImposeAbility]: "moveTooltip.tag.imposeAbility",
  [EffectKind.ConvertToTerrainType]: "moveTooltip.tag.convertToTerrainType",
  [EffectKind.Present]: "moveTooltip.tag.present",
  [EffectKind.ActLast]: "moveTooltip.tag.actLast",
  [EffectKind.GiveSubstitute]: "moveTooltip.tag.giveSubstitute",
  [EffectKind.BreakProtection]: "moveTooltip.tag.breakProtection",
  [EffectKind.SplashDamage]: "moveTooltip.tag.splashDamage",
  [EffectKind.MutualTrap]: "moveTooltip.tag.mutualTrap",
  [EffectKind.MarkLastStand]: "moveTooltip.tag.lastStand",
  [EffectKind.WakeTarget]: "moveTooltip.tag.wakeTarget",
  [EffectKind.StealStatBoosts]: "moveTooltip.tag.stealStatBoosts",
  [EffectKind.SetTailwind]: "moveTooltip.tag.tailwind",
  [EffectKind.PostPerishSong]: "moveTooltip.tag.perishSong",
  [EffectKind.PostDestinyBond]: "moveTooltip.tag.destinyBond",
  [EffectKind.PostGrudge]: "moveTooltip.tag.grudge",
  [EffectKind.PostSubstitute]: "moveTooltip.tag.substitute",
  [EffectKind.Disable]: "moveTooltip.tag.disable",
  [EffectKind.Encore]: "moveTooltip.tag.encore",
  [EffectKind.PainSplit]: "moveTooltip.tag.painSplit",
  [EffectKind.Endeavor]: "moveTooltip.tag.endeavor",
  [EffectKind.FinalGambit]: "moveTooltip.tag.finalGambit",
  [EffectKind.GuardSplit]: "moveTooltip.tag.guardSplit",
  [EffectKind.PowerSplit]: "moveTooltip.tag.powerSplit",
  [EffectKind.TransferStatStages]: "moveTooltip.tag.batonPass",
  [EffectKind.HelpingHand]: "moveTooltip.tag.helpingHand",
  [EffectKind.VenomDrench]: "moveTooltip.tag.venomDrench",
  [EffectKind.Transform]: "moveTooltip.tag.transform",
  [EffectKind.MarkMinimize]: "moveTooltip.tag.minimized",
  [EffectKind.Stockpile]: "moveTooltip.tag.stockpile",
  [EffectKind.SwallowHeal]: "moveTooltip.tag.swallow",
  [EffectKind.ConsumeStockpile]: "moveTooltip.tag.spendsStockpile",
  [EffectKind.ConvertSelfType]: "moveTooltip.tag.convertSelfType",
  [EffectKind.ConvertResistType]: "moveTooltip.tag.convertResistType",
  [EffectKind.CopyTargetType]: "moveTooltip.tag.copyTargetType",
};

const STATUS_TAG_KEY: Partial<Record<StatusType, string>> = {
  [StatusType.Tormented]: "moveTooltip.tag.torment",
  [StatusType.Identified]: "moveTooltip.tag.foresight",
  [StatusType.Telekinesis]: "moveTooltip.tag.telekinesis",
  [StatusType.Electrified]: "moveTooltip.tag.electrify",
  [StatusType.Raging]: "moveTooltip.tag.rage",
  [StatusType.MagicCoat]: "moveTooltip.tag.magicCoat",
  [StatusType.Snatching]: "moveTooltip.tag.snatch",
  [StatusType.IonDeluge]: "moveTooltip.tag.ionDeluge",
  [StatusType.SyrupCovered]: "moveTooltip.tag.syrup",
  [StatusType.Salted]: "moveTooltip.tag.salt",
  [StatusType.Charged]: "moveTooltip.tag.charged",
  [StatusType.LockedOn]: "moveTooltip.tag.lockedOn",
  [StatusType.Roosted]: "moveTooltip.tag.roosted",
  [StatusType.Taunted]: "moveTooltip.tag.taunted",
  [StatusType.Seeded]: "moveTooltip.tag.leechSeed",
  [StatusType.Exposed]: "moveTooltip.tag.exposesUser",
};

const DEFENSE_TAG_KEY: Record<DefensiveKind, string> = {
  [DefensiveKind.SpikyShield]: "moveTooltip.tag.spikyShield",
  [DefensiveKind.KingsShield]: "moveTooltip.tag.kingsShield",
  [DefensiveKind.BanefulBunker]: "moveTooltip.tag.banefulBunker",
  [DefensiveKind.Obstruct]: "moveTooltip.tag.obstruct",
  [DefensiveKind.SilkTrap]: "moveTooltip.tag.silkTrap",
  [DefensiveKind.BurningBulwark]: "moveTooltip.tag.burningBulwark",
  [DefensiveKind.CraftyShield]: "moveTooltip.tag.craftyShield",
  [DefensiveKind.Protect]: "moveTooltip.tag.shield",
  [DefensiveKind.Detect]: "moveTooltip.tag.shield",
  [DefensiveKind.WideGuard]: "moveTooltip.tag.wideGuard",
  [DefensiveKind.QuickGuard]: "moveTooltip.tag.quickGuard",
  [DefensiveKind.Counter]: "moveTooltip.tag.counter",
  [DefensiveKind.MirrorCoat]: "moveTooltip.tag.mirrorCoat",
  [DefensiveKind.MetalBurst]: "moveTooltip.tag.metalBurst",
  [DefensiveKind.Endure]: "moveTooltip.tag.endure",
};

const ITEM_TYPE_TAG_KEY: Record<Exclude<HeldItemTypeSource, "berry">, string> = {
  plate: "moveTooltip.tag.typeFromPlate",
  drive: "moveTooltip.tag.typeFromDrive",
  memory: "moveTooltip.tag.typeFromMemory",
};

/**
 * What each variable power depends on, as `dynamic-power-system` resolves it. A kind left out has to
 * write its own line: `dynamic-power-wording.test.ts` (app) fails for a move that has none.
 */
const DYNAMIC_POWER_TAG_KEY: Partial<Record<DynamicPowerKind, string>> = {
  [DynamicPowerKind.SelfStatusDouble]: "moveTooltip.tag.power.selfStatus",
  [DynamicPowerKind.TargetStatusDouble]: "moveTooltip.tag.power.targetStatus",
  [DynamicPowerKind.TargetAsleepDouble]: "moveTooltip.tag.power.targetAsleep",
  [DynamicPowerKind.TargetPoisonedDouble]: "moveTooltip.tag.power.targetPoisoned",
  [DynamicPowerKind.TargetActedSinceLastAction]: "moveTooltip.tag.power.targetActed",
  [DynamicPowerKind.TargetIdleSinceLastAction]: "moveTooltip.tag.power.targetIdle",
  [DynamicPowerKind.NoHeldItemDouble]: "moveTooltip.tag.power.noItem",
  [DynamicPowerKind.StoredPower]: "moveTooltip.tag.power.raisedStages",
  [DynamicPowerKind.SpeedRatio]: "moveTooltip.tag.power.fasterUser",
  [DynamicPowerKind.SpeedRatioInverse]: "moveTooltip.tag.power.slowerUser",
  [DynamicPowerKind.LowHpSelf]: "moveTooltip.tag.power.lowHpUser",
  [DynamicPowerKind.TargetHpHalfDouble]: "moveTooltip.tag.power.halfHpTarget",
  [DynamicPowerKind.TargetHpScaled]: "moveTooltip.tag.power.targetHp",
  [DynamicPowerKind.SelfHpScaled]: "moveTooltip.tag.power.userHp",
  [DynamicPowerKind.TargetWeight]: "moveTooltip.tag.power.targetWeight",
  [DynamicPowerKind.WeightRatio]: "moveTooltip.tag.power.heavierUser",
  [DynamicPowerKind.DamagedByEnemySinceLastAction]: "moveTooltip.tag.power.woundedUser",
  [DynamicPowerKind.TargetDamagedSinceLastAction]: "moveTooltip.tag.power.struckTarget",
  [DynamicPowerKind.TimesHitScaled]: "moveTooltip.tag.power.hitsTaken",
  [DynamicPowerKind.AllyFaintedSinceLastAction]: "moveTooltip.tag.power.fallenAlly",
  [DynamicPowerKind.PreviousMoveFailedDouble]: "moveTooltip.tag.power.previousFailed",
  [DynamicPowerKind.EchoCrescendo]: "moveTooltip.tag.power.teamStreak",
  [DynamicPowerKind.TeamPreviousMoveDouble]: "moveTooltip.tag.power.teamRepeat",
  [DynamicPowerKind.RolloutStreak]: "moveTooltip.tag.power.rollout",
  [DynamicPowerKind.SuccessStreakDouble]: "moveTooltip.tag.power.successStreak",
  [DynamicPowerKind.SelfLoweredDouble]: "moveTooltip.tag.power.loweredUser",
  [DynamicPowerKind.AllyFaintCountScaled]: "moveTooltip.tag.power.fallenTeam",
  [DynamicPowerKind.StockpileLayers]: "moveTooltip.tag.power.stockpiled",
  [DynamicPowerKind.TargetInGravity]: "moveTooltip.tag.strongerInGravity",
  [DynamicPowerKind.AfterTwinMove]: "moveTooltip.tag.afterTwinMove",
  [DynamicPowerKind.HeldItemFling]: "moveTooltip.tag.fling",
  [DynamicPowerKind.HeldBerryGift]: "moveTooltip.tag.typeFromBerry",
};

export interface MoveTooltip {
  readonly element: HTMLElement;
  /** Takes the whole submenu view-model (plan 178): the tooltip also reads its CT cost + tempo. */
  show(move: AttackSubmenuMoveView): void;
  hide(): void;
}

/** Frappe Atlas has none, Ampleur draws it: the tags say so. */
function hidesPower(move: MoveDefinition): boolean {
  return move.damageFromLevel === true || move.effects.some((effect) => "drawnPower" in effect);
}

function inflicts(move: MoveDefinition, status: StatusType): boolean {
  return move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Status &&
      ("statuses" in effect ? effect.statuses.includes(status) : effect.status === status),
  );
}

function rangeLabel(move: MoveDefinition): string | null {
  const targeting = move.targeting;
  switch (targeting.kind) {
    case TargetingKind.Single:
      return targeting.range.max > 1 ? `${targeting.range.min}-${targeting.range.max}` : null;
    case TargetingKind.Blast:
    case TargetingKind.Teleport:
    case TargetingKind.GroundTarget:
      return `${targeting.range.min}-${targeting.range.max}`;
    case TargetingKind.HitAndRun:
      return targeting.hitRange.max > 1
        ? `${targeting.hitRange.min}-${targeting.hitRange.max}`
        : null;
    default:
      return null;
  }
}

function dynamicPowerLine(move: MoveDefinition, config: UiDomConfig): string | undefined {
  const key = move.dynamicPower && DYNAMIC_POWER_TAG_KEY[move.dynamicPower.kind];
  if (move.dynamicPower === undefined || key === undefined) {
    return undefined;
  }
  return config.translate(key, {
    power: move.power,
    max: move.dynamicPower.maxPower ?? TARGET_HP_SCALED_DEFAULT_MAX,
    move: getMoveName(move.dynamicPower.twinMoveId ?? move.id, config.getLanguage()),
  });
}

/**
 * All localised tag lines for a move. Exported for unit testing: this is the plan's real logic
 * (which mechanical facts a move advertises), and it is pure — no DOM, so it runs in the node test
 * environment while the rendered result is covered e2e.
 */
export function tagLines(
  move: MoveDefinition,
  config: UiDomConfig,
  blockReason?: MoveBlockReason,
): string[] {
  const keys: string[] = [];

  if (move.twoTurnCharge) {
    if (move.chargeReaction === ChargeReaction.Focus) {
      keys.push("moveTooltip.tag.chargeReactionFocus");
    } else if (move.chargeReaction === ChargeReaction.Beak) {
      keys.push("moveTooltip.tag.chargeReactionBeak");
    } else if (move.chargeReaction === ChargeReaction.Shell) {
      keys.push("moveTooltip.tag.chargeReactionShell");
    } else if (move.chargeReaction === ChargeReaction.Bide) {
      keys.push("moveTooltip.tag.chargeReactionBide");
    } else {
      keys.push(
        move.chargeSkippedIn === undefined
          ? "move.tooltip.twoTurnCharge"
          : move.chargeSkippedIn === Weather.Rain
            ? "move.tooltip.twoTurnChargeRainSkip"
            : "move.tooltip.twoTurnChargeSunSkip",
      );
    }
  }
  if (move.firstActionOnly === true) {
    keys.push("moveTooltip.tag.firstActionOnly");
  }
  if (move.failsUnlessTargetAggressive === true) {
    keys.push("moveTooltip.tag.suckerPunch");
  }
  if (move.requiresTargetItem === true) {
    keys.push("moveTooltip.tag.requiresTargetItem");
  }
  if (move.requiresTargetFieldTerrain === true) {
    keys.push("moveTooltip.tag.requiresTargetFieldTerrain");
  }
  if (breaksScreens(move)) {
    keys.push("moveTooltip.tag.breaksScreens");
  }
  if (move.isOhko === true) {
    keys.push("moveTooltip.tag.ohko");
  }
  if (move.cannotKo === true) {
    keys.push("moveTooltip.tag.cannotKo");
  }
  if (move.pursuitBackstab === true) {
    keys.push("moveTooltip.tag.pursuitBackstab");
  }
  if (move.bypassProtect === true) {
    keys.push("moveTooltip.tag.bypassProtect");
  }
  if (move.bypassAccuracy === true && move.category !== Category.Status) {
    keys.push("moveTooltip.tag.neverMiss");
  }
  for (const effect of move.effects) {
    if (effect.kind === EffectKind.RaiseCritStage) {
      keys.push(
        effect.target === EffectTarget.Self
          ? "moveTooltip.tag.focusEnergy"
          : "moveTooltip.tag.dragonCheer",
      );
    } else if (effect.kind === EffectKind.ArmGuaranteedCrit) {
      keys.push("moveTooltip.tag.laserFocus");
    } else if (effect.kind === EffectKind.HalveTargetHp) {
      keys.push("moveTooltip.tag.superFang");
    } else if (effect.kind === EffectKind.SmackDown) {
      keys.push("moveTooltip.tag.smackDown");
    } else if (effect.kind === EffectKind.HealTarget) {
      if (effect.percentWithAbility !== undefined) {
        keys.push("moveTooltip.tag.healsMoreWithMegaLauncher");
      }
      if (effect.percentOnFieldTerrain !== undefined) {
        keys.push("moveTooltip.tag.healsMoreOnGrassyTerrain");
      }
    } else if (effect.kind === EffectKind.BlowAwayAuras) {
      keys.push("moveTooltip.tag.blowsAwayAuras");
    } else if (effect.kind === EffectKind.ClearFieldTerrain) {
      keys.push("moveTooltip.tag.clearFieldTerrain");
    } else if (effect.kind === EffectKind.SetAbility) {
      keys.push(
        effect.abilityId === "simple"
          ? "moveTooltip.tag.setAbilitySimple"
          : "moveTooltip.tag.setAbility",
      );
    } else if (effect.kind === EffectKind.SuppressAbility) {
      keys.push(
        effect.ifTargetActed === true
          ? "moveTooltip.tag.suppressAbilityIfActed"
          : "moveTooltip.tag.suppressAbility",
      );
    } else if (effect.kind === EffectKind.CopyAbility) {
      keys.push("moveTooltip.tag.copyAbility");
    } else if (effect.kind === EffectKind.SwapAbility) {
      keys.push("moveTooltip.tag.swapAbility");
    } else if (effect.kind === EffectKind.Curse) {
      keys.push("moveTooltip.tag.curse");
    } else if (effect.kind === EffectKind.BellyDrum) {
      if (effect.stats.length === 1) {
        keys.push("moveTooltip.tag.bellyDrum");
      }
    } else if (effect.kind === EffectKind.CureTargetStatus) {
      keys.push(
        effect.only === StatusType.Burned
          ? "moveTooltip.tag.curesBurn"
          : "moveTooltip.tag.curesTarget",
      );
    } else if (
      effect.kind === EffectKind.HealSelf &&
      effect.percentInWeather?.[Weather.Sandstorm] === 2 / 3
    ) {
      keys.push("moveTooltip.tag.healsMoreInSand");
    } else if (effect.kind === EffectKind.Yawn) {
      keys.push("moveTooltip.tag.yawn");
    } else if (effect.kind === EffectKind.RaiseRandomStat) {
      keys.push("moveTooltip.tag.acupressure");
    } else if (effect.kind === EffectKind.Attract) {
      keys.push("moveTooltip.tag.attract");
    } else if (effect.kind === EffectKind.MagnetRise) {
      keys.push("moveTooltip.tag.magnetRise");
    } else if (effect.kind === EffectKind.DrawAttention) {
      keys.push(
        move.flags?.powder === true
          ? "moveTooltip.tag.drawAttentionPowder"
          : "moveTooltip.tag.drawAttention",
      );
    } else if (effect.kind === EffectKind.ActAfterUser) {
      keys.push("moveTooltip.tag.actAfterUser");
    } else if (effect.kind === EffectKind.SwapAllyPositions) {
      keys.push("moveTooltip.tag.swapAllyPositions");
    } else if (effect.kind === EffectKind.MarkDefenseCurl) {
      keys.push("moveTooltip.tag.markDefenseCurl");
    }
    const effectTag =
      effect.kind === EffectKind.Status && "status" in effect
        ? STATUS_TAG_KEY[effect.status]
        : EFFECT_TAG_KEY[effect.kind];
    if (effectTag !== undefined) {
      keys.push(effectTag);
    }
    if (effect.kind === EffectKind.Defensive) {
      keys.push(DEFENSE_TAG_KEY[effect.defenseKind]);
    } else if (effect.kind === EffectKind.PostAura) {
      keys.push(`moveTooltip.tag.aura.${effect.aura}`);
    } else if (effect.kind === EffectKind.PostFieldGlobal) {
      keys.push(`moveTooltip.tag.fieldGlobal.${effect.fieldGlobalKind}`);
    } else if (effect.kind === EffectKind.Damage && effect.teamBeatUp === true) {
      keys.push("moveTooltip.tag.beatUp");
    }
  }
  if (
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.Status &&
        "turns" in effect &&
        effect.status === StatusType.Trapped &&
        effect.target !== EffectTarget.Self,
    )
  ) {
    keys.push("moveTooltip.tag.nobodyMoves");
  }
  if (move.targeting.kind === TargetingKind.HitAndRun && move.category === Category.Status) {
    keys.push("moveTooltip.tag.retreatsIfLowered");
  }
  if (
    move.effects.some((effect) => effect.kind === EffectKind.Status && "dropsPerTurn" in effect)
  ) {
    keys.push("moveTooltip.tag.wearingTrap");
  }
  if (move.hitsAirborne === true) {
    keys.push("moveTooltip.tag.hitsAirborne");
  }
  if (move.flags?.minimize === true) {
    keys.push("moveTooltip.tag.crushesMinimized");
  }
  if ((move.critRatio ?? 0) > 0) {
    keys.push("moveTooltip.tag.highCrit");
  }
  if (move.alwaysCrit === true) {
    keys.push("moveTooltip.tag.alwaysCrit");
  }
  if (move.ignoresDefensiveStages === true) {
    keys.push("moveTooltip.tag.ignoresDefensiveStages");
  }
  if (move.attackStatSource !== undefined) {
    keys.push(
      move.attackStatSource === AttackStatSource.UserDefense
        ? "moveTooltip.tag.statSourceDefense"
        : "moveTooltip.tag.statSourceTargetAttack",
    );
  }
  if (move.ignoresAbilities === true) {
    keys.push("moveTooltip.tag.ignoresAbilities");
  }
  if (move.physicalIfStronger === true) {
    keys.push("moveTooltip.tag.physicalIfStronger");
  }
  if (move.hitsPhysicalDefense === true) {
    keys.push("moveTooltip.tag.hitsPhysicalDefense");
  }
  if (move.picksBestCategory === true) {
    keys.push("moveTooltip.tag.picksBestCategory");
  }
  if (
    move.effects.some(
      (effect) => effect.kind === EffectKind.Damage && effect.escalatingHitPower !== undefined,
    )
  ) {
    keys.push("moveTooltip.tag.escalatingHits");
  }
  if (move.damageFromLevel === true) {
    keys.push("moveTooltip.tag.damageFromLevel");
  }
  if (move.effects.some((effect) => "drawnPower" in effect)) {
    keys.push("moveTooltip.tag.magnitude");
  }
  if (move.effects.some((effect) => "doublePowerChance" in effect)) {
    keys.push("moveTooltip.tag.fickleBeam");
  }
  if (move.superEffectiveMultiplier !== undefined) {
    keys.push("moveTooltip.tag.superEffectiveBoost");
  }
  if (move.id === "hydro-steam") {
    keys.push("moveTooltip.tag.strongInSun");
  }
  if (move.perHitAccuracy === true) {
    keys.push("moveTooltip.tag.eachHitCanMiss");
  }
  if (move.targetsFaintedAlly === true) {
    keys.push("moveTooltip.tag.revivesAlly");
  }
  if ((move.ctCost ?? 0) > CT_SLOWEST_MOVE) {
    keys.push("moveTooltip.tag.exhausting");
  }
  if (
    move.effects.some(
      (effect) => "appliesIf" in effect && effect.appliesIf === ConditionKind.CommanderNearby,
    )
  ) {
    keys.push("moveTooltip.tag.orderUp");
  }
  if (move.crashOnMiss !== undefined) {
    keys.push("moveTooltip.tag.crashOnMiss");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.PostHealOverTime)) {
    keys.push("moveTooltip.tag.healOverTime");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.PostWish)) {
    keys.push("moveTooltip.tag.wish");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.PostDistortion)) {
    keys.push("moveTooltip.tag.distortion");
  }
  for (const effect of move.effects) {
    if (effect.kind === EffectKind.PostEntryHazard) {
      keys.push("moveTooltip.tag.hazardSetter");
      if (!floatsOnLiquid(effect.hazardKind)) {
        keys.push("moveTooltip.tag.hazardSinks");
      }
    }
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.RemoveEntryHazards)) {
    keys.push("moveTooltip.tag.hazardRemover");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.PostImprison)) {
    keys.push("moveTooltip.tag.imprison");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.SpiteCtTax)) {
    keys.push("moveTooltip.tag.spite");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.RemoveItem)) {
    keys.push("moveTooltip.tag.removesItem");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.StealItem)) {
    keys.push("moveTooltip.tag.stealsItem");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.SwapItems)) {
    keys.push("moveTooltip.tag.swapsItem");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.EatTargetBerry)) {
    keys.push("moveTooltip.tag.eatsBerry");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.BurnTargetItem)) {
    keys.push("moveTooltip.tag.burnsItem");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.RecycleItem)) {
    keys.push("moveTooltip.tag.recycleItem");
  }
  // Don Naturel takes its power from the Berry too: one line says both, with the variable powers.
  if (move.typeFromHeldItem !== undefined && move.typeFromHeldItem !== HeldItemTypeSource.Berry) {
    keys.push(ITEM_TYPE_TAG_KEY[move.typeFromHeldItem]);
  }
  if (move.typeFromUser === true) {
    keys.push("moveTooltip.tag.typeFromUser");
  }
  if (move.typeByUserForm !== undefined) {
    keys.push("moveTooltip.tag.typeFromUserForm");
  }
  if (move.turnsUserForm === true) {
    keys.push("moveTooltip.tag.turnsUserForm");
  }
  if (move.splitsHits === true) {
    keys.push("moveTooltip.tag.splitsHits");
  }
  if (move.requiresEatenBerry === true) {
    keys.push("moveTooltip.tag.requiresBerry");
  }
  if (inflicts(move, StatusType.HealBlocked)) {
    keys.push("moveTooltip.tag.healBlock");
  }
  if (inflicts(move, StatusType.SoundBlocked)) {
    keys.push("moveTooltip.tag.soundBlock");
  }
  const statusCure = move.effects.find((effect) => effect.kind === EffectKind.CureTeamStatus);
  if (statusCure?.kind === EffectKind.CureTeamStatus) {
    keys.push(
      statusCure.radius === 0 ? "moveTooltip.tag.cureOwnStatus" : "moveTooltip.tag.cureTeamStatus",
    );
  }
  if (move.requiresSharedType === true) {
    keys.push("moveTooltip.tag.requiresSharedType");
  }
  if (move.requiresWeather === Weather.Snow) {
    keys.push("moveTooltip.tag.requiresSnow");
  }
  // Blocked for that very reason, the red line says it already.
  if (move.flags?.cantusetwice === true && blockReason !== "repeat") {
    keys.push("moveTooltip.tag.cannotRepeat");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.HealByTargetStat)) {
    keys.push("moveTooltip.tag.healByTargetAttack");
  }
  if (move.requiresTargetAsleep === true) {
    keys.push("moveTooltip.tag.requiresTargetAsleep");
  }
  if (move.dashRangeBonusOnFieldTerrain !== undefined) {
    keys.push("moveTooltip.tag.grassyGlideDash");
  }
  if (move.fieldTerrainPowerBonus?.who === "target") {
    keys.push("moveTooltip.tag.risingVoltageTerrain");
  }
  if (
    move.fieldTerrainPowerBonus?.who === "caster" &&
    move.fieldTerrainPowerBonus.terrain === FieldTerrain.Electric
  ) {
    keys.push("moveTooltip.tag.electricTerrainPower");
  }
  if (move.fieldTerrainTargetingOverride !== undefined) {
    keys.push("moveTooltip.tag.expandingForceTerrain");
  }
  // Self-KO family (plan 147) — three distinct rules, none of which had a tag before plan 178.
  // `isExplosion` is the only one Moiteur (damp) can cancel, so it gets its own wording.
  if (move.isExplosion === true) {
    keys.push("moveTooltip.tag.selfKoExplosion");
  } else if (move.stoppedByDamp === true) {
    keys.push("moveTooltip.tag.stoppedByDamp");
  } else if (move.selfKo === true) {
    keys.push("moveTooltip.tag.selfKo");
  } else if (move.selfKoOnConnect === true) {
    keys.push("moveTooltip.tag.selfKoOnConnect");
  }
  if (move.fieldTerrainBoostedType === true) {
    keys.push("moveTooltip.tag.terrainPulseMorph");
  }
  if (move.naturePowerMorph === true) {
    keys.push("moveTooltip.tag.naturePowerMorph");
  }
  if (
    move.callMove === CallMoveSourceKind.RandomAll ||
    move.callMove === CallMoveSourceKind.RandomOwnAsleep
  ) {
    keys.push("moveTooltip.tag.callMoveRandom");
  } else if (move.callMove === CallMoveSourceKind.RandomAlly) {
    keys.push("moveTooltip.tag.callMoveAlly");
  } else if (
    move.callMove === CallMoveSourceKind.TargetLast ||
    move.callMove === CallMoveSourceKind.GlobalLast
  ) {
    keys.push("moveTooltip.tag.callMoveCopy");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.CopyMoveToSlot)) {
    keys.push("moveTooltip.tag.copyMoveToSlot");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.ResetStatStages)) {
    keys.push("moveTooltip.tag.statManipReset");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.CopyStatStages)) {
    keys.push("moveTooltip.tag.statManipCopy");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.InvertStatStages)) {
    keys.push("moveTooltip.tag.statManipInvert");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.SwapStatStages)) {
    keys.push("moveTooltip.tag.statManipSwap");
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.SwapRawSpeed)) {
    keys.push("moveTooltip.tag.statManipSpeedSwap");
  }
  if (move.lockIn !== undefined) {
    keys.push(
      move.lockIn.confuseOnEnd ? "moveTooltip.tag.lockInConfuse" : "moveTooltip.tag.lockIn",
    );
  }
  if (move.uproarAura === true) {
    keys.push("moveTooltip.tag.uproarAura");
  }
  const fieldTerrainEffect = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostFieldTerrain }> =>
      effect.kind === EffectKind.PostFieldTerrain,
  );
  if (fieldTerrainEffect) {
    keys.push(FIELD_TERRAIN_TOOLTIP_KEY[fieldTerrainEffect.terrain]);
  }
  if (move.flags?.sound) {
    keys.push("moveTooltip.tag.sound");
  } else if (move.flags?.bypasssub) {
    keys.push("moveTooltip.tag.bypasssub");
  }

  const powerLine = dynamicPowerLine(move, config);
  const lines = keys.map((key) => config.translate(key));
  if (powerLine !== undefined) {
    lines.unshift(powerLine);
  }
  if (move.requiresSpecies !== undefined) {
    lines.push(
      config.translate("moveTooltip.tag.requiresSpecies", {
        pokemon: getPokemonName(move.requiresSpecies, config.getLanguage()),
      }),
    );
  }
  const heldFromAfar = move.effects.find(
    (effect) =>
      effect.kind === EffectKind.Status &&
      "linkRadius" in effect &&
      effect.linkRadius !== undefined,
  );
  if (heldFromAfar !== undefined && "linkRadius" in heldFromAfar) {
    lines.push(
      config.translate("moveTooltip.tag.linkedTrap", { radius: String(heldFromAfar.linkRadius) }),
    );
  }
  const addedType = move.effects.find((effect) => effect.kind === EffectKind.AddType);
  if (addedType?.kind === EffectKind.AddType) {
    lines.push(
      config.translate("moveTooltip.tag.addType", {
        type: getTypeName(addedType.addedType, config.getLanguage()),
      }),
    );
  }
  if (move.secondType !== undefined) {
    lines.push(
      config.translate("moveTooltip.tag.secondType", {
        type: getTypeName(move.secondType, config.getLanguage()),
      }),
    );
  }
  if (move.typeEffectivenessOverride !== undefined) {
    const { against, multiplier } = move.typeEffectivenessOverride;
    lines.push(
      config.translate("moveTooltip.tag.typeEffectivenessOverride", {
        multiplier,
        type: getTypeName(against, config.getLanguage()),
      }),
    );
  }
  if (move.dynamicPower?.partnerMoveIds !== undefined) {
    const [first, second] = move.dynamicPower.partnerMoveIds;
    lines.push(
      config.translate("moveTooltip.tag.afterTeamPartnerMove", {
        power: String(move.dynamicPower.maxPower ?? move.power),
        first: getMoveName(first, config.getLanguage()),
        second: getMoveName(second, config.getLanguage()),
      }),
    );
  }
  // Recoil / drain carry a fraction, so they are built here rather than pushed as bare keys.
  // "Contrecoup" deliberately, not "recul": that word already means the knockback ejection, and
  // `crashOnMiss` ("Recul si échec") can show on the same move (plan 178).
  for (const effect of move.effects) {
    if (effect.kind === EffectKind.BellyDrum && effect.stats.length > 1) {
      lines.push(
        config.translate("moveTooltip.tag.paysForStats", {
          percent: toPercent(effect.hpCostFraction),
          stats: effect.stats.map((stat) => config.translate(`battleLog.stat.${stat}`)).join(", "),
          stages: effect.stages,
        }),
      );
    } else if (effect.kind === EffectKind.SoakType) {
      lines.push(
        config.translate("moveTooltip.tag.becomesType", {
          type: getTypeName(effect.pureType, config.getLanguage()),
        }),
      );
    } else if (effect.kind === EffectKind.RemoveType) {
      lines.push(
        config.translate("moveTooltip.tag.losesType", {
          type: getTypeName(effect.removedType, config.getLanguage()),
        }),
      );
    } else if (effect.kind === EffectKind.Recoil) {
      lines.push(
        config.translate(
          effect.ofMaxHp === true
            ? "moveTooltip.tag.recoilMaxHp"
            : "moveTooltip.tag.recoilFraction",
          { percent: toPercent(effect.fraction) },
        ),
      );
    } else if (effect.kind === EffectKind.Drain) {
      lines.push(
        config.translate("moveTooltip.tag.drain", { percent: toPercent(effect.fraction) }),
      );
    }
  }
  return lines;
}

function renderGrid(cells: PatternCell[][], intent: MoveIntent): HTMLElement {
  const grid = el("div", "mt-grid", "move-tooltip-grid");
  grid.dataset.intent = intent;
  grid.style.setProperty("--mt-cols", String(cells[0]?.length ?? 0));
  for (const row of cells) {
    for (const cell of row) {
      const node = el("span", "mt-cell", "move-tooltip-cell");
      node.dataset.cell = cell;
      grid.append(node);
    }
  }
  return grid;
}

/** One `Label value` cell of the numbers row — label bold, value regular (human 2026-08-03). */
function statCell(
  label: string,
  value: string,
  contextual?: ContextualStat | null,
  testId?: string,
): HTMLElement {
  const cell = el("span", "mt-stat", testId);
  const name = el("span", "mt-stat-label");
  name.textContent = label;
  const figure = el("span", "mt-stat-value");
  figure.textContent = value;
  cell.append(name, figure);
  if (!contextual) {
    return cell;
  }
  const effective = contextual.effective;
  /*
   * Valeur du contexte (plan 192) : la fiche reste lisible mais barrée, l'effective prend la place
   * du chiffre qui compte. Deux éléments plutôt qu'un texte « 90 → 135 » pour que le style puisse
   * distinguer les deux, et pour que le lecteur voie d'un coup lequel s'applique.
   */
  figure.classList.add("mt-stat-superseded");
  const actual = el("span", "mt-stat-value", "mt-stat-effective");
  actual.textContent = String(effective);
  actual.dataset.tone = effective > Number(value) ? "buff" : "danger";
  cell.append(actual);
  // La cause à côté de la valeur qu'elle change (plan 227) : une note commune « Modifiée par »
  // ne disait pas si c'était la puissance ou la précision.
  if (contextual.causes.length > 0) {
    const causes = el("span", "mt-stat-cause", "mt-stat-cause");
    causes.textContent = `(${contextual.causes.join(", ")})`;
    cell.append(causes);
  }
  return cell;
}

export function createMoveTooltip(config: UiDomConfig): MoveTooltip {
  const root = el("div", "mt-tooltip", "move-tooltip");
  root.hidden = true;

  return {
    element: root,
    show: (view: AttackSubmenuMoveView) => {
      const move = view.definition;
      const blockReason = view.blockReason;
      root.replaceChildren();

      // Layout (reworked in human-testing, 2026-08-03): the first pass stacked one line per fact and
      // split the pattern from its own grid, which read as noise and ate vertical space. Now three
      // bands — identity, numbers, then targeting with the grid BESIDE its name — and the qualitative
      // rows (effect, tags) last.

      // Left column — identity then the numbers, one fact per line so the values align vertically.
      const main = el("div", "mt-main");

      main.append(
        createTypeChip(move.type, getTypeName(move.type, config.getLanguage()), {
          iconUrl: config.getTypeIconUrl(move.type),
        }),
      );

      // Category NAMED, not icon-only: the pictogram alone left the player guessing physique/spécial.
      const categoryRow = el("div", "mt-category-row");
      const category = el("img", "mt-category");
      category.alt = "";
      category.loading = "lazy";
      category.decoding = "async";
      category.src = config.getCategoryIconUrl(move.category);
      const categoryName = el("span");
      categoryName.textContent = config.translate(`moveCategory.${move.category}`);
      categoryRow.append(category, categoryName);
      main.append(categoryRow);

      const stats = el("div", "mt-stats", "move-tooltip-stats");
      const contextual = view.contextual;
      stats.append(
        statCell(
          config.translate("move.power.label"),
          move.power > 0 && !hidesPower(move) ? `${move.power}` : "—",
          hidesPower(move) ? null : contextual?.power,
          "move-tooltip-power",
        ),
        statCell(
          config.translate("move.accuracy.label"),
          move.accuracy > 0 ? `${move.accuracy}` : "—",
          contextual?.accuracy,
          "move-tooltip-accuracy",
        ),
      );
      // CT: pips coloured by weight (light → green, heavy → red, same language as the move row's
      // gauge) then the raw figure the 5-step gauge compresses.
      const ctCell = el("div", "mt-stat", "move-tooltip-ct");
      const ctLabel = el("span", "mt-stat-label");
      ctLabel.textContent = config.translate("move.ctCost.label");
      const tempo = el("span", "mt-ct-tempo");
      tempo.dataset.tempo = String(view.costTempo);
      tempo.textContent =
        "●".repeat(view.costTempo) + "○".repeat(Math.max(0, CT_TEMPO_MAX - view.costTempo));
      tempo.setAttribute("aria-hidden", "true");
      const ctValue = el("span", "mt-stat-value");
      ctValue.textContent = String(view.ctCost);
      // Chiffre AVANT les pastilles (humain 2026-08-03) : la valeur s'aligne alors avec celles de
      // Puis/Préc au-dessus, et la jauge se lit comme sa qualification.
      ctCell.append(ctLabel, ctValue, tempo);
      stats.append(ctCell);
      main.append(stats);

      /*
       * La brûlure (plan 192) — les autres causes sont nommées à côté de leur chiffre (plan 227).
       *
       * La brûlure est annoncée en clair au lieu d'être pliée dans la puissance : elle divise la
       * statistique d'Attaque du lanceur, pas la puissance du move — écrire « Puis 100 → 50 »
       * mentirait sur la grandeur concernée. Elle vaut quand même sa mention ici parce qu'elle
       * change le classement entre un move physique et un move spécial.
       */
      if (contextual !== null) {
        if (contextual.type !== null) {
          const context = el("div", "mt-context", "move-tooltip-type-change");
          context.textContent = config.translate("moveContext.becomesType", {
            type: getTypeName(contextual.type, config.getLanguage()),
          });
          main.append(context);
        }
        if (contextual.burnHalvesDamage) {
          const context = el("div", "mt-context");
          context.textContent = config.translate("moveContext.burnHalves");
          main.append(context);
        }
      }

      // Right column — the pattern grid fills the space the text column leaves empty (layout B,
      // human 2026-08-03), so it costs no vertical band of its own; its name sits right under it.
      const patternKey = PATTERN_TRANSLATION_KEY[move.targeting.kind];
      const patternName = patternKey ? config.translate(patternKey) : move.targeting.kind;
      const range = rangeLabel(move);
      const gridColumn = el("div", "mt-gridcol");
      gridColumn.append(
        renderGrid(buildPatternPreview(move.targeting, selfPreviewRadius(move)), moveIntent(move)),
      );
      const patternLabel = el("span", "mt-pattern-name");
      patternLabel.textContent = patternName;
      gridColumn.append(patternLabel);
      if (range) {
        const rangeLine = el("span", "mt-pattern-range");
        rangeLine.textContent = config.translate("move.range", { value: range });
        gridColumn.append(rangeLine);
      }

      const body = el("div", "mt-body");
      body.append(main, gridColumn);
      root.append(body);

      // Secondary effect (plan 178): the confirm-phase forecast already showed it, but only AFTER
      // committing to a move and clicking a target — so it was invisible while choosing.
      if (view.effectChip) {
        const effect = el("div", "mt-line mt-effect", "move-tooltip-effect");
        effect.append(createChip(view.effectChip, "mt"));
        root.append(effect);
      }

      for (const line of [...effectLines(move, config), ...tagLines(move, config, blockReason)]) {
        const node = el("div", "mt-line");
        node.textContent = line;
        root.append(node);
      }

      if (blockReason) {
        const blocked = el("div", "mt-line mt-blocked");
        blocked.textContent = config.translate(BLOCK_REASON_KEY[blockReason]);
        root.append(blocked);
      }

      root.hidden = false;
    },
    hide: () => {
      root.hidden = true;
      root.replaceChildren();
    },
  };
}
