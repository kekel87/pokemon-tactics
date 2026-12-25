import type { AuraKind } from "../enums/aura-kind";
import type { ConditionKind } from "../enums/condition-kind";
import type { DefensiveKind } from "../enums/defensive-kind";
import type { EffectKind } from "../enums/effect-kind";
import type { EffectTarget } from "../enums/effect-target";
import type { EntryHazardKind } from "../enums/entry-hazard-kind";
import type { FieldGlobalKind } from "../enums/field-global-kind";
import type { FieldTerrain } from "../enums/field-terrain";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { StatusType } from "../enums/status-type";
import type { Weather } from "../enums/weather";

export type Effect =
  | {
      kind: typeof EffectKind.Damage;
      hits?: number | { min: number; max: number };
      /** Per-hit base power for escalating multi-hit moves (triple-axel: [20, 40, 60]). Length = hit count. */
      escalatingHitPower?: number[];
      /** Share of the damage every hit after the first one deals (Amour Filial). */
      laterHitShare?: number;
      /** Multi-hit driven by the user's team: one hit per healthy ally, power from each ally's base Attack (beat-up). */
      teamBeatUp?: boolean;
      /** Chance (0-100) that the move strikes with twice its power (fickle-beam). */
      doublePowerChance?: number;
      /** One draw for the whole move gives its power (magnitude). `move.power` stands for its usual one. */
      drawnPower?: "magnitude";
      /** Only deal damage when the predicate holds (pollen-puff: target_is_enemy). */
      appliesIf?: ConditionKind;
    }
  | {
      kind: typeof EffectKind.Status;
      status: StatusType;
      chance: number;
      damagePerTurn?: number;
      /**
       * Position-linked trap (Trapped only): roots the target with remainingTurns -1 while the
       * caster stays adjacent — released when the caster faints or moves away (mean-look, block).
       * Mirrors the Magnépik (magnet-pull) ability state. Mutually exclusive with damagePerTurn.
       */
      positionLinked?: boolean;
      /** The position-linked trap holds as long as the caster stays within this many tiles, not just beside. */
      linkRadius?: number;
      /** Trapped only: what the trap takes from its target at the end of each of its turns (Octoprise). */
      dropsPerTurn?: { stat: StatName; stages: number }[];
      /**
       * Lasts exactly this many ends of the target's turns, instead of the status' own duration.
       * -1: until it faints (Ultime Bastion).
       */
      turns?: number;
      target?: typeof EffectTarget.Self;
      /** Only apply this effect when the predicate holds (alluring-voice, burning-jealousy). */
      appliesIf?: ConditionKind;
    }
  | {
      kind: typeof EffectKind.Status;
      statuses: [StatusType, ...StatusType[]];
      chance: number;
      target?: typeof EffectTarget.Self;
    }
  | {
      kind: typeof EffectKind.StatChange;
      stat: StatName;
      stages: number;
      /** Croissance: other stages under that weather. Folded into `stages` by `withWeatherStages`. */
      stagesInWeather?: Partial<Record<Weather, number>>;
      target: EffectTarget;
      chance?: number;
      chanceGroup?: number;
      /**
       * When set, ignore `target` and apply to every living ally (same playerId, including the
       * caster) within this Manhattan radius of the caster — auto-centred AoE buff (howl,
       * magnetic-flux). Mirrors `HealTarget.radius` (life-dew).
       */
      radius?: number;
      /**
       * With `radius`: only affect recipients whose effective ability id is in this list
       * (magnetic-flux: Plus/Minus). No effect on anyone otherwise.
       */
      abilityGate?: string[];
      /** Only affect mons of this type, whatever their team (flower-shield). */
      typeGate?: PokemonType;
      /** With `typeGate`: skip airborne mons (rototiller). */
      groundedOnly?: boolean;
      /** Only affect targets for which the predicate holds (captivate). */
      appliesIf?: ConditionKind;
    }
  | {
      kind: typeof EffectKind.Defensive;
      defenseKind: DefensiveKind;
      /** Manhattan radius around the caster the defense also covers (Garde Large) — drives the preview. */
      radius?: number;
    }
  | {
      kind: typeof EffectKind.Knockback;
      distance: number;
    }
  | {
      kind: typeof EffectKind.HealSelf;
      percent: number;
      /** What it becomes under a weather (Synthèse, Amass'Sable). */
      percentInWeather?: Partial<Record<Weather, number>>;
    }
  | {
      kind: typeof EffectKind.Recoil;
      fraction: number;
      /** When true, recoil = ⌊maxHp × fraction⌋ (Métalaser / steel-beam), not a fraction of damage dealt. */
      ofMaxHp?: boolean;
      /** The cost in max HP is only paid once somebody was hurt (Herblast); Métalaser pays even on a miss. */
      onlyOnHit?: boolean;
    }
  | { kind: typeof EffectKind.Drain; fraction: number }
  | { kind: typeof EffectKind.SetWeather; weather: Weather; turns: number }
  | { kind: typeof EffectKind.TransferStatStages }
  | { kind: typeof EffectKind.StealStatBoosts }
  | { kind: typeof EffectKind.PostAura; aura: AuraKind }
  | { kind: typeof EffectKind.PostSubstitute }
  | { kind: typeof EffectKind.Disable }
  | { kind: typeof EffectKind.Encore }
  | {
      kind: typeof EffectKind.HealTarget;
      percent: number;
      /** Vibra Soin: another share when the user has that talent (Méga Blaster). */
      percentWithAbility?: { abilityId: string; percent: number };
      /** Soin Floral: another share for a target standing on that field terrain. */
      percentOnFieldTerrain?: { terrain: FieldTerrain; percent: number };
      /** Only heal when the predicate holds (pollen-puff: target_is_ally). */
      appliesIf?: ConditionKind;
      /** When set, heal all living allies within this Manhattan radius of the caster (life-dew). */
      radius?: number;
    }
  | { kind: typeof EffectKind.CureTeamStatus; radius: number }
  | { kind: typeof EffectKind.WakeTarget }
  | {
      kind: typeof EffectKind.CureTargetStatus;
      /** This ailment alone (Aria de l'Écume), any major status otherwise. */
      only?: StatusType;
      /** Share of its max HP the user gets back when it did cure (Purification). */
      healsUser?: number;
    }
  | { kind: typeof EffectKind.HealByTargetStat; stat: StatName }
  | { kind: typeof EffectKind.PostHealOverTime; status: StatusType }
  | { kind: typeof EffectKind.PostWish; percent: number }
  | { kind: typeof EffectKind.PostFieldTerrain; terrain: FieldTerrain }
  | { kind: typeof EffectKind.PostDistortion }
  | { kind: typeof EffectKind.PostEntryHazard; hazardKind: EntryHazardKind }
  | { kind: typeof EffectKind.RemoveEntryHazards; radius: number }
  | { kind: typeof EffectKind.BreakFree }
  | { kind: typeof EffectKind.RemoveSubstitutes; radius: number }
  | { kind: typeof EffectKind.ShareTargetAbility; radius: number }
  | { kind: typeof EffectKind.PostImprison }
  | { kind: typeof EffectKind.SpiteCtTax }
  | {
      kind: typeof EffectKind.PostFutureSight;
      /** Manhattan radius of the area struck when the delayed move lands. */
      radius: number;
      /** Number of the caster's own turns before the strike lands. */
      delayTurns: number;
      /** Base power frozen at cast and used to compute damage at landing. */
      power: number;
    }
  | {
      kind: typeof EffectKind.PostPerishSong;
      /** Number of the caster's own turns before the death aura detonates. */
      turns: number;
      /** Manhattan radius of the mobile death aura centred on the caster. */
      radius: number;
    }
  | { kind: typeof EffectKind.PainSplit }
  | { kind: typeof EffectKind.Endeavor }
  | { kind: typeof EffectKind.FinalGambit }
  | { kind: typeof EffectKind.ReviveOrHeal; revivePercent: number; healPercent: number }
  | { kind: typeof EffectKind.PostDestinyBond }
  | { kind: typeof EffectKind.PostGrudge }
  | {
      kind: typeof EffectKind.RaiseCritStage;
      /** Base crit stages granted. */
      stages: number;
      /** `Self` (Puissance) or `Targets` = the resolved ally (Cri Draconique). */
      target: EffectTarget;
      /** Cri Draconique: +1 extra stage when the buffed ally's effective type includes Dragon. */
      dragonBonus?: boolean;
    }
  | { kind: typeof EffectKind.ArmGuaranteedCrit }
  | { kind: typeof EffectKind.HelpingHand; multiplier: number }
  | { kind: typeof EffectKind.RemoveItem }
  | { kind: typeof EffectKind.StealItem }
  | { kind: typeof EffectKind.SwapItems }
  | { kind: typeof EffectKind.FlingItem }
  | { kind: typeof EffectKind.EatTargetBerry }
  | { kind: typeof EffectKind.BurnTargetItem }
  | { kind: typeof EffectKind.RecycleItem }
  | { kind: typeof EffectKind.ConvertSelfType }
  | { kind: typeof EffectKind.ConvertResistType }
  | { kind: typeof EffectKind.CopyTargetType }
  | { kind: typeof EffectKind.SoakType; pureType: PokemonType }
  | { kind: typeof EffectKind.AddType; addedType: PokemonType }
  | { kind: typeof EffectKind.RemoveType; removedType: PokemonType }
  | { kind: typeof EffectKind.CopyMoveToSlot }
  | { kind: typeof EffectKind.PostFieldGlobal; fieldGlobalKind: FieldGlobalKind }
  | { kind: typeof EffectKind.SetTailwind }
  | {
      kind: typeof EffectKind.ResetStatStages;
      /** Which mon(s) the reset applies to. `Self` is unused; `Targets` = the resolved target(s). */
      target: EffectTarget;
      /**
       * When set, reset every living mon inside the Manhattan diamond of this radius centred on the
       * caster (Buée Noire) — team-agnostic, caster included, ignoring the Substitute. When absent,
       * reset the resolved target only (Bain de Smog), which the Substitute blocks.
       */
      area?: { radius: number };
    }
  | { kind: typeof EffectKind.CopyStatStages }
  | { kind: typeof EffectKind.InvertStatStages }
  | { kind: typeof EffectKind.SwapStatStages; stats: StatName[] }
  | { kind: typeof EffectKind.SwapRawSpeed }
  | { kind: typeof EffectKind.PhazeToSpawn }
  | {
      kind: typeof EffectKind.HalveTargetHp;
      /** Halves what is left once more, that many times in all (Amour Filial). */
      hits?: number;
    }
  | { kind: typeof EffectKind.SmackDown }
  | { kind: typeof EffectKind.ClearFieldTerrain }
  | { kind: typeof EffectKind.BlowAwayAuras; radius: number }
  | { kind: typeof EffectKind.SetAbility; abilityId: string }
  | {
      kind: typeof EffectKind.SuppressAbility;
      /** Sanction Suprême: only on a target that has acted since the user's last action. */
      ifTargetActed?: boolean;
    }
  | { kind: typeof EffectKind.CopyAbility }
  | { kind: typeof EffectKind.SwapAbility }
  | {
      kind: typeof EffectKind.Curse;
      /** Ghost branch: fraction of the caster's max HP sacrificed (0.5). */
      hpCostFraction: number;
      /** Ghost branch: fraction of the target's max HP inflicted per turn by the Cursed DoT (0.25). */
      dotFraction: number;
      /** Non-Ghost branch: self stat changes applied instead (−1 Spe / +1 Atk / +1 Def). */
      nonGhostStats: { stat: StatName; stages: number }[];
    }
  | {
      kind: typeof EffectKind.BellyDrum;
      hpCostFraction: number;
      stats: readonly StatName[];
      stages: number;
    }
  | { kind: typeof EffectKind.Yawn }
  | { kind: typeof EffectKind.RaiseRandomStat; stages: number; target: EffectTarget }
  | { kind: typeof EffectKind.Attract }
  | { kind: typeof EffectKind.MagnetRise; turns: number }
  | {
      kind: typeof EffectKind.DrawAttention;
      /** Manhattan radius of the diamond, centred on the caster, whose enemies pivot to face it. */
      radius: number;
    }
  | { kind: typeof EffectKind.ActAfterUser }
  | { kind: typeof EffectKind.SwapAllyPositions }
  | { kind: typeof EffectKind.Transform }
  | { kind: typeof EffectKind.Stockpile }
  | { kind: typeof EffectKind.SwallowHeal }
  | { kind: typeof EffectKind.ConsumeStockpile }
  | { kind: typeof EffectKind.VenomDrench }
  | { kind: typeof EffectKind.GuardSplit }
  | { kind: typeof EffectKind.PowerSplit }
  | { kind: typeof EffectKind.ReduceWeight; kilograms: number }
  | { kind: typeof EffectKind.SwapOwnAttackDefense }
  | { kind: typeof EffectKind.EatOwnBerry }
  | { kind: typeof EffectKind.EverybodyEatsBerry }
  | { kind: typeof EffectKind.SwapAuras }
  | { kind: typeof EffectKind.BreakProtection }
  /** Teammates of the target within `radius` lose `fraction` of their max HP (Rebondifeu). */
  | { kind: typeof EffectKind.SplashDamage; fraction: number; radius: number }
  | { kind: typeof EffectKind.TransferStatus }
  | { kind: typeof EffectKind.ImposeAbility }
  | { kind: typeof EffectKind.ConvertToTerrainType }
  | { kind: typeof EffectKind.Present }
  | { kind: typeof EffectKind.ActLast }
  | { kind: typeof EffectKind.GiveSubstitute }
  | { kind: typeof EffectKind.MarkDefenseCurl }
  | { kind: typeof EffectKind.MarkMinimize }
  | { kind: typeof EffectKind.MutualTrap }
  | { kind: typeof EffectKind.MarkLastStand };
