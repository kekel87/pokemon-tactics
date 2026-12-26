import type {
  DynamicPowerSpec,
  Effect,
  MoveFlags,
  SemiInvulnerableState as SemiInvulnerableStateType,
  TargetingPattern,
  Weather as WeatherType,
} from "@pokemon-tactic/core";
import {
  AttackStatSource,
  AuraKind,
  CallMoveSourceKind,
  ChargeReaction,
  ConditionKind,
  CT_SLOWEST_MOVE,
  DefensiveKind,
  DynamicPowerKind,
  EffectKind,
  EffectTarget,
  EffectTier,
  EntryHazardKind,
  FieldGlobalKind,
  FieldTerrain,
  FieldTerrainBonusWho,
  HeldItemTypeSource,
  PokemonType,
  SemiInvulnerableState,
  StatName,
  StatusType,
  TargetingKind,
  Weather,
  WIDE_GUARD_ALLY_RADIUS,
} from "@pokemon-tactic/core";

export interface TacticalOverride {
  targeting: TargetingPattern;
  effects: Effect[];
  attackStatSource?: AttackStatSource;
  recharge?: boolean;
  isExplosion?: boolean;
  stoppedByDamp?: boolean;
  selfKo?: boolean;
  selfKoOnConnect?: boolean;
  effectTier?: EffectTier;
  ctCost?: number;
  alwaysCrit?: boolean;
  ignoresDefensiveStages?: boolean;
  flags?: Partial<MoveFlags>;
  bypassAccuracy?: boolean;
  bypassProtect?: boolean;
  weatherSetter?: { type: WeatherType; turns: number };
  weatherBoostedType?: boolean;
  twoTurnCharge?: boolean;
  chargeSkippedIn?: WeatherType;
  semiInvulnerableState?: SemiInvulnerableStateType;
  disabledUnderGravity?: boolean;
  chargeEffects?: Effect[];
  targetsAlly?: boolean;
  targetsAllyOrSelf?: boolean;
  splitsHits?: boolean;
  targetsFaintedAlly?: boolean;
  dynamicPower?: DynamicPowerSpec;
  ignoresBurnAttackDrop?: boolean;
  hitsPhysicalDefense?: boolean;
  ignoresAbilities?: boolean;
  physicalIfStronger?: boolean;
  picksBestCategory?: boolean;
  typeEffectivenessOverride?: { against: PokemonType; multiplier: number };
  secondType?: PokemonType;
  hitsAirborne?: boolean;
  perHitAccuracy?: boolean;
  crashOnMiss?: { fraction: number };
  requiresAsleep?: boolean;
  requiresAllOtherMovesUsed?: boolean;
  requiresTargetAsleep?: boolean;
  requiresUserType?: PokemonType;
  requiresSharedType?: boolean;
  requiresWeather?: WeatherType;
  requiresSpecies?: string;
  turnsUserForm?: boolean;
  requiresHeldBerry?: boolean;
  fieldTerrainPowerBonus?: {
    who: FieldTerrainBonusWho;
    terrain: FieldTerrain;
    multiplier: number;
  };
  dashRangeBonusOnFieldTerrain?: { terrain: FieldTerrain; bonus: number };
  fieldTerrainTargetingOverride?: { terrain: FieldTerrain; targeting: TargetingPattern };
  fieldTerrainBoostedType?: boolean;
  naturePowerMorph?: boolean;
  knockOffBoost?: boolean;
  superEffectiveMultiplier?: number;
  sheerForceBoost?: boolean;
  typeFromHeldItem?: HeldItemTypeSource;
  typeFromUser?: boolean;
  typeByUserForm?: Readonly<Record<string, PokemonType>>;
  requiresEatenBerry?: boolean;
  requiresFlingableItem?: boolean;
  callMove?: CallMoveSourceKind;
  isOhko?: boolean;
  ohkoIceAccuracyRule?: boolean;
  ohkoIceImmunity?: boolean;
  lockIn?: { minTurns: number; maxTurns: number; confuseOnEnd: boolean };
  uproarAura?: boolean;
  firstActionOnly?: boolean;
  failsUnlessTargetAggressive?: boolean;
  /** Takes as many HP as the user has levels (Frappe Atlas, Ombre Nocturne). */
  damageFromLevel?: boolean;
  /** Fizzles on a target that holds nothing (Esprit Frappeur). */
  requiresTargetItem?: boolean;
  /** Fizzles on a target standing on no field terrain (Métalliroue). */
  requiresTargetFieldTerrain?: boolean;
  /** Stat raised for each foe the move knocks out (Dard Mortel). */
  boostOnKo?: { stat: StatName; stages: number };
  failsWithoutStockpile?: boolean;
  chargeReaction?: ChargeReaction;
  cannotKo?: boolean;
  respectsTypeImmunity?: boolean;
  pursuitBackstab?: boolean;
  targetingByCasterType?: { whenType: PokemonType; targeting: TargetingPattern };
}

/**
 * Attack, Defense, Sp. Atk, Sp. Def and Speed +1 to the user on one shared `chance` roll (all or none),
 * as Pouvoir Antique and Vent Argenté do.
 */
function allStatsUpOnSharedRoll(chance: number): Effect[] {
  return [
    StatName.Attack,
    StatName.Defense,
    StatName.SpAttack,
    StatName.SpDefense,
    StatName.Speed,
  ].map((stat) => ({
    kind: EffectKind.StatChange,
    stat,
    stages: 1,
    target: EffectTarget.Self,
    chance,
    chanceGroup: 1,
  }));
}

/** Synthèse, Rayon Lune, Aurore: more in the sun, less under any other weather. */
const SOLAR_HEAL: Partial<Record<Weather, number>> = {
  [Weather.Sun]: 2 / 3,
  [Weather.Rain]: 1 / 4,
  [Weather.Sandstorm]: 1 / 4,
  [Weather.Snow]: 1 / 4,
};

export const tacticalOverrides: Record<string, TacticalOverride> = {
  // Power conditionnel — plan 109 (moteur dynamicPower)
  facade: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SelfStatusDouble },
    ignoresBurnAttackDrop: true,
  },
  hex: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetStatusDouble },
  },
  venoshock: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetPoisonedDouble },
  },
  acrobatics: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.NoHeldItemDouble },
  },
  "stored-power": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.StoredPower },
  },
  "electro-ball": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SpeedRatio },
  },
  "gyro-ball": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SpeedRatioInverse },
  },
  flail: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.LowHpSelf },
  },
  reversal: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.LowHpSelf },
  },
  brine: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetHpHalfDouble },
  },
  "hard-press": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetHpScaled },
  },
  "water-spout": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SelfHpScaled },
  },
  // Power conditionnel — plan 111 (poids)
  "low-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetWeight },
  },
  "grass-knot": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetWeight },
  },
  "heavy-slam": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.WeightRatio },
  },
  "heat-crash": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.WeightRatio },
  },
  // Power conditionnel — familles restantes (hors-pool signatures)
  "last-respects": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.AllyFaintCountScaled },
  },
  "fishious-rend": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetIdleSinceLastAction },
  },
  "bolt-beak": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetIdleSinceLastAction },
  },
  // Dégâts conditionnels — plan 115 (B3, horloge d'actions)
  avalanche: {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.DamagedByEnemySinceLastAction },
  },
  revenge: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.DamagedByEnemySinceLastAction },
  },
  assurance: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetDamagedSinceLastAction },
  },
  "alluring-voice": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Confused,
        chance: 100,
        appliesIf: ConditionKind.TargetBoostedRecently,
      },
    ],
  },
  "burning-jealousy": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Burned,
        chance: 100,
        appliesIf: ConditionKind.TargetBoostedRecently,
      },
    ],
  },
  "echoed-voice": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.EchoCrescendo },
  },
  round: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TeamPreviousMoveDouble },
  },
  "rage-fist": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TimesHitScaled },
  },
  retaliate: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.AllyFaintedSinceLastAction },
  },
  "stomping-tantrum": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.PreviousMoveFailedDouble },
  },
  snore: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
    requiresAsleep: true,
  },
  "last-resort": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    requiresAllOtherMovesUsed: true,
  },
  charge: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.Status,
        status: StatusType.Charged,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
  "beat-up": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, teamBeatUp: true }],
  },
  "grass-pledge": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: {
      kind: DynamicPowerKind.AfterTeamPartnerMove,
      maxPower: 150,
      partnerMoveIds: ["fire-pledge", "water-pledge"],
    },
  },
  "fire-pledge": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: {
      kind: DynamicPowerKind.AfterTeamPartnerMove,
      maxPower: 150,
      partnerMoveIds: ["grass-pledge", "water-pledge"],
    },
  },
  "water-pledge": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: {
      kind: DynamicPowerKind.AfterTeamPartnerMove,
      maxPower: 150,
      partnerMoveIds: ["grass-pledge", "fire-pledge"],
    },
  },
  "u-turn": {
    targeting: {
      kind: TargetingKind.HitAndRun,
      hitRange: { min: 1, max: 1 },
      retreatRange: { min: 1, max: 4 },
    },
    effects: [{ kind: EffectKind.Damage }],
  },
  "volt-switch": {
    targeting: {
      kind: TargetingKind.HitAndRun,
      hitRange: { min: 1, max: 2 },
      retreatRange: { min: 1, max: 4 },
    },
    effects: [{ kind: EffectKind.Damage }],
    flags: { contact: false },
  },
  "flip-turn": {
    targeting: {
      kind: TargetingKind.HitAndRun,
      hitRange: { min: 1, max: 1 },
      retreatRange: { min: 1, max: 4 },
    },
    effects: [{ kind: EffectKind.Damage }],
  },
  "razor-leaf": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "sleep-powder": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Status, status: StatusType.Asleep, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "leech-seed": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.Status,
        status: StatusType.Seeded,
        chance: 100,
      },
    ],
  },
  "sludge-bomb": {
    targeting: { kind: TargetingKind.Blast, range: { min: 2, max: 4 }, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 30 },
    ],
  },
  ember: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  scratch: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  smokescreen: {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "dragon-breath": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  "water-gun": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  tackle: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  withdraw: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  "bubble-beam": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  gust: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "quick-attack": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "sand-attack": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "wing-attack": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },

  thunderbolt: {
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 10 },
    ],
  },
  "thunder-wave": {
    respectsTypeImmunity: true,
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "double-team": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Evasion, stages: 1, target: EffectTarget.Self },
    ],
  },
  "volt-tackle": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Recoil, fraction: 1 / 3 },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 10 },
    ],
  },

  "karate-chop": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "seismic-toss": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    damageFromLevel: true,
  },
  "bulk-up": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  "rock-smash": {
    targeting: { kind: TargetingKind.Cross, size: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
  },

  psybeam: {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 10 },
    ],
  },
  confusion: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 10 },
    ],
  },
  kinesis: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "calm-mind": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },

  lick: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  hypnosis: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Asleep, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "night-shade": {
    targeting: { kind: TargetingKind.Cross, size: 3 },
    effects: [{ kind: EffectKind.Damage }],
    damageFromLevel: true,
  },
  minimize: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Evasion, stages: 2, target: EffectTarget.Self },
      { kind: EffectKind.MarkMinimize },
    ],
    effectTier: EffectTier.MajorBuff,
  },

  "rock-throw": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  magnitude: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage, drawnPower: "magnitude" }],
  },
  "defense-curl": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
      // Doubles Roulade / Ball'Glace power for the rest of the battle (canon Defense Curl).
      { kind: EffectKind.MarkDefenseCurl },
    ],
  },
  rollout: {
    // Snowball : base 2, +1 par cast consécutif (cap 5) via resolveEffectiveMove ; puissance
    // 30 → 480 (×2/cast) via DynamicPowerKind.RolloutStreak. Streak suivi par lanceur (rolloutStreak).
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.RolloutStreak },
  },

  bite: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  flamethrower: {
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  agility: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "flame-wheel": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },

  pound: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  sing: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Asleep, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "body-slam": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  stockpile: {
    // Stockage (plan 162): +1 palier (cap 3), Déf + Déf.Spé +1 chacun. Paliers dépensés par Relâche/Avale.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Stockpile }],
    effectTier: EffectTier.DoubleBuff,
  },
  "spit-up": {
    // Relâche (plan 162): dégâts spé = 100 × paliers de Stockage, puis consomme les paliers.
    // Portée r3 (projectile d'énergie stockée, retour humain) — pas r1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.ConsumeStockpile }],
    dynamicPower: { kind: DynamicPowerKind.StockpileLayers },
    failsWithoutStockpile: true,
  },
  swallow: {
    // Avale (plan 162): soin 25/50/100 % selon paliers de Stockage, puis consomme les paliers.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SwallowHeal }, { kind: EffectKind.ConsumeStockpile }],
    failsWithoutStockpile: true,
  },
  "upper-hand": {
    // Prio-Parade (plan 162): fraîcheur d'action (comme Coup Bas, priorité canon abandonnée) + flinch.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 100 },
    ],
    failsUnlessTargetAggressive: true,
  },
  "venom-drench": {
    // Piège de Venin (plan 162): baisse Atq/Atq.Spé/Vit de la cible SI empoisonnée, échoue sinon.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.VenomDrench }],
    effectTier: EffectTier.MajorBuff,
  },
  moonlight: {
    // Rayon Lune (plan 162): soin météo-dépendant (résolu dans handle-heal-self par l'id du move).
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5, percentInWeather: SOLAR_HEAL }],
  },
  "morning-sun": {
    // Aurore (plan 162): soin météo-dépendant (résolu dans handle-heal-self par l'id du move).
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5, percentInWeather: SOLAR_HEAL }],
  },
  "guard-split": {
    // Partage Garde (plan 162): moyenne Déf+Déf.Spé effectives lanceur↔cible (override brut). Clone bloque.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.GuardSplit }],
  },
  "steel-beam": {
    // Métalaser (plan 162): dégâts + recul 50 % des PV MAX du lanceur (peut l'auto-K.O.).
    // Ligne 3, comme Luminocanon (rayon d'acier concentré, retour humain).
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Recoil, fraction: 0.5, ofMaxHp: true },
    ],
  },
  hail: {
    // Grêle (plan 162): pose la Neige 5 tours (clone snowscape ; notre Neige ne fait pas de dégâts).
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SetWeather, weather: Weather.Snow, turns: 5 }],
  },

  "aurora-beam": {
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  blizzard: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Frozen, chance: 10 },
    ],
  },
  headbutt: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "icy-wind": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },

  protect: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.Protect }],
    effectTier: EffectTier.Reactive,
  },
  detect: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.Detect }],
    effectTier: EffectTier.Reactive,
  },
  "wide-guard": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.Defensive,
        defenseKind: DefensiveKind.WideGuard,
        radius: WIDE_GUARD_ALLY_RADIUS,
      },
    ],
    effectTier: EffectTier.Reactive,
  },
  "quick-guard": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.QuickGuard }],
    effectTier: EffectTier.Reactive,
  },
  counter: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.Counter }],
    effectTier: EffectTier.Reactive,
  },
  "mirror-coat": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.MirrorCoat }],
    effectTier: EffectTier.Reactive,
  },
  "metal-burst": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.MetalBurst }],
    effectTier: EffectTier.Reactive,
  },
  endure: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.Endure }],
    effectTier: EffectTier.Reactive,
  },
  toxic: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.BadlyPoisoned, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  supersonic: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Confused, chance: 100 }],
  },
  "swords-dance": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "iron-defense": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  growl: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  // Hurlement — phazing cone (sound). The shout radiates and blows every enemy caught in the cone
  // back to its own spawn zone via EffectKind.PhazeToSpawn (see handle-phaze.ts). Same phazing
  // family as Cyclone (whirlwind) and Projection (circle-throw).
  roar: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.PhazeToSpawn }],
  },
  flash: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  acid: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  earthquake: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "mega-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  slash: {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "poison-sting": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 30 },
    ],
  },
  "hyper-beam": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "double-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "fury-swipes": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "dragon-tail": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Knockback, distance: 1 }],
  },
  // Phazing family — no bench, so the canon "force switch-out" ejects each enemy back to its own
  // spawn zone (reuses ejectToSpawn, the forced-teleport reinterpretation from Bouton Fuite/Carton
  // Rouge). Cyclone = a whirlwind that sweeps every adjacent enemy; Hurlement = a shout radiating in
  // a cone; Projection = a melee throw that damages then ejects. Stat stages/volatiles are kept.
  whirlwind: {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.PhazeToSpawn }],
  },
  "circle-throw": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.PhazeToSpawn }],
  },
  wrap: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        damagePerTurn: 0.125,
      },
    ],
  },

  // --- Trapping family (mirror wrap/Ligotage) ---
  // Partial traps: damage + Trapped 4-5 turns + 1/8 HP chip; the target cannot reposition but
  // may still attack. Contact move range 1, ranged elemental traps reach 2.
  bind: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  "fire-spin": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  whirlpool: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  "sand-tomb": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  // Pure traps: position-linked root (no damage). The caster must stay adjacent to hold the
  // target — released when the caster faints or moves away. Range 1 so adjacency is meaningful.
  block: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, positionLinked: true },
    ],
    effectTier: EffectTier.MajorStatus,
  },
  "mean-look": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, positionLinked: true },
    ],
    effectTier: EffectTier.MajorStatus,
  },

  // --- Batch A moves ---

  "petal-blizzard": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  synthesis: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5, percentInWeather: SOLAR_HEAL }],
  },
  growth: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        stagesInWeather: { [Weather.Sun]: 2 },
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        stagesInWeather: { [Weather.Sun]: 2 },
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },

  "fire-blast": {
    targeting: { kind: TargetingKind.Blast, range: { min: 3, max: 3 }, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  "flare-blitz": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
      { kind: EffectKind.Recoil, fraction: 1 / 3 },
    ],
  },
  "lava-plume": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
  },

  "dragon-claw": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    flags: { slicing: true },
  },
  "dragon-dance": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.DoubleBuff,
  },

  "air-slash": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },

  surf: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "hydro-pump": {
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [{ kind: EffectKind.Damage }],
  },
  waterfall: {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  "aqua-tail": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },

  "ice-beam": {
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Frozen, chance: 10 },
    ],
  },

  thunder: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  "iron-tail": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 30,
      },
    ],
  },
  "charge-beam": {
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
        chance: 70,
      },
    ],
  },

  psychic: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  recover: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5 }],
  },
  rest: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.HealSelf, percent: 1.0 },
      {
        kind: EffectKind.Status,
        status: StatusType.Asleep,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
  // B2 — Healing (plan 116)
  "soft-boiled": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5 }],
  },
  "slack-off": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5 }],
  },
  ingrain: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostHealOverTime, status: StatusType.Ingrain }],
  },
  "aqua-ring": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostHealOverTime, status: StatusType.AquaRing }],
  },
  "heal-pulse": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      {
        kind: EffectKind.HealTarget,
        percent: 0.5,
        percentWithAbility: { abilityId: "mega-launcher", percent: 0.75 },
      },
    ],
  },
  "life-dew": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealTarget, percent: 0.25, radius: 2 }],
  },
  wish: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.PostWish, percent: 0.5 }],
    targetsAllyOrSelf: true,
  },
  aromatherapy: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.CureTeamStatus, radius: 2 }],
  },
  "strength-sap": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.HealByTargetStat, stat: StatName.Attack },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "dream-eater": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
    requiresTargetAsleep: true,
  },
  "pollen-puff": {
    targeting: { kind: TargetingKind.Blast, range: { min: 1, max: 4 }, radius: 1 },
    effects: [
      { kind: EffectKind.Damage, appliesIf: ConditionKind.TargetIsEnemy },
      { kind: EffectKind.HealTarget, percent: 0.5, appliesIf: ConditionKind.TargetIsAlly },
    ],
  },
  amnesia: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 2,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },

  "dynamic-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 100 },
    ],
  },
  "close-combat": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
  },
  "brick-break": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },

  "shadow-ball": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 20,
      },
    ],
  },
  crunch: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 20,
      },
    ],
  },

  // Lock-in multi-turn — plan 149. Verrou 2-3 tours forcés puis Confusion (self). Le verrou +
  // l'expiration → confusion sont gérés par battle/lock-in.ts (l'effet Confused n'est PLUS immédiat).
  outrage: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    lockIn: { minTurns: 2, maxTurns: 3, confuseOnEnd: true },
  },
  thrash: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    lockIn: { minTurns: 2, maxTurns: 3, confuseOnEnd: true },
  },
  "petal-dance": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    lockIn: { minTurns: 2, maxTurns: 3, confuseOnEnd: true },
  },
  "raging-fury": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    lockIn: { minTurns: 2, maxTurns: 3, confuseOnEnd: true },
  },
  // Brouhaha : onde sonore en cône (directeur créatif) + verrou 3 tours SANS confusion + aura
  // anti-sommeil mobile r3 (battle/uproar-aura.ts).
  uproar: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    lockIn: { minTurns: 3, maxTurns: 3, confuseOnEnd: false },
    uproarAura: true,
  },
  // Ball'Glace : clone Glace de Roulade (snowball volontaire, réutilise DynamicPowerKind.RolloutStreak).
  "ice-ball": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.RolloutStreak },
  },

  "extreme-speed": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 5 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "acid-armor": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },

  // Batch B moves
  "cross-chop": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "rock-slide": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  "confuse-ray": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Confused, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "energy-ball": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  bonemerang: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "blaze-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  "thunder-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 10 },
    ],
  },
  "ice-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Frozen, chance: 10 },
    ],
  },
  "fire-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  "double-edge": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 3 }],
  },

  // Batch C moves
  "will-o-wisp": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Burned, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "nasty-plot": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 2,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "sludge-wave": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 10 },
    ],
  },
  "flash-cannon": {
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  discharge: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  screech: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  "icicle-spear": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "lovely-kiss": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Asleep, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
    flags: { contact: true },
  },
  crabhammer: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "self-destruct": {
    // Self-KO AoE; the user always faints (handled engine-side via isExplosion), so no Recoil effect.
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
    isExplosion: true,
  },
  "tri-attack": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        statuses: [StatusType.Paralyzed, StatusType.Burned, StatusType.Frozen],
        chance: 20,
      },
    ],
  },
  "lock-on": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      {
        kind: EffectKind.Status,
        status: StatusType.LockedOn,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
  moonblast: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  "ancient-power": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, ...allStatsUpOnSharedRoll(10)],
  },
  "shell-smash": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 2, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 2,
        target: EffectTarget.Self,
      },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 2, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },

  // Batch D moves
  "poison-fang": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.BadlyPoisoned, chance: 50 },
    ],
  },
  coil: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  glare: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "cosmic-power": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  spore: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Asleep, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "leaf-blade": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "drill-peck": {
    targeting: { kind: TargetingKind.Line, length: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  barrier: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "leech-life": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  "mega-drain": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  twineedle: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage, hits: 2 },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 36 },
    ],
  },
  "aerial-ace": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    flags: { slicing: true },
    bypassAccuracy: true,
  },
  "feather-dance": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "hyper-fang": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 10 },
    ],
  },
  "quiver-dance": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  roost: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.HealSelf, percent: 0.5 },
      {
        kind: EffectKind.Status,
        status: StatusType.Roosted,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "giga-drain": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  "focus-blast": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  "sunny-day": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SetWeather, weather: Weather.Sun, turns: 5 }],
    weatherSetter: { type: Weather.Sun, turns: 5 },
  },
  "rain-dance": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SetWeather, weather: Weather.Rain, turns: 5 }],
    weatherSetter: { type: Weather.Rain, turns: 5 },
  },
  sandstorm: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SetWeather, weather: Weather.Sandstorm, turns: 5 }],
    weatherSetter: { type: Weather.Sandstorm, turns: 5 },
  },
  snowscape: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SetWeather, weather: Weather.Snow, turns: 5 }],
    weatherSetter: { type: Weather.Snow, turns: 5 },
  },
  reflect: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostAura, aura: AuraKind.Reflect }],
  },
  "light-screen": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostAura, aura: AuraKind.LightScreen }],
  },
  mist: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostAura, aura: AuraKind.Mist }],
  },
  safeguard: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostAura, aura: AuraKind.Safeguard }],
  },
  "grassy-terrain": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldTerrain, terrain: FieldTerrain.Grassy }],
  },
  "electric-terrain": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldTerrain, terrain: FieldTerrain.Electric }],
  },
  "misty-terrain": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldTerrain, terrain: FieldTerrain.Misty }],
  },
  "psychic-terrain": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldTerrain, terrain: FieldTerrain.Psychic }],
  },
  "trick-room": {
    // Distorsion: localized as a static zone (decision 2026-06-18) — inverts CT tempo inside it.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostDistortion }],
  },
  gravity: {
    // Gravité (plan 145): zone diamant — cloue les Volants + précision ×5/3 contre une cible dedans.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldGlobal, fieldGlobalKind: FieldGlobalKind.Gravity }],
  },
  "wonder-room": {
    // Zone Étrange (plan 145): zone diamant — échange Déf ↔ Déf Spé d'un défenseur dedans.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldGlobal, fieldGlobalKind: FieldGlobalKind.WonderRoom }],
  },
  "magic-room": {
    // Zone Magique (plan 145): zone diamant — neutralise les objets tenus d'un porteur dedans.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldGlobal, fieldGlobalKind: FieldGlobalKind.MagicRoom }],
  },
  tailwind: {
    // Vent Arrière (plan 145): vent directionnel global — pick une des 4 cases cardinales adjacentes
    // (GroundTarget portée 1) → direction du vent ; les mons orientés ainsi gagnent ctGain ×1.5.
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SetTailwind }],
  },

  // Entry hazards (plan 131): aimed at a ground tile within range 4, place a single trapped tile;
  // building a minefield is a multi-turn investment. Trigger on enemy ENTRY, permanent until removed.
  spikes: {
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.PostEntryHazard, hazardKind: EntryHazardKind.Spikes }],
  },
  "stealth-rock": {
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.PostEntryHazard, hazardKind: EntryHazardKind.StealthRock }],
  },
  "toxic-spikes": {
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.PostEntryHazard, hazardKind: EntryHazardKind.ToxicSpikes }],
  },
  "sticky-web": {
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.PostEntryHazard, hazardKind: EntryHazardKind.StickyWeb }],
  },
  // Removers (plan 131). Tour Rapide = an r1 spin: damages adjacent enemies AND sweeps hazards
  // around itself (r1). Anti-Brume = a wider r2 gust that only clears hazards.
  "rapid-spin": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.RemoveEntryHazards, radius: 1 },
      { kind: EffectKind.BreakFree },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
  },
  defog: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.RemoveEntryHazards, radius: 2 },
      { kind: EffectKind.BlowAwayAuras, radius: 2 },
    ],
  },
  "weather-ball": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    weatherBoostedType: true,
  },

  // B4 — moves dependent on field terrains (plan 118)
  "grassy-glide": {
    // Dash range 2, extended to 4 when the caster starts on Grassy Terrain (decision #439).
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
    dashRangeBonusOnFieldTerrain: { terrain: FieldTerrain.Grassy, bonus: 2 },
  },
  "rising-voltage": {
    // ×2 when the TARGET stands on Electric Terrain (decision A).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    fieldTerrainPowerBonus: {
      who: FieldTerrainBonusWho.Target,
      terrain: FieldTerrain.Electric,
      multiplier: 2,
    },
  },
  "expanding-force": {
    // On Psychic Terrain (caster): Single → AoE radius 1 around the target + ×1.5 (#440, #444, #448).
    // Blast (range + radius) centers the AoE on the targeted tile, unlike Zone (caster-centered).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    fieldTerrainTargetingOverride: {
      terrain: FieldTerrain.Psychic,
      targeting: { kind: TargetingKind.Blast, range: { min: 1, max: 4 }, radius: 1 },
    },
    fieldTerrainPowerBonus: {
      who: FieldTerrainBonusWho.Caster,
      terrain: FieldTerrain.Psychic,
      multiplier: 1.5,
    },
  },
  "misty-explosion": {
    // Self-KO AoE (self-destruct model, user always faints via isExplosion); ×1.5 on Misty Terrain.
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
    isExplosion: true,
    fieldTerrainPowerBonus: {
      who: FieldTerrainBonusWho.Caster,
      terrain: FieldTerrain.Misty,
      multiplier: 1.5,
    },
  },
  "terrain-pulse": {
    // Type morph + ×2 (50 → 100) by the field terrain under the caster (decisions D, #443).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    fieldTerrainBoostedType: true,
  },
  "nature-power": {
    // Full move swap by field terrain / map tile under the caster (decision #441). Self is only a
    // placeholder — the resolved move's targeting drives everything.
    targeting: { kind: TargetingKind.Self },
    effects: [],
    naturePowerMorph: true,
  },
  "mud-bomb": {
    // Sub-deliverable (Nature Power swamp target). Standard Single + 30% Accuracy -1 secondary.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 30,
      },
    ],
  },
  "mirror-shot": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 30,
      },
    ],
  },
  "solar-beam": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeSkippedIn: Weather.Sun,
  },
  teleport: {
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 6 } },
    effects: [],
  },
  fly: {
    targeting: { kind: TargetingKind.Teleport, range: { min: 2, max: 4 }, aoeRadius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    semiInvulnerableState: SemiInvulnerableState.Flying,
  },
  dig: {
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 3 }, aoeRadius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    semiInvulnerableState: SemiInvulnerableState.Burrowing,
  },
  bounce: {
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 3 }, aoeRadius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
    twoTurnCharge: true,
    semiInvulnerableState: SemiInvulnerableState.Flying,
  },
  "phantom-force": {
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 4 }, aoeRadius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    bypassProtect: true,
    twoTurnCharge: true,
    semiInvulnerableState: SemiInvulnerableState.Vanished,
  },
  "shadow-force": {
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 4 }, aoeRadius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    bypassProtect: true,
    twoTurnCharge: true,
    semiInvulnerableState: SemiInvulnerableState.Vanished,
  },
  dive: {
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 3 }, aoeRadius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    semiInvulnerableState: SemiInvulnerableState.Diving,
  },
  "baton-pass": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.TransferStatStages }],
    targetsAlly: true,
  },
  "skull-bash": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Knockback, distance: 1 }],
    twoTurnCharge: true,
    chargeEffects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
    ],
  },
  "sky-attack": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
    twoTurnCharge: true,
  },
  "razor-wind": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
  },
  // ── Famille Priorité / timing conditionnel (plan 150) ──
  // Pas de notion de priorité dans le CT : le coût (dérivé de la puissance) ordonne déjà (Bluff léger,
  // Mitra-Poing/Carapiège lourds). Voir docs/plans/150-priority-timing-conditional.md.
  "fake-out": {
    // Bluff : usable uniquement à la 1re action du combat du lanceur ; flinch garanti.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 100 },
    ],
    firstActionOnly: true,
  },
  "first-impression": {
    // Escarmouche : ouverture puissante, 1re action du combat seulement (sans flinch).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    firstActionOnly: true,
  },
  "sucker-punch": {
    // Coup Bas : fizzle sauf si la dernière action de la cible était offensive (fraîcheur).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    failsUnlessTargetAggressive: true,
  },
  "focus-punch": {
    // Mitra-Poing : charge 2-tours sans semi-invuln ; tout dégât direct pendant la charge annule la frappe.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeReaction: ChargeReaction.Focus,
  },
  "beak-blast": {
    // Bec-Canon : charge 2-tours ; brûle les attaquants au contact pendant la charge ; frappe quand même.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeReaction: ChargeReaction.Beak,
  },
  "shell-trap": {
    // Carapiège : charge 2-tours ; armé seulement si frappé par un move physique ; Zone r1 autour du lanceur.
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeReaction: ChargeReaction.Shell,
  },
  substitute: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostSubstitute }],
    effectTier: EffectTier.Reactive,
  },
  taunt: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Taunted, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  disable: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Disable }],
    effectTier: EffectTier.MajorStatus,
  },
  encore: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Encore }],
    effectTier: EffectTier.MajorStatus,
  },
  // --- Contrôle restant (plan 132) ---
  imprison: {
    // Possessif: persistent volatile on the caster — enemies cannot use any move the caster knows.
    // MajorStatus cost: persistent, no timer, multi-target reach.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostImprison }],
    effectTier: EffectTier.MajorStatus,
  },
  "psychic-noise": {
    // Dissonance Psy: special damage + guaranteed Heal Block 2t. Sound move (reference flags
    // sound + bypasssub) → bypasses Substitute, secondary applies through it. Cone like the other
    // sound moves (Hyper Voix / Grondement / Murmure).
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.HealBlocked, chance: 100 },
    ],
  },
  spite: {
    // Dépit: PP removed (plan 128) → reinterpreted as a one-shot CT tax (tempo punishment).
    // Single 1-3 like its control siblings (Provoc / Entrave / Encore). Standard status-move cost.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.SpiteCtTax }],
  },
  // --- Famille Delayed / countdown (plan 133) ---
  "future-sight": {
    // Prescience: ground-targeted delayed strike. Locks a tile (GroundTarget range 4); 2 of the
    // caster's turns later it lands as an r1 Manhattan AoE (friendly fire included). Offense frozen
    // at cast; defence recomputed at landing. Heavy natural CT (120 BP / 10 PP → 900) = the slow
    // caster lengthens the telegraph, so the threat is fair.
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 4 }, radius: 1 },
    effects: [{ kind: EffectKind.PostFutureSight, radius: 1, delayTurns: 2, power: 120 }],
  },
  "perish-song": {
    // Requiem: self-cast, field-wide perish countdown (3 turns) on EVERY living mon, caster included.
    // Sound move (reference flags sound + bypasssub). Heavy natural CT (5 PP → 900) = a committal move.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostPerishSong, turns: 3, radius: 2 }],
  },
  "pain-split": {
    // Balance: average the caster's and target's current HP. Single 1-3, blocked by Protection.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.PainSplit }],
  },
  endeavor: {
    // Effort: set the target's HP to the caster's when higher. Melee contact, blocked by Protection.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Endeavor }],
  },
  "helping-hand": {
    // Coup d'Main: buff an adjacent ally's next offensive move ×1.5 (consumed at end of its turn).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.HelpingHand, multiplier: 1.5 }],
    targetsAlly: true,
  },
  // --- Misc Batch A : manipulation de coups critiques (plan 151) ---
  "focus-energy": {
    // Puissance: buff self, crans de crit +2 (persistant jusqu'au KO).
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.RaiseCritStage, stages: 2, target: EffectTarget.Self }],
    effectTier: EffectTier.MajorBuff,
  },
  "laser-focus": {
    // Affilage: buff self, prochain coup offensif = crit garanti (one-shot). Hors-pool Gen 1.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.ArmGuaranteedCrit }],
    effectTier: EffectTier.MajorBuff,
  },
  "dragon-cheer": {
    // Cri Draconique: allié r1, crans de crit +1 (+2 si l'allié est de type Dragon). Hors-pool Gen 1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      {
        kind: EffectKind.RaiseCritStage,
        stages: 1,
        target: EffectTarget.Targets,
        dragonBonus: true,
      },
    ],
    targetsAlly: true,
    // Pokémon Champions makes it a sound move (Showdown, mod `champions`).
    flags: { sound: true },
  },
  "storm-throw": {
    // Yama Arashi: Combat Phys, contact mono-cible, crit toujours garanti. Hors-pool Gen 1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    alwaysCrit: true,
  },
  "darkest-lariat": {
    // Dark Lariat: Ténèbres Phys, contact mono-cible, ignore les crans défensifs cible. Hors-pool Gen 1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    ignoresDefensiveStages: true,
  },
  // --- Batch B : dégâts utilitaires (plan 152) ---
  "false-swipe": {
    // Faux-Chage: Normal Phys 40 contact, ne peut jamais mettre K.O. (cible garde ≥1 PV).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    cannotKo: true,
  },
  "super-fang": {
    // Croc Fatal: dégâts fixes = ⌊PV actuels cible / 2⌋ (min 1), sans faiblesse ni résistance. Une immunité de type et Protection l'arrêtent.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.HalveTargetHp }],
  },
  feint: {
    // Ruse: Normal Phys 30, ignore Protection/Détection (touche à travers).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassProtect: true,
  },
  "smack-down": {
    // Anti-Air: Roche Phys 50 à distance (projectiles, non-contact) + cloue un Volant au sol —
    // le rend non-volant partout (terrain/Champs/hazards/Sol) et annule Vol/Rebond en cours.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.SmackDown }],
  },
  pursuit: {
    // Poursuite: Ténèbres Phys 40, ×2 si le coup atteint le dos de la cible (fuyard rattrapé).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    pursuitBackstab: true,
  },
  "vital-throw": {
    // Corps Perdu: Combat Phys 70 contact, ne rate jamais. Priorité -1 canon sans objet (CT seul).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  // --- Famille Type manip (plan 143) : mutation runtime du type ---
  conversion: {
    // Conversion: self → type du 1er move du moveset (canon Gen 4+). Échoue si le type est déjà porté.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.ConvertSelfType }],
  },
  "conversion-2": {
    // Conversion 2: self → type aléatoire résistant au dernier move d'un ennemi adjacent.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.ConvertResistType }],
  },
  "reflect-type": {
    // Copie-Type: self copie les types effectifs de la cible r1 (override inclus).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.CopyTargetType }],
  },
  soak: {
    // Détrempage: cible ennemie r1 → Eau pur. Bloqué par le Clone (Substitut).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SoakType, pureType: PokemonType.Water }],
  },
  "burn-up": {
    // Flamme Ultime: Feu Spé 130, dégâts puis le lanceur perd son type Feu (sans type si mono-Feu).
    // Échoue wholesale si le lanceur n'est pas de type Feu (requiresUserType).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.RemoveType, removedType: PokemonType.Fire },
    ],
    requiresUserType: PokemonType.Fire,
  },
  // --- Famille Misc Batch C : manip talent (plan 153) : mutation runtime du talent ---
  "worry-seed": {
    // Soucigraine: remplace le talent de la cible ennemie r1 par Insomnie (réveille si endormie).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SetAbility, abilityId: "insomnia" }],
  },
  "gastro-acid": {
    // Suc Digestif: supprime le talent de la cible ennemie r1 pour le reste du combat.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SuppressAbility }],
  },
  "role-play": {
    // Imitation: le lanceur copie le talent effectif de la cible ennemie r1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.CopyAbility }],
  },
  "skill-swap": {
    // Échange: échange les talents lanceur ↔ cible ennemie r1 (prime au risque, comme Permucœur).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SwapAbility }],
  },
  // --- Famille Misc Batch D : buff/statut (plan 154) ---
  curse: {
    // Malédiction: double comportement selon le TYPE du lanceur (ciblage conditionnel).
    // Spectre → Single r3 ennemi : sacrifie 50% PV max + DoT 25%/tour illimité. Non-Spectre → Self :
    // −1 Vit / +1 Atq / +1 Déf (aucun coût). Base = Self ; override Ghost = Single r3 (validé playtest).
    targeting: { kind: TargetingKind.Self },
    targetingByCasterType: {
      whenType: PokemonType.Ghost,
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    },
    effects: [
      {
        kind: EffectKind.Curse,
        hpCostFraction: 0.5,
        dotFraction: 0.25,
        nonGhostStats: [
          { stat: StatName.Speed, stages: -1 },
          { stat: StatName.Attack, stages: 1 },
          { stat: StatName.Defense, stages: 1 },
        ],
      },
    ],
  },
  "belly-drum": {
    // Cognobidon: sacrifie 50% PV max, maximise l'Attaque (+6). Échoue si PV ≤ 50% ou Atq déjà +6.
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.BellyDrum, hpCostFraction: 0.5, stats: [StatName.Attack], stages: 12 },
    ],
  },
  yawn: {
    // Bâillement: la cible ennemie r1 devient somnolente ; elle garde une action puis s'endort en
    // fin de tour suivant (fenêtre de répit). Échoue si déjà somnolente / statut / immunisée sommeil.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Yawn }],
  },
  acupressure: {
    // Acupression: +2 crans à une stat de combat aléatoire du lanceur OU d'un allié r1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    targetsAllyOrSelf: true,
    effects: [{ kind: EffectKind.RaiseRandomStat, stages: 2, target: EffectTarget.Targets }],
  },
  attract: {
    // Attraction: infatue une cible ennemie r1 du sexe opposé (50% de ne pas agir, lien de position).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Attract }],
  },
  "magnet-rise": {
    // Vol Magnétik: le lanceur lévite 5 tours (immunité Sol + survole lave/eau/pièges). Impossible
    // sous une zone Gravité ; annulé par Gravité/Anti-Air en cours.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.MagnetRise, turns: 5 }],
    disabledUnderGravity: true,
  },
  // ── Misc Batch E : grille-problématiques (plan 155) ──
  // Redirection/priorité/switch canon réinterprétés sur la grille + CT. Tous hors-pool Gen 1
  // (0 learner), codés par complétude. Voir docs/plans/155-misc-grid-targeting.md.
  "follow-me": {
    // Par Ici: les ennemis en zone r4 pivotent pour faire face au lanceur (one-shot), exposant leur
    // dos aux alliés (back-attack ×1.15).
    targeting: { kind: TargetingKind.Zone, radius: 4 },
    effects: [{ kind: EffectKind.DrawAttention, radius: 4 }],
  },
  "rage-powder": {
    // Poudre Fureur: idem Par Ici mais move « poudre » — les ennemis Plante / Envelocape / Lunettes
    // Filtre ne pivotent pas (flag powder hérité de la référence).
    targeting: { kind: TargetingKind.Zone, radius: 4 },
    effects: [{ kind: EffectKind.DrawAttention, radius: 4 }],
  },
  "after-you": {
    // Après Vous: la cible alliée r3 passe strictement prochaine au CT (promotion non-destructive).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    targetsAlly: true,
    effects: [{ kind: EffectKind.ActAfterUser }],
  },
  "ally-switch": {
    // Interversion: le lanceur échange sa position avec un allié r3 (terrain re-déclenché aux 2 cases).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    targetsAlly: true,
    effects: [{ kind: EffectKind.SwapAllyPositions }],
  },
  // --- Content Batch G1 moves (dégâts pur physique, plan 102) ---
  "throat-chop": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.SoundBlocked, chance: 100 },
    ],
  },
  trailblaze: {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
  },
  "mega-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "brutal-swing": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "high-horsepower": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "seed-bomb": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  superpower: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: -1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
  },
  "smart-strike": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "x-scissor": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "lash-out": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SelfLoweredDouble },
  },
  "flame-charge": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
  },
  "ice-spinner": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.ClearFieldTerrain }],
  },
  "fire-fang": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 10 },
    ],
  },
  "temper-flare": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.PreviousMoveFailedDouble },
  },
  "steel-wing": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: 1,
        target: EffectTarget.Self,
        chance: 10,
      },
    ],
  },
  "supercell-slam": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    crashOnMiss: { fraction: 0.5 },
  },
  "thunder-fang": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 10 },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 10 },
    ],
  },
  peck: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "aqua-jet": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  megahorn: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "power-whip": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "ice-fang": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Frozen, chance: 10 },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 10 },
    ],
  },
  "fury-cutter": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SuccessStreakDouble, maxPower: 160 },
  },
  "hammer-arm": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: -1, target: EffectTarget.Self },
    ],
  },
  "ice-shard": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "pay-day": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  slam: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "psychic-fangs": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "metal-claw": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Self,
        chance: 10,
      },
    ],
    flags: { slicing: true },
  },
  "horn-attack": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  poltergeist: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    requiresTargetItem: true,
  },
  "bullet-punch": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "fell-stinger": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    boostOnKo: { stat: StatName.Attack, stages: 3 },
  },
  "mach-punch": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "shadow-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "vine-whip": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  cut: {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "raging-bull": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    typeByUserForm: {
      "tauros-paldea-combat": PokemonType.Fighting,
      "tauros-paldea-blaze": PokemonType.Fire,
      "tauros-paldea-aqua": PokemonType.Water,
    },
  },
  "meteor-mash": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Self,
        chance: 20,
      },
    ],
  },
  "steel-roller": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.ClearFieldTerrain }],
    requiresTargetFieldTerrain: true,
  },

  // --- Content Batch G2 moves (dégâts spécial + multi-hit, plan 103) ---
  // Spéciaux. Flags sound/bullet/pulse fournis par la reference (inutile de les
  // redéclarer ici : un override flags est désormais fusionné avec la reference, cf. load-data.ts).
  swift: {
    targeting: { kind: TargetingKind.Blast, range: { min: 1, max: 5 }, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "dragon-pulse": {
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "dazzling-gleam": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "hyper-voice": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  overheat: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "vacuum-wave": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "leaf-storm": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "aura-sphere": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "magical-leaf": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  // Jugement: a ray of light falling on one target at range. Takes the held Plate's type (Arceus's
  // form type), Normal without one (plan 260).
  judgment: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    typeFromHeldItem: HeldItemTypeSource.Plate,
  },
  "power-gem": {
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "disarming-voice": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "draco-meteor": {
    targeting: { kind: TargetingKind.Blast, range: { min: 1, max: 5 }, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "shock-wave": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },

  // Multi-hit (hits déjà supporté : double-kick/fury-swipes).
  "dual-wingbeat": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "rock-blast": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "scale-shot": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage, hits: { min: 2, max: 5 } },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
  },
  "bullet-seed": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "double-hit": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "pin-missile": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "fury-attack": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "bone-rush": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "icicle-crash": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "tail-slap": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },

  // --- Content Batch G3 moves (dégâts + secondaire statut/flinch/confusion, plan 104) ---
  // Secondaire = modèle body-slam (dégâts-first, pas d'effectTier).
  // Flags sound/wind/pulse/bullet/slicing/distance/contact + critRatio fournis par
  // la reference (ne pas les redéclarer : un override flags écrase la reference).
  // Spéciaux (14).
  "water-pulse": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 20 },
    ],
  },
  "heat-wave": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  "scorching-sands": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
  },
  "dark-pulse": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  hurricane: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 30 },
    ],
  },
  scald: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
  },
  "thunder-shock": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 10 },
    ],
  },
  "zap-cannon": {
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 100 },
    ],
  },
  inferno: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 100 },
    ],
  },
  "powder-snow": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Frozen, chance: 10 },
    ],
  },
  sludge: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 30 },
    ],
  },
  smog: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 40 },
    ],
  },
  extrasensory: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 10 },
    ],
  },
  twister: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },

  // Physiques (10).
  "zen-headbutt": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  "poison-jab": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 30 },
    ],
  },
  "iron-head": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  "gunk-shot": {
    targeting: { kind: TargetingKind.Blast, range: { min: 2, max: 4 }, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 30 },
    ],
  },
  "cross-poison": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 10 },
    ],
  },
  "dragon-rush": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Knockback, distance: 1 },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  spark: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  astonish: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  nuzzle: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 100 },
    ],
  },
  "poison-tail": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 10 },
    ],
  },

  // --- Content Batch G4 moves (dégâts + stat-drop / high-crit / recoil / drain, plan 105) ---
  // Stat-drop secondaire = modèle crunch (dégâts-first). Recoil/Drain = modèle double-edge/giga-drain.
  // High-crit : critRatio fourni par la reference → juste Damage (parité poison-tail/cross-poison G3).
  // Flags (sound/slicing/contact) fournis par la reference — non redéclarés.
  // Recoil rammers en Dash 3 (cohérence volt-tackle/flare-blitz). Martobois reste Single (coup de masse).
  "take-down": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 4 }],
  },
  "wild-charge": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 4 }],
  },
  "brave-bird": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 3 }],
  },
  "wave-crash": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 3 }],
  },
  "wood-hammer": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 3 }],
  },
  // Drain (3).
  "drain-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  absorb: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  "draining-kiss": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.75 }],
  },
  // High-crit (6) : critRatio depuis la reference, pas d'override de crit.
  "stone-edge": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "drill-run": {
    targeting: { kind: TargetingKind.Line, length: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "shadow-claw": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    flags: { slicing: true },
  },
  "air-cutter": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "psycho-cut": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "night-slash": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  // Stat-drop secondaire (22).
  bulldoze: {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "rock-tomb": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "low-sweep": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  pounce: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "mud-shot": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  electroweb: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  lunge: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "breaking-swipe": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "chilling-water": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "play-rough": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  liquidation: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 20,
      },
    ],
  },
  "razor-shell": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
  },
  "crush-claw": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
    flags: { slicing: true },
  },
  "earth-power": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  "bug-buzz": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 10,
      },
    ],
  },
  "acid-spray": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -2,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "skitter-smack": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  snarl: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "mystical-fire": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "struggle-bug": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "mud-slap": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "muddy-water": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 30,
      },
    ],
  },
  // --- Content Batch G5 moves (pure stat-change + pure statut, plan 106) ---
  "scary-face": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  charm: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  "fake-tears": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  "eerie-impulse": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  "metal-sound": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  "baby-doll-eyes": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  confide: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  tickle: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  leer: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "tail-whip": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "sweet-scent": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Evasion,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  "string-shot": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  harden: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
    ],
  },
  "work-up": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  "rock-polish": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  coaching: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    targetsAlly: true,
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: 1,
        target: EffectTarget.Targets,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  howl: {
    // Grondement: Attaque +1 au lanceur + alliés dans le diamant Manhattan r2 auto-centré
    // (réinterprétation grille du « user and adjacent allies » canon — décision plan 156).
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Self,
        radius: 2,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "magnetic-flux": {
    // Magné-Contrôle: Déf + Déf.Spé +1 au lanceur + alliés en r2 AYANT le talent Plus ou Minus.
    // Aucun Pokemon Gen 1 n'a Plus/Minus (talents Gen 3) → no-op actuel, codé par complétude
    // (décision humaine plan 156). Marchera dès l'ajout de Plus/Minus.
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: 1,
        target: EffectTarget.Self,
        radius: 2,
        abilityGate: ["plus", "minus"],
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
        radius: 2,
        abilityGate: ["plus", "minus"],
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  // ── Morphing / Imposteur (plan 157) ──
  transform: {
    // Morphing: le lanceur devient une copie de la cible ennemie r3 (stats, crans, types, moves,
    // talent, poids, genre) — PV/niveau conservés. Échoue sur Clone / déjà-transformé / cible
    // Imposteur. Coût CT lourd hérité de pp=10 (plafond 900, comme Vampigraine). Portée 3 (r1 jugé
    // trop limitant au playtest, décision #658).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Transform }],
  },
  "poison-powder": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Status, status: StatusType.Poisoned, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "stun-spore": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "poison-gas": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Poisoned, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "sweet-kiss": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Confused, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  "teeter-dance": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Status, status: StatusType.Confused, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  swagger: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 2,
        target: EffectTarget.Targets,
      },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 100 },
    ],
    effectTier: EffectTier.MajorStatus,
  },
  flatter: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Targets,
      },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 100 },
    ],
    effectTier: EffectTier.MajorStatus,
  },
  // --- Stat-source moves — plan 110 (override de la stat offensive) ---
  "body-press": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    attackStatSource: AttackStatSource.UserDefense,
  },
  "foul-play": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    attackStatSource: AttackStatSource.TargetAttack,
  },
  // --- B1 « Quasi-prêt » — plan 113 ---
  psyshock: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    hitsPhysicalDefense: true,
  },
  psystrike: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    hitsPhysicalDefense: true,
  },
  "freeze-dry": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    typeEffectivenessOverride: { against: PokemonType.Water, multiplier: 2 },
  },
  "triple-axel": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, escalatingHitPower: [20, 40, 60] }],
    perHitAccuracy: true,
  },
  "high-jump-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    crashOnMiss: { fraction: 0.5 },
    // Pied Voltige est un saut : impossible à lancer depuis une zone Gravité (plan 145).
    disabledUnderGravity: true,
  },
  "axe-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 30 },
    ],
    crashOnMiss: { fraction: 0.5 },
  },
  // --- Content Batch G6 moves (simples ratés des batches G : recharge / charge / multi-hit / no-op, plan 107) ---
  strength: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  stomp: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "dual-chop": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "blast-burn": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "frenzy-plant": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "giga-impact": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 4 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "hydro-cannon": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "solar-blade": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeSkippedIn: Weather.Sun,
  },
  "meteor-beam": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeEffects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
  },
  "play-nice": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
    bypassAccuracy: true,
  },
  splash: {
    targeting: { kind: TargetingKind.Self },
    effects: [],
  },

  // --- Famille Item interaction (plan 142) ---
  "knock-off": {
    // Sabotage: melee Dark hit, ×1.5 if the target holds a removable item, then removes it.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.RemoveItem }],
    knockOffBoost: true,
  },
  thief: {
    // Larcin: melee Dark hit; steals the target's item if the user is empty-handed.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.StealItem }],
  },
  covet: {
    // Implore: melee Normal hit; steals the target's item if the user is empty-handed.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.StealItem }],
  },
  trick: {
    // Tour de Magie: status, swaps held items with the target (range 1-3).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.SwapItems }],
  },
  switcheroo: {
    // Passe-Passe: status, swaps held items with the target (range 1-3).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.SwapItems }],
  },
  fling: {
    // Dégommage: throws the user's item (range 1-3). Power = the item's fling power; the item's
    // fling secondary then lands. Gated to a flingable item at use time.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.FlingItem }],
    dynamicPower: { kind: DynamicPowerKind.HeldItemFling },
    requiresFlingableItem: true,
  },
  pluck: {
    // Picore: melee Flying hit; if the target holds a berry, the user eats it.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.EatTargetBerry }],
  },
  "bug-bite": {
    // Piqûre: melee Bug hit; if the target holds a berry, the user eats it.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.EatTargetBerry }],
  },
  incinerate: {
    // Calcination: ranged Fire special; destroys the target's berry or gem (no benefit).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.BurnTargetItem }],
  },
  "corrosive-gas": {
    // Gaz Corrosif: status, removes the target's item (grid-adapted to Single 1-3, no AoE).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.RemoveItem }],
  },
  recycle: {
    // Recyclage: self status, restores the user's last self-consumed item.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.RecycleItem }],
  },
  belch: {
    // Éructation: ranged Poison special 120 BP; usable only after the user has eaten a berry.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    requiresEatenBerry: true,
  },

  // Move-copy — plan 144. Call-moves execute another move resolved at use time; `targeting`/`effects`
  // here are placeholders — the resolved move drives everything (mirror of Force Nature).
  metronome: {
    // Métronome: rolls a random implemented move (minus the exclusion list). 2-step in the renderer.
    targeting: { kind: TargetingKind.Self },
    effects: [],
    callMove: CallMoveSourceKind.RandomAll,
  },
  "sleep-talk": {
    // Blabla Dodo: rolls a random move from the user's OWN moveset; usable only while asleep.
    targeting: { kind: TargetingKind.Self },
    effects: [],
    callMove: CallMoveSourceKind.RandomOwnAsleep,
    requiresAsleep: true,
  },
  "mirror-move": {
    // Mimique: executes the selected enemy's last used move (the move source targets the enemy whose
    // move is copied, then the renderer places the called move).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [],
    callMove: CallMoveSourceKind.TargetLast,
  },
  copycat: {
    // Photocopie: executes the last move used by anyone on the field.
    targeting: { kind: TargetingKind.Self },
    effects: [],
    callMove: CallMoveSourceKind.GlobalLast,
  },
  mimic: {
    // Copie: replaces this slot with the target's last used move for the rest of the battle.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.CopyMoveToSlot }],
  },
  sketch: {
    // Gribouille: like Copie but "permanent" (no cross-battle persistence here → functionally equal).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.CopyMoveToSlot }],
  },
  // Famille Stat/state manip (plan 146) — reset / copie / inversion / échange de crans.
  haze: {
    // Buée Noire: reset zone diamant r3 auto-centrée, team-agnostic (lanceur + alliés + ennemis),
    // ignore le Clone/Brume (reset de terrain, pas débuff ciblé — décision #596).
    targeting: { kind: TargetingKind.Zone, radius: 3 },
    effects: [
      { kind: EffectKind.ResetStatStages, target: EffectTarget.Targets, area: { radius: 3 } },
    ],
  },
  "clear-smog": {
    // Bain de Smog: dégâts PUIS reset des crans de la cible (décision #599). Reset bloqué si le
    // Clone survit aux dégâts.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.ResetStatStages, target: EffectTarget.Targets },
    ],
  },
  "psych-up": {
    // Boost: le lanceur copie les 7 crans de la cible. Bloqué par le Clone.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.CopyStatStages }],
  },
  "topsy-turvy": {
    // Renversement: inverse le signe des 7 crans de la cible. Bloqué par le Clone.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.InvertStatStages }],
  },
  "guard-swap": {
    // Permugarde: échange les crans Déf + Déf Spé lanceur↔cible. Bloqué par le Clone.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.SwapStatStages, stats: [StatName.Defense, StatName.SpDefense] }],
  },
  "power-swap": {
    // Permuforce: échange les crans Atq + Atq Spé lanceur↔cible. Bloqué par le Clone.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.SwapStatStages, stats: [StatName.Attack, StatName.SpAttack] }],
  },
  "speed-swap": {
    // Permuvitesse: échange la Vitesse BRUTE lanceur↔cible (Gen 7, pas le cran). Ennemi r1, prime au
    // risque. Bloqué par le Clone.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SwapRawSpeed }],
  },
  "heart-swap": {
    // Permucœur: échange les 7 crans lanceur↔cible. Ennemi r1, prime au risque. Bloqué par le Clone.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      {
        kind: EffectKind.SwapStatStages,
        stats: [
          StatName.Attack,
          StatName.Defense,
          StatName.SpAttack,
          StatName.SpDefense,
          StatName.Speed,
          StatName.Accuracy,
          StatName.Evasion,
        ],
      },
    ],
  },
  // --- Famille Sacrifice / Self-KO (plan 147) : le lanceur meurt en échange d'un effet ---
  explosion: {
    // Explosion (Destruction ×forte) : self-KO AoE, mirror self-destruct. Bloqué par Moiteur.
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
    isExplosion: true,
  },
  memento: {
    // Souvenir : self-KO + baisse Atq et Atq.Spé de la cible de 2. NON bloqué par Moiteur (selfKo).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -2,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
    selfKo: true,
  },
  "final-gambit": {
    // Tout ou Rien : dégâts fixes = PV actuels du lanceur, typés Combat (immunité Spectre). Self-KO
    // seulement si le coup connecte (selfKoOnConnect). Contact melee (portée 1, canon).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.FinalGambit }],
    selfKoOnConnect: true,
  },
  "healing-wish": {
    // Vœu Soin : self-KO + revive un allié KO à 50% / soigne un vivant à 100% +
    // nettoie les statuts. Cible une tuile r3 (allié/ennemi, mort/vivant). Échoue sur tuile vide,
    // mais le lanceur meurt quand même (selfKo).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.ReviveOrHeal, revivePercent: 0.5, healPercent: 1 }],
    selfKo: true,
  },
  "destiny-bond": {
    // Lien du Destin : volatile sur le lanceur jusqu'à son prochain tour ; s'il est KO d'ici là, son
    // tueur tombe avec lui.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostDestinyBond }],
  },
  grudge: {
    // Rancune : volatile sur le lanceur jusqu'à son prochain tour ; s'il est KO par un move, ce move
    // est verrouillé chez l'attaquant pour tout le combat.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostGrudge }],
  },
  // Famille OHKO (K.O. en un coup, plan 148) : sur touche (précision plate dédiée), la cible tombe à
  // 0 PV. Formes réinterprétées positionnellement ; multi-cible = jet 30 % indépendant par cible.
  fissure: {
    // Abîme (Sol) : la crevasse file en ligne droite (longueur 3).
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [{ kind: EffectKind.Damage }],
    isOhko: true,
  },
  guillotine: {
    // Guillotine (Normal, contact) : frappe nette au corps à corps.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    isOhko: true,
  },
  "horn-drill": {
    // Empal'Korne (Normal, contact) : la corne en vrille transperce sur une ligne de longueur 2.
    targeting: { kind: TargetingKind.Line, length: 2 },
    effects: [{ kind: EffectKind.Damage }],
    isOhko: true,
  },
  "sheer-cold": {
    // Glaciation (Glace) : vague de froid en cône court (1-2, 4 tuiles). Précision 30 % si lanceur
    // Glace / 20 % sinon (n'arrive qu'en move-copy). Cible Glace immunisée (hors table de types).
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    isOhko: true,
    ohkoIceAccuracyRule: true,
    ohkoIceImmunity: true,
  },
  // Plan 256 : 2e génération (lot C1)
  "cotton-spore": {
    // Spore Coton : spores autour du lanceur (règle Poudre/Spore → zone), comme Poudre Dodo.
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
  },
  eruption: {
    // Éruption : la colère explose tout autour du lanceur (décision humaine, recette plan 256).
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SelfHpScaled },
  },
  infestation: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  "fairy-wind": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "cotton-guard": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 3, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "sacred-fire": {
    // Feu Sacré : pas une charge (≠ Roue de Feu Dash), feu mystique projeté à courte portée.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 50 },
    ],
  },
  "head-smash": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 2 }],
  },
  "heal-bell": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.CureTeamStatus, radius: 2 }],
  },
  "shadow-sneak": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "comet-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "silver-wind": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, ...allStatsUpOnSharedRoll(10)],
  },
  comeuppance: {
    // Vindicte : riposte ×1,5 comme Fulmifer.
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.MetalBurst }],
    effectTier: EffectTier.Reactive,
  },
  aeroblast: {
    // Aéroblast : une seule cible à distance (canon « any »), taux de critique élevé.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "hone-claws": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  "twin-beam": {
    // Double Laser : rayon (règle Rayon/Laser → line), 2 coups.
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "milk-drink": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.HealSelf, percent: 0.5 }],
  },
  "tearful-look": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  octazooka: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
  },
  "parabolic-charge": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  "power-split": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.PowerSplit }],
  },
  "triple-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, escalatingHitPower: [10, 20, 30] }],
    perHitAccuracy: true,
  },
  // Frustration / Retour : puissance fixe 102 (balance-v1), pas de bonheur dans le jeu.
  frustration: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  return: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  // Plan 257 : 3e génération (lot C1)
  "feint-attack": {
    // Feinte : coup au contact qui ne rate jamais (comme Aéropique, sans la portée 2 du vol).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "force-palm": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
  },
  boomburst: {
    // Bang Sonique : déflagration sonore autour du lanceur (canon « tous les adjacents »), comme Coup d'Jus.
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "power-trip": {
    // Arrogance : Force Ajoutée au contact (+20 par cran positif).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.StoredPower },
  },
  clamp: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  leafage: {
    // Feuillage : feuilles lancées (règle Tir → single à distance).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "mind-reader": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      {
        kind: EffectKind.Status,
        status: StatusType.LockedOn,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
  "signal-beam": {
    // Rayon Signal : rayon (règle Rayon → line), comme Rafale Psy.
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 10 },
    ],
  },
  "arm-thrust": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "frost-breath": {
    // Souffle Glacé : souffle (règle Souffle → cone, comme Vent Glace), toujours critique.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    alwaysCrit: true,
  },
  "double-slap": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "headlong-rush": {
    // Assaut Frontal : ruée (règle Charge/Ruée → dash), comme Éclair Fou.
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
  },
  "mist-ball": {
    // Ball'Brume : projectile à une cible, comme Ball'Ombre et Ball'Météo.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
  },
  "dragon-ascent": {
    // Draco-Ascension : le lanceur s'envole et retombe sur une case libre à 4 cases au plus, puis
    // frappe autour de lui, comme Vol mais en un seul tour (recette du 2026-12-09).
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 4 }, aoeRadius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
  },
  "precipice-blades": {
    // Lame Pangéenne : lames de roche jaillissant devant le lanceur (canon « adversaires adjacents »),
    // comme Éboulement, une case plus loin.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "luster-purge": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
  },
  "tail-glow": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 3,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "origin-pulse": {
    // Onde Originelle : onde centrée sur le lanceur (règle Onde → zone), large comme Surf.
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "psycho-boost": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "noble-roar": {
    // Râle Mâle : cri (règle Cri → cone), comme Rugissement.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "dizzy-punch": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 20 },
    ],
  },
  "doom-desire": {
    // Vœu Destructeur : frappe différée comme Prescience (type Acier, puissance 140).
    targeting: { kind: TargetingKind.GroundTarget, range: { min: 1, max: 4 }, radius: 1 },
    effects: [{ kind: EffectKind.PostFutureSight, radius: 1, delayTurns: 2, power: 140 }],
  },
  // Plan 260 : 4e génération (lot C1)
  "mystical-power": {
    // Force Mystique : rayon psychique (règle Rayon → line), comme Rayon Chargé, gain sûr.
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
        chance: 100,
      },
    ],
  },
  "attack-order": {
    // Appel Attaque : l'essaim fond sur une cible proche (canon « normal »), taux de critique élevé.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "defend-order": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  chatter: {
    // Babil : cri à distance (canon « any », son), comme Bourdon ; confusion sûre.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 100 },
    ],
  },
  "wring-out": {
    // Essorage : Presse Lourde spéciale, 120 à PV pleins.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetHpScaled, maxPower: 120 },
  },
  "crush-grip": {
    // Presse : Presse Lourde à 120 à PV pleins.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetHpScaled, maxPower: 120 },
  },
  "seed-flare": {
    // Fulmigraine : onde de choc lancée sur une cible, comme Éco-Sphère.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -2,
        target: EffectTarget.Targets,
        chance: 40,
      },
    ],
  },
  "leaf-tornado": {
    // Phytomixeur : tornade de feuilles lancée (règle Tir → single), comme Feuillage.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
    ],
  },
  "roar-of-time": {
    // Hurle-Temps : souffle temporel en ligne, recharge, comme Ultralaser.
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "rock-wrecker": {
    // Roc-Boulet : boulet lancé (projectile) sur une cible, recharge.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "sacred-sword": {
    // Lame Sainte : coup tranchant (règle Lame → slash) qui ignore les crans défensifs, comme Dark Lariat.
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
    ignoresDefensiveStages: true,
  },
  "ice-hammer": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: -1, target: EffectTarget.Self },
    ],
  },
  "spacial-rend": {
    // Spatio-Rift : déchirure de l'espace devant le lanceur (canon « normal »), taux de critique élevé.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "aqua-cutter": {
    // Tranch'Aqua : lame d'eau (règle Lame → slash), taux de critique élevé.
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
  },
  "magma-storm": {
    // Vortex Magma : tourbillon de magma lancé plus loin que Danse Flammes, piège 1/8 par tour.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, damagePerTurn: 0.125 },
    ],
  },
  // Plan 269 : capacités à mécanique nouvelle, générations 2 à 4 (lot 1)
  "take-heart": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.CureTeamStatus, radius: 0 },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "aromatic-mist": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    targetsAlly: true,
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: 1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "lunar-blessing": {
    // Prière Lunaire : soi et alliés dans le rayon 2, comme Rosée de Vie et Aromathérapie réunies.
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.HealTarget, percent: 0.25, radius: 2 },
      { kind: EffectKind.CureTeamStatus, radius: 2 },
    ],
  },
  "simple-beam": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.SetAbility, abilityId: "simple" }],
  },
  "dark-void": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Status, status: StatusType.Asleep, chance: 100 }],
    requiresSpecies: "darkrai",
    effectTier: EffectTier.MajorStatus,
  },
  "chilly-reception": {
    // Neigeux de Mots : le changement de Pokémon officiel devient un repli, après avoir posé la neige.
    targeting: { kind: TargetingKind.Teleport, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.SetWeather, weather: Weather.Snow, turns: 5 }],
  },
  payback: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.TargetActedSinceLastAction },
  },
  "wake-up-slap": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.WakeTarget }],
    dynamicPower: { kind: DynamicPowerKind.TargetAsleepDouble },
  },
  captivate: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Targets,
        appliesIf: ConditionKind.TargetOppositeGender,
      },
    ],
  },
  synchronoise: {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [{ kind: EffectKind.Damage }],
    requiresSharedType: true,
  },
  rototiller: {
    // Fertilisation : tous les types Plante au sol autour du lanceur, les deux camps et lui compris.
    targeting: { kind: TargetingKind.Zone, radius: 3 },
    effects: [StatName.Attack, StatName.SpAttack].flatMap((stat) =>
      [EffectTarget.Targets, EffectTarget.Self].map((target) => ({
        kind: EffectKind.StatChange,
        stat,
        stages: 1,
        target,
        typeGate: PokemonType.Grass,
        groundedOnly: true,
      })),
    ),
    effectTier: EffectTier.Reactive,
  },
  "flower-shield": {
    targeting: { kind: TargetingKind.Zone, radius: 3 },
    effects: [EffectTarget.Targets, EffectTarget.Self].map((target) => ({
      kind: EffectKind.StatChange,
      stat: StatName.Defense,
      stages: 1,
      target,
      typeGate: PokemonType.Grass,
    })),
    effectTier: EffectTier.Reactive,
  },
  "lunar-dance": {
    // Danse Lune : même effet que Vœu Soin, faute de remplaçant sur la grille.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.ReviveOrHeal, revivePercent: 0.5, healPercent: 1 }],
    selfKo: true,
  },

  // Plan 269, lot 2 : états nouveaux
  autotomize: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 2, target: EffectTarget.Self },
      { kind: EffectKind.ReduceWeight, kilograms: 100 },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "power-trick": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.SwapOwnAttackDefense }],
  },
  rage: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Raging,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
  "stuff-cheeks": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.EatOwnBerry },
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 2, target: EffectTarget.Self },
    ],
    requiresHeldBerry: true,
    effectTier: EffectTier.MajorBuff,
  },
  "psycho-shift": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.TransferStatus }],
    effectTier: EffectTier.MajorStatus,
  },
  entrainment: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.ImposeAbility }],
  },
  camouflage: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.ConvertToTerrainType }],
  },
  present: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Present }],
  },
  torment: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Tormented, chance: 100 }],
    effectTier: EffectTier.MajorStatus,
  },
  foresight: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Identified, chance: 100 }],
  },
  telekinesis: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Telekinesis, chance: 100 }],
    disabledUnderGravity: true,
    bypassAccuracy: true,
  },
  quash: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.ActLast }],
  },
  "aurora-veil": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostAura, aura: AuraKind.AuroraVeil }],
    requiresWeather: Weather.Snow,
    effectTier: EffectTier.MajorBuff,
  },
  "water-sport": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.PostFieldGlobal, fieldGlobalKind: FieldGlobalKind.WaterSport }],
  },
  "shed-tail": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.GiveSubstitute }],
    targetsAlly: true,
    effectTier: EffectTier.Reactive,
  },

  // Plan 269, lot 3 : réactions, actives jusqu'au prochain tour du lanceur
  "spiky-shield": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.SpikyShield }],
    effectTier: EffectTier.Reactive,
  },
  "magic-coat": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.Status,
        status: StatusType.MagicCoat,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.Reactive,
  },
  snatch: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.Status,
        status: StatusType.Snatching,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.Reactive,
  },
  assist: {
    targeting: { kind: TargetingKind.Self },
    effects: [],
    callMove: CallMoveSourceKind.RandomAlly,
    effectTier: EffectTier.MajorStatus,
  },

  // Plan 269 : capacités de la génération 2 au mécanisme déjà codé
  "toxic-thread": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 100 },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
    effectTier: EffectTier.MajorStatus,
  },
  "hyper-drill": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassProtect: true,
  },
  "barb-barrage": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 50 },
    ],
    dynamicPower: { kind: DynamicPowerKind.TargetPoisonedDouble },
  },
  // Plan 261 : 5e génération (lot C1)
  "vise-grip": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "gear-grind": {
    // Lancécrou : deux engrenages au contact, comme Coup Double.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
  },
  "night-daze": {
    // Explonuit : onde de ténèbres lancée sur une cible, comme Feu Ensorcelé.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Accuracy,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 40,
      },
    ],
  },
  "bolt-strike": {
    // Charge Foudre : ruée électrique (règle Charge/Ruée → dash), comme Éclair Fou, sans recul.
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 20 },
    ],
  },
  "fiery-dance": {
    // Danse du Feu : flammes dansées autour du lanceur (canon « une cible adjacente » ; règle Danse → zone).
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
        chance: 50,
      },
    ],
  },
  "horn-leech": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  glaciate: {
    // Ère Glaciaire : souffle glacé sur les adversaires (canon « adversaires adjacents »), comme Vent Glace.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "blue-flare": {
    // Flamme Bleue : jet de flammes (règle Rayon → line), comme Lance-Flammes en plus long.
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 20 },
    ],
  },
  "fire-lash": {
    // Fouet de Feu : fouet enflammé, portée 2 comme les capacités de fouet.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "searing-shot": {
    // Incendie : boules de feu autour du lanceur (canon « tous les adjacents »), comme Ébullilave.
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
  },
  "secret-sword": {
    // Lame Ointe : coup de lame (règle Lame → slash) qui vise la Défense, comme Choc Psy.
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
    hitsPhysicalDefense: true,
  },
  "head-charge": {
    // Peignée : charge tête baissée (règle Charge → dash), comme Bélier.
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 4 }],
  },
  "sandsear-storm": {
    // Typhon Pyrosable : tempête sur les adversaires (canon « adversaires adjacents »), comme Vent
    // Violent ; ne rate pas sous la pluie (`weather-system`).
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 20 },
    ],
  },
  // Plan 262 : 6e génération (lot C1)
  "branch-poke": {
    // Tapotige : coup de branche au contact (capacité physique, contrairement à Feuillage).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "lands-wrath": {
    // Force Chtonienne : la terre frappe les adversaires devant (canon « adversaires adjacents »),
    // comme Lame Pangéenne.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "steam-eruption": {
    // Jet de Vapeur : jet d'eau bouillante sur une cible, comme Ébullition.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
  },
  "oblivion-wing": {
    // Mort'Ailes : rayon qui vise n'importe quelle cible (canon « any ») et draine les 3/4 des dégâts,
    // comme Vampibaiser à longue portée.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.75 }],
  },
  // Plan 263 : 7e génération (lot C1)
  // Plan 265 (9G, lot C1): each entry copies its twin's pattern.
  ruination: {
    // Cataclysme : comme Ire de la Nature, la moitié des PV de la cible à portée 3.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.HalveTargetHp }],
  },
  "spin-out": {
    // Dérapage : comme Marto-Poing, au contact, Vitesse du lanceur -2.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "armor-cannon": {
    // Canon Blindé : rayon en ligne 3 comme Luminocanon, Déf. et Déf. Spé. -1 comme Close Combat.
    targeting: { kind: TargetingKind.Line, length: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
  },
  "malignant-chain": {
    // Chaîne Malsaine : chaîne lancée à portée 2, poison grave 50 % comme Crochet Venin.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.BadlyPoisoned, chance: 50 },
    ],
  },
  "torch-song": {
    // Chant Flamboyant : chant à portée 3 comme Bourdon, Atq. Spé. du lanceur +1.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
  },
  "aqua-step": {
    // Danse Aquatique : ruée de 2 cases comme Nitrocharge, Vitesse du lanceur +1.
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
  },
  "dragon-hammer": {
    // Draco-Marteau : coup au contact sans effet, comme Draco-Griffe.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "kowtow-cleave": {
    // Génusection : coup au contact qui ne rate jamais, comme Feinte.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "bitter-blade": {
    // Lame en Peine : coup au contact qui rend la moitié des dégâts, comme Vampi-Poing.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }],
  },
  "lumina-crash": {
    // Lumino-Impact : portée 3, Déf. Spé. de la cible -2, comme Bombe Acide.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -2,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "jet-punch": {
    // Poing Sonique : la priorité devient une ruée de 2 cases, comme Aqua-Jet.
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  thunderclap: {
    // Vif Éclair : comme Coup Bas, échoue si la dernière action de la cible n'était pas offensive ;
    // éclair à portée 3, sans contact.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    failsUnlessTargetAggressive: true,
  },
  "natures-madness": {
    // Ire de la Nature : la nature frappe une cible à distance et lui retire la moitié de ses PV,
    // comme Croc Fatal à portée 3.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.HalveTargetHp }],
  },
  "power-up-punch": {
    // Poing Boost : coup de poing au contact, +1 Attaque à chaque coup.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
    ],
  },
  "trop-kick": {
    // Botte Sucrette : coup de pied au contact, -1 Attaque à la cible à coup sûr.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "fleur-cannon": {
    // Canon Floral : rayon (règle Rayon → line), -2 Atq. Spé. au lanceur comme Draco-Météore.
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "zing-zap": {
    // Électrikipik : charge épineuse au contact, apeure une fois sur trois.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "prismatic-laser": {
    // Laser Prisme : rayon de 5 cases, le lanceur se recharge ensuite, comme Rafale Feu.
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "floral-healing": {
    // Soin Floral : à distance, comme Vibra Soin.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      {
        kind: EffectKind.HealTarget,
        percent: 0.5,
        percentOnFieldTerrain: { terrain: FieldTerrain.Grassy, percent: 2 / 3 },
      },
    ],
  },
  "clanging-scales": {
    // Vibrécaille : écailles vibrantes sur les adversaires devant (canon « adversaires adjacents »),
    // -1 Défense au lanceur.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
  },
  accelerock: {
    // Vif Roc : ruée rapide (priorité canon), comme Aqua-Jet.
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [{ kind: EffectKind.Damage }],
  },
  // Plan 264 : 8e génération (lot C1)
  submission: {
    // Sacrifice : corps à corps au contact, recul d'un quart comme Bélier.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 4 }],
  },
  "false-surrender": {
    // Fourbette : fausse révérence au contact, ne rate jamais (comme Feinte).
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    bypassAccuracy: true,
  },
  "apple-acid": {
    // Acide Malique : pomme acide lancée (projectile), -1 Déf. Spé. à coup sûr.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "pyro-ball": {
    // Ballon Brûlant : ballon enflammé tiré (projectile), brûle une fois sur dix.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 10 },
    ],
  },
  "dynamax-cannon": {
    // Canon de rayon (règle Rayon → line), dégâts seuls.
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "spirit-break": {
    // Choc Émotionnel : coup au contact, -1 Atq. Spé. à coup sûr.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "dragon-energy": {
    // Draco-Énergie : souffle d'énergie devant (canon « adversaires adjacents »), puissance selon les PV
    // du lanceur comme Éruption.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.SelfHpScaled },
  },
  "meteor-assault": {
    // Joute Astrale : charge (ruée), le lanceur se recharge ensuite comme Rafale Feu.
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    recharge: true,
  },
  "wicked-blow": {
    // Poing Obscur : coup de poing au contact, toujours critique.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    alwaysCrit: true,
  },
  "magic-powder": {
    // Poudre Magique : la cible devient Psy pur, comme Détrempage, poudre soufflée à 2 cases.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.SoakType, pureType: PokemonType.Psychic }],
  },
  "psyshield-bash": {
    // Sprint Bouclier : charge (ruée), +1 Déf. au lanceur.
    targeting: { kind: TargetingKind.Dash, maxDistance: 2 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
  },
  "drum-beating": {
    // Tambour Battant : les racines frappent à distance, -1 Vit. à coup sûr.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
  },
  "springtide-storm": {
    // Typhon Passionné : vent (règle Vent → cone), -1 Atq. une fois sur trois.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 30,
      },
    ],
  },
  "thunder-cage": {
    // Voltageôle : cage électrique à distance (comme Cage-Éclair, 1 à 3), piège 1/8 par tour.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        damagePerTurn: 0.125,
      },
    ],
  },
  "shift-gear": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 2, target: EffectTarget.Self },
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  "gear-up": {
    // Engrenage : lanceur et alliés à 2 cases ayant Plus ou Minus, comme Magné-Contrôle.
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Self,
        radius: 2,
        abilityGate: ["plus", "minus"],
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
        radius: 2,
        abilityGate: ["plus", "minus"],
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  "relic-song": {
    // Chant Antique : chant (règle Voix → cone). Meloetta change de forme dès qu'il touche quelqu'un.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    turnsUserForm: true,
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Asleep, chance: 10 },
    ],
  },
  "v-create": {
    // Coup Victoire : le lanceur se jette sur l'ennemi, puis Déf., Déf. Spé. et Vit. -1.
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpDefense,
        stages: -1,
        target: EffectTarget.Self,
      },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: -1, target: EffectTarget.Self },
    ],
  },
  "water-shuriken": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage, hits: { min: 2, max: 5 } }],
  },
  "wildbolt-storm": {
    // Typhon Fulgurant : vent (règle Vent → cone) ; ne rate pas sous la pluie (`weather-system`).
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 20 },
    ],
  },
  "bleakwind-storm": {
    // Typhon Hivernal : vent (règle Vent → cone) ; ne rate pas sous la pluie (`weather-system`).
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 30,
      },
    ],
  },
  "fusion-bolt": {
    // Éclair Croix : sphère qui éclate sur la cible ; double juste après une Flamme Croix réussie.
    targeting: { kind: TargetingKind.Blast, range: { min: 1, max: 4 }, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.AfterTwinMove, twinMoveId: "fusion-flare" },
  },
  "fusion-flare": {
    targeting: { kind: TargetingKind.Blast, range: { min: 1, max: 4 }, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    dynamicPower: { kind: DynamicPowerKind.AfterTwinMove, twinMoveId: "fusion-bolt" },
  },
  "techno-blast": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    typeFromHeldItem: HeldItemTypeSource.Drive,
  },
  "natural-gift": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    typeFromHeldItem: HeldItemTypeSource.Berry,
    dynamicPower: { kind: DynamicPowerKind.HeldBerryGift },
    requiresHeldBerry: true,
  },
  "flame-burst": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.SplashDamage, fraction: 1 / 16, radius: 1 },
    ],
  },
  "crafty-shield": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.Defensive,
        defenseKind: DefensiveKind.CraftyShield,
        radius: WIDE_GUARD_ALLY_RADIUS,
      },
    ],
    effectTier: EffectTier.Reactive,
  },
  bide: {
    // Patience : deux tours d'attente, puis le double des dégâts encaissés, au dernier agresseur.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeReaction: ChargeReaction.Bide,
    bypassAccuracy: true,
  },
  geomancy: {
    targeting: { kind: TargetingKind.Self },
    effects: [StatName.SpAttack, StatName.SpDefense, StatName.Speed].map((stat) => ({
      kind: EffectKind.StatChange,
      stat,
      stages: 2,
      target: EffectTarget.Self,
    })),
    twoTurnCharge: true,
  },
  "diamond-storm": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: 2,
        target: EffectTarget.Self,
        chance: 50,
      },
    ],
  },
  "kings-shield": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.KingsShield }],
    effectTier: EffectTier.Reactive,
  },
  "hyperspace-hole": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.BreakProtection }, { kind: EffectKind.Damage }],
    bypassProtect: true,
    bypassAccuracy: true,
  },
  "thousand-waves": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        positionLinked: true,
        linkRadius: 2,
      },
    ],
  },
  "fairy-lock": {
    // Verrou Enchanté : personne ne se déplace à son prochain tour, le lanceur non plus.
    targeting: { kind: TargetingKind.Zone, radius: 3 },
    effects: [
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, turns: 1 },
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        turns: 2,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorStatus,
  },
  "thousand-arrows": {
    // Myria-Flèches : atteint aussi ceux qui volent, puis les cloue au sol.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.SmackDown }],
    hitsAirborne: true,
  },
  "flying-press": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    secondType: PokemonType.Flying,
    disabledUnderGravity: true,
  },
  "core-enforcer": {
    // Sanction Suprême : le talent tombe si la cible a agi depuis la dernière action du lanceur.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.SuppressAbility, ifTargetActed: true },
    ],
  },
  "trick-or-treat": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.AddType, addedType: PokemonType.Ghost }],
  },
  "forests-curse": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.AddType, addedType: PokemonType.Grass }],
  },
  electrify: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Status, status: StatusType.Electrified, chance: 100 }],
    bypassAccuracy: true,
  },
  "parting-shot": {
    // Dernier Mot : le lanceur ne se replie que si une baisse a eu lieu.
    targeting: {
      kind: TargetingKind.HitAndRun,
      hitRange: { min: 1, max: 2 },
      retreatRange: { min: 1, max: 4 },
    },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  // Lot 7b : soins et PV payés.
  "shore-up": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.HealSelf,
        percent: 0.5,
        percentInWeather: { [Weather.Sandstorm]: 2 / 3 },
      },
    ],
  },
  purify: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.CureTargetStatus, healsUser: 0.5 }],
    bypassAccuracy: true,
  },
  "sparkling-aria": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.CureTargetStatus, only: StatusType.Burned },
    ],
  },
  "mind-blown": {
    // Caboche-Kaboum : la moitié des PV max, touché ou raté ; Moiteur l'annule sans coût.
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Recoil, fraction: 0.5, ofMaxHp: true },
    ],
    stoppedByDamp: true,
  },
  "clangorous-soul": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.BellyDrum,
        hpCostFraction: 0.33,
        stats: [
          StatName.Attack,
          StatName.Defense,
          StatName.SpAttack,
          StatName.SpDefense,
          StatName.Speed,
        ],
        stages: 1,
      },
    ],
  },
  // Lot 7c : ignorer les talents.
  "sunsteel-strike": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    ignoresAbilities: true,
  },
  "moongeist-beam": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    ignoresAbilities: true,
  },
  "photon-geyser": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
    ignoresAbilities: true,
    physicalIfStronger: true,
  },
  // Lot 7d : types variables.
  "multi-attack": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
    typeFromHeldItem: HeldItemTypeSource.Memory,
  },
  "revelation-dance": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
    typeFromUser: true,
  },
  "plasma-fists": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.IonDeluge,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
  // Lot 7e : contact.
  "baneful-bunker": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.BanefulBunker }],
    effectTier: EffectTier.Reactive,
  },
  "spectral-thief": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.StealStatBoosts }, { kind: EffectKind.Damage }],
  },
  "shadow-bone": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 20,
      },
    ],
  },
  "shell-side-arm": {
    // Kokiyarme : physique au contact ou spéciale, selon ce qui blesse le plus la cible.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 20 },
    ],
    picksBestCategory: true,
  },
  "strange-steam": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Confused, chance: 20 },
    ],
  },
  "freezing-glare": {
    targeting: { kind: TargetingKind.Line, length: 4 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Frozen, chance: 10 },
    ],
  },
  "thunderous-kick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "fiery-wrath": {
    targeting: { kind: TargetingKind.Zone, radius: 2 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 20 },
    ],
  },
  "eerie-spell": {
    // Sort Sinistre : les PP perdus deviennent la taxe de CT de Dépit.
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.SpiteCtTax }],
  },
  chloroblast: {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Recoil, fraction: 0.5, ofMaxHp: true, onlyOnHit: true },
    ],
  },
  "infernal-parade": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
    dynamicPower: { kind: DynamicPowerKind.TargetStatusDouble },
  },
  "ceaseless-edge": {
    targeting: { kind: TargetingKind.Slash },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.PostEntryHazard, hazardKind: EntryHazardKind.Spikes },
    ],
  },
  "victory-dance": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Attack, stages: 1, target: EffectTarget.Self },
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 1, target: EffectTarget.Self },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "bitter-malice": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: -1,
        target: EffectTarget.Targets,
      },
    ],
  },
  "esper-wing": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
  },
  shelter: {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.StatChange, stat: StatName.Defense, stages: 2, target: EffectTarget.Self },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  "mountain-gale": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "triple-arrows": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 50,
      },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "freeze-shock": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Paralyzed, chance: 30 },
    ],
    twoTurnCharge: true,
  },
  "ice-burn": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 30 },
    ],
    twoTurnCharge: true,
  },
  "light-of-ruin": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 2 }],
  },
  "hyperspace-fury": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [
      { kind: EffectKind.BreakProtection },
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Self,
      },
    ],
    bypassProtect: true,
    requiresSpecies: "hoopa-unbound",
  },
  "surging-strikes": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 3 }],
    alwaysCrit: true,
  },
  "blood-moon": {
    targeting: { kind: TargetingKind.Blast, range: { min: 2, max: 4 }, radius: 1 },
    effects: [{ kind: EffectKind.Damage }],
  },
  "anchor-shot": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Trapped, chance: 100, positionLinked: true },
    ],
  },
  "double-iron-bash": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage, hits: 2 },
      { kind: EffectKind.Status, status: StatusType.Flinch, chance: 30 },
    ],
  },
  "spirit-shackle": {
    // Tisse Ombre : le lien tient jusqu'à la portée de la capacité.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        positionLinked: true,
        linkRadius: 3,
      },
    ],
  },
  "dire-claw": {
    // Griffes Funestes : 30 % et tranchante, valeurs de Champions.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        statuses: [StatusType.Poisoned, StatusType.Paralyzed, StatusType.Asleep],
        chance: 30,
      },
    ],
    flags: { slicing: true },
  },
  "stone-axe": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.PostEntryHazard, hazardKind: EntryHazardKind.StealthRock },
    ],
  },
  decorate: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    targetsAlly: true,
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 2,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 2,
        target: EffectTarget.Targets,
      },
    ],
    effectTier: EffectTier.DoubleBuff,
  },
  overdrive: {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "snipe-shot": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "aura-wheel": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.StatChange, stat: StatName.Speed, stages: 1, target: EffectTarget.Self },
    ],
    requiresSpecies: "morpeko",
    typeByUserForm: { "morpeko-hangry": PokemonType.Dark },
  },
  "fickle-beam": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage, doublePowerChance: 30 }],
  },
  "hydro-steam": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "electro-shot": {
    targeting: { kind: TargetingKind.Line, length: 5 },
    effects: [{ kind: EffectKind.Damage }],
    twoTurnCharge: true,
    chargeSkippedIn: Weather.Rain,
    chargeEffects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    sheerForceBoost: true,
  },
  "collision-course": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    superEffectiveMultiplier: 5461 / 4096,
  },
  "electro-drift": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [{ kind: EffectKind.Damage }],
    superEffectiveMultiplier: 5461 / 4096,
  },
  "population-bomb": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 10 }],
    perHitAccuracy: true,
  },
  "double-shock": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.RemoveType, removedType: PokemonType.Electric },
    ],
    requiresUserType: PokemonType.Electric,
    // Pokémon Champions makes it a punch.
    flags: { punch: true },
  },
  "gigaton-hammer": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "order-up": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Self,
        appliesIf: ConditionKind.CommanderNearby,
      },
    ],
    sheerForceBoost: true,
  },
  "revival-blessing": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    targetsFaintedAlly: true,
    // About one more turn to wait than after the slowest move.
    ctCost: CT_SLOWEST_MOVE * 2,
    // Never read on a living mon: the only targets are fainted allies.
    effects: [{ kind: EffectKind.ReviveOrHeal, revivePercent: 0.5, healPercent: 0 }],
    bypassAccuracy: true,
    bypassProtect: true,
  },
  "jungle-healing": {
    // Selve Salvatrice : soi et alliés dans le rayon 2, comme Prière Lunaire.
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.HealTarget, percent: 0.25, radius: 2 },
      { kind: EffectKind.CureTeamStatus, radius: 2 },
    ],
  },
  "jaw-lock": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.MutualTrap }],
  },
  "no-retreat": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      ...[
        StatName.Attack,
        StatName.Defense,
        StatName.SpAttack,
        StatName.SpDefense,
        StatName.Speed,
      ].map((stat) => ({
        kind: EffectKind.StatChange,
        stat,
        stages: 1,
        target: EffectTarget.Self,
      })),
      { kind: EffectKind.MarkLastStand },
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        turns: -1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  octolock: {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [
      {
        kind: EffectKind.Status,
        status: StatusType.Trapped,
        chance: 100,
        positionLinked: true,
        dropsPerTurn: [
          { stat: StatName.Defense, stages: -1 },
          { stat: StatName.SpDefense, stages: -1 },
        ],
      },
    ],
    effectTier: EffectTier.MajorStatus,
  },
  teatime: {
    targeting: { kind: TargetingKind.Zone, radius: 3 },
    effects: [{ kind: EffectKind.EverybodyEatsBerry }],
    bypassAccuracy: true,
  },
  "court-change": {
    // Change-Côté : les écrans sont portés par un Pokémon, l'échange se fait donc à deux.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.SwapAuras }],
    bypassAccuracy: true,
    bypassProtect: true,
  },
  "spicy-extract": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 2,
        target: EffectTarget.Targets,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -2,
        target: EffectTarget.Targets,
      },
    ],
    bypassAccuracy: true,
  },
  psyblade: {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
    fieldTerrainPowerBonus: {
      who: FieldTerrainBonusWho.Caster,
      terrain: FieldTerrain.Electric,
      multiplier: 1.5,
    },
  },
  "mighty-cleave": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage }],
    bypassProtect: true,
  },
  "tachyon-cutter": {
    targeting: { kind: TargetingKind.Slash },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
    bypassAccuracy: true,
  },
  "flower-trick": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [{ kind: EffectKind.Damage }],
    alwaysCrit: true,
    bypassAccuracy: true,
  },
  "matcha-gotcha": {
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Drain, fraction: 0.5 },
      { kind: EffectKind.Status, status: StatusType.Burned, chance: 20 },
    ],
  },
  "make-it-rain": {
    // Ruée d'Or : -2 comme dans Pokémon Champions (-1 en Écarlate et Violet).
    targeting: { kind: TargetingKind.Cone, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.SpAttack,
        stages: -2,
        target: EffectTarget.Self,
      },
    ],
  },
  "triple-dive": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage, hits: 3 }],
  },
  "ivy-cudgel": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 2 } },
    effects: [{ kind: EffectKind.Damage }],
    typeByUserForm: {
      "ogerpon-wellspring": PokemonType.Water,
      "ogerpon-hearthflame": PokemonType.Fire,
      "ogerpon-cornerstone": PokemonType.Rock,
    },
  },
  // Gladius Maximus et Aegis Maxima : Zacian et Zamazenta sous leur forme suprême, à la place de Tête de
  // Fer (`HELD_ITEM_FORMS`).
  "behemoth-blade": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "behemoth-bash": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.Damage }],
  },
  "mortal-spin": {
    targeting: { kind: TargetingKind.Zone, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Poisoned, chance: 100 },
      { kind: EffectKind.RemoveEntryHazards, radius: 1 },
      { kind: EffectKind.BreakFree },
    ],
  },
  "tidy-up": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      { kind: EffectKind.RemoveSubstitutes, radius: 3 },
      { kind: EffectKind.RemoveEntryHazards, radius: 3 },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Attack,
        stages: 1,
        target: EffectTarget.Self,
      },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Speed,
        stages: 1,
        target: EffectTarget.Self,
      },
    ],
    effectTier: EffectTier.MajorBuff,
  },
  doodle: {
    // Décalquage : sans drapeau `protect`, il passe Abri comme Imitation dans les jeux.
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [{ kind: EffectKind.ShareTargetAbility, radius: 2 }],
    bypassProtect: true,
  },
  // Lot 8c : partage des coups, Gravité, bouclier.
  "dragon-darts": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [{ kind: EffectKind.Damage, hits: 2 }],
    splitsHits: true,
  },
  "grav-apple": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.StatChange,
        stat: StatName.Defense,
        stages: -1,
        target: EffectTarget.Targets,
        chance: 100,
      },
    ],
    dynamicPower: { kind: DynamicPowerKind.TargetInGravity },
  },
  obstruct: {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.Obstruct }],
    effectTier: EffectTier.Reactive,
  },
  // Lot 9d : boucliers.
  "silk-trap": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.SilkTrap }],
    effectTier: EffectTier.Reactive,
  },
  "burning-bulwark": {
    targeting: { kind: TargetingKind.Self },
    effects: [{ kind: EffectKind.Defensive, defenseKind: DefensiveKind.BurningBulwark }],
    effectTier: EffectTier.Reactive,
  },
  "fillet-away": {
    targeting: { kind: TargetingKind.Self },
    effects: [
      {
        kind: EffectKind.BellyDrum,
        hpCostFraction: 0.5,
        stats: [StatName.Attack, StatName.SpAttack, StatName.Speed],
        stages: 2,
      },
    ],
  },
  // Lot 9f : états qui durent.
  "syrup-bomb": {
    targeting: { kind: TargetingKind.Blast, range: { min: 2, max: 4 }, radius: 1 },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.SyrupCovered, chance: 100 },
    ],
  },
  "salt-cure": {
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 3 } },
    effects: [
      { kind: EffectKind.Damage },
      { kind: EffectKind.Status, status: StatusType.Salted, chance: 100 },
    ],
  },
  "glaive-rush": {
    targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
    effects: [
      { kind: EffectKind.Damage },
      {
        kind: EffectKind.Status,
        status: StatusType.Exposed,
        chance: 100,
        target: EffectTarget.Self,
      },
    ],
  },
};
