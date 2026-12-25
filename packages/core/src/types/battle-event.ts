import type { AuraKind } from "../enums/aura-kind";
import type { BallOutcome } from "../enums/ball-outcome";
import type { BattleEventType } from "../enums/battle-event-type";
import type { DefensiveKind } from "../enums/defensive-kind";
import type { Direction } from "../enums/direction";
import type { EntryHazardKind } from "../enums/entry-hazard-kind";
import type { FieldGlobalKind } from "../enums/field-global-kind";
import type { FieldTerrain } from "../enums/field-terrain";
import type { ForfeitReason } from "../enums/forfeit-reason";
import type { HeldItemId } from "../enums/held-item-id";
import type { HitAndRunRetreatFallbackReason } from "../enums/hit-and-run-retreat-fallback-reason";
import type { MoveFailedReason } from "../enums/move-failed-reason";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { StatusImmuneReason } from "../enums/status-immune-reason";
import type { StatusType } from "../enums/status-type";
import type { TerrainType } from "../enums/terrain-type";
import type { Weather } from "../enums/weather";
import type { Position } from "./position";

export const AuraDissipatedReason = {
  Expired: "expired",
  CasterKo: "casterKo",
  /** Change-Côté (court-change) handed it to somebody else. */
  Swapped: "swapped",
} as const;
export type AuraDissipatedReason = (typeof AuraDissipatedReason)[keyof typeof AuraDissipatedReason];

/** Why a Pokémon's type changed (type-manip family) — drives the battle-log line. */
export const TypeChangeReason = {
  Conversion: "conversion",
  ConversionResist: "conversion-2",
  ReflectType: "reflect-type",
  Soak: "soak",
  BurnUp: "burn-up",
  DoubleShock: "double-shock",
  /** A talent changed the holder's type (Homochromie, Météo). */
  Ability: "ability",
  Camouflage: "camouflage",
  /** Halloween, Maléfice Sylvain: the last of `newTypes` is the one gained. */
  Added: "added",
} as const;
export type TypeChangeReason = (typeof TypeChangeReason)[keyof typeof TypeChangeReason];

/** Why a Pokémon's ability changed (ability-manip family, plan 153) — drives the battle-log line. */
export const AbilityChangeReason = {
  SetByMove: "set-by-move",
  GastroAcid: "gastro-acid",
  RolePlay: "role-play",
  SkillSwap: "skill-swap",
  Entrainment: "entrainment",
} as const;
export type AbilityChangeReason = (typeof AbilityChangeReason)[keyof typeof AbilityChangeReason];

export const ProtectionReason = {
  Mist: "mist",
  Safeguard: "safeguard",
  Substitute: "substitute",
  MistyTerrain: "misty_terrain",
  ElectricTerrain: "electric_terrain",
  HeldItem: "held_item",
  /** Brouhaha (uproar): the din of a nearby uproar prevents sleep (plan 149). */
  UproarNoise: "uproar_noise",
} as const;
export type ProtectionReason = (typeof ProtectionReason)[keyof typeof ProtectionReason];

export const SubstituteFailedReason = {
  AlreadyActive: "already_active",
  InsufficientHp: "insufficient_hp",
} as const;
export type SubstituteFailedReason =
  (typeof SubstituteFailedReason)[keyof typeof SubstituteFailedReason];

/** Where the stages of a stat change come from, for what copies them (Feuille Copieuse, Sac Fuite). */
export const StatChangeOrigin = {
  /** Lent by an aura (Intimidation), taken back once it ends. */
  Aura: "aura",
  /** A former change undone: end of an aura, Herbe Blanche, cancelled step. */
  GivenBack: "given_back",
  /** Raised for good by the holder's own item, which an aura woke (Orbe Frousse). */
  OwnItem: "own_item",
} as const;
export type StatChangeOrigin = (typeof StatChangeOrigin)[keyof typeof StatChangeOrigin];

export type BattleEvent =
  | { type: typeof BattleEventType.TurnStarted; pokemonId: string }
  | { type: typeof BattleEventType.TurnEnded; pokemonId: string }
  | {
      type: typeof BattleEventType.MoveStarted;
      attackerId: string;
      moveId: string;
      direction: Direction;
      /** The tile the caster aimed at (presentation: where a projectile or blast flies). */
      targetPosition: Position;
      /** Every tile the move resolves on, Blast interception included (presentation: effect footprint). */
      affectedTiles: Position[];
      /** B4 morph: the move actually resolved (Nature Power → psychic, Terrain Pulse type morph). */
      resolvedMoveId?: string;
      /** B4 Terrain Pulse: the type the move morphed into (for the "becomes type X" log). */
      resolvedType?: PokemonType;
    }
  | { type: typeof BattleEventType.PokemonMoved; pokemonId: string; path: Position[] }
  | {
      type: typeof BattleEventType.PokemonDashed;
      pokemonId: string;
      path: Position[];
      hitId?: string;
    }
  | {
      type: typeof BattleEventType.DamageDealt;
      targetId: string;
      amount: number;
      effectiveness: number;
      recoil?: boolean;
      /** HP given away for an effect (Queulonage), not damage: Repli Tactique ignores them. */
      isPaid?: true;
      /** Vampigraine's tick: the sower these HP go to (absent when it is no longer there to take them). */
      drainedBy?: string;
      absorbedBySubstitute?: number;
      /** OHKO hit (K.O. en un coup): the floating text shows "K.O.!" instead of the (max-HP) number. */
      ohko?: boolean;
      /** No effect because of a talent that has just said so (Lévitation, Garde Mystik). */
      isToldByAbility?: true;
    }
  | { type: typeof BattleEventType.StatusApplied; targetId: string; status: StatusType }
  | { type: typeof BattleEventType.StatusRemoved; targetId: string; status: StatusType }
  | {
      type: typeof BattleEventType.StatusImmune;
      targetId: string;
      status: StatusType;
      reason?: StatusImmuneReason;
    }
  | {
      type: typeof BattleEventType.StatChanged;
      targetId: string;
      stat: StatName;
      stages: number;
      origin?: StatChangeOrigin;
    }
  | { type: typeof BattleEventType.PokemonKo; pokemonId: string; countdownStart: number }
  | { type: typeof BattleEventType.PokemonEliminated; pokemonId: string }
  | {
      type: typeof BattleEventType.AdventureItemUsed;
      userId: string;
      itemId: string;
      targetPosition: Position;
      /** Le Pokémon de la case visée ; absent quand l'objet tombe sur une case vide. */
      targetId?: string;
      /** 0, sans `curedStatus` : l'objet est perdu sans effet. */
      hpRestored: number;
      curedStatus?: string;
    }
  | {
      type: typeof BattleEventType.BallThrown;
      throwerId: string;
      itemId: string;
      targetPosition: Position;
      /** Le Pokémon de la case visée ; absent quand la ball tombe sur une case vide. */
      targetId?: string;
      outcome: BallOutcome;
      /** Secousses avant l'échappée (0 à 3) ; 3 aussi quand la capture réussit, 0 sans sauvage. */
      shakes: number;
    }
  | {
      type: typeof BattleEventType.TrainerReturned;
      pokemonId: string;
      hp: number;
      position: Position;
    }
  /**
   * Un camp quitte la partie d'un bloc (plan 201). Émis **avant** les K.O. qu'il entraîne, pour que
   * ce qui les observe — journal, télémétrie — sache les qualifier au lieu de les prendre pour des
   * dégâts.
   */
  | {
      type: typeof BattleEventType.PlayerForfeited;
      playerId: string;
      /**
       * Pourquoi ce camp part (plan 202). Absent quand personne ne l'a dit — le journal retombe
       * alors sur une phrase neutre, ce qui vaut mieux que d'en inventer une.
       */
      reason?: ForfeitReason;
    }
  /**
   * Un camp vient de perdre son dernier Pokemon au combat (plan 210, lot D1).
   *
   * Émis à la frontière de la résolution, comme le verdict de victoire, et TOUJOURS avant lui : un
   * camp réanimé avant la frontière n'est jamais annoncé, et le dernier camp tombé l'est avant que
   * le vainqueur ne soit proclamé.
   */
  | { type: typeof BattleEventType.PlayerEliminated; playerId: string }
  | {
      type: typeof BattleEventType.PokemonRevived;
      pokemonId: string;
      hp: number;
      /** Vœu Soin (healing-wish, plan 147): the caster that sacrificed itself. */
      casterId: string;
      /** True when the target was KO'd (a revive); false when it was a living heal. */
      revived: boolean;
    }
  | { type: typeof BattleEventType.MoveMissed; attackerId: string; targetId: string }
  | {
      type: typeof BattleEventType.DefenseActivated;
      pokemonId: string;
      defenseKind: DefensiveKind;
    }
  | {
      type: typeof BattleEventType.ShieldBroken;
      attackerId: string;
      targetId: string;
      defenseKind: DefensiveKind;
    }
  | { type: typeof BattleEventType.DefenseCleared; pokemonId: string; defenseKind: DefensiveKind }
  | {
      type: typeof BattleEventType.DefenseTriggered;
      defenderId: string;
      defenseKind: DefensiveKind;
      blocked: boolean;
    }
  | { type: typeof BattleEventType.BattleEnded; winnerId: string | null }
  | { type: typeof BattleEventType.ConfusionTriggered; pokemonId: string }
  | {
      type: typeof BattleEventType.ConfusionRedirected;
      pokemonId: string;
      originalTarget?: string;
      newTarget?: string;
      originalDirection?: Direction;
      newDirection?: Direction;
    }
  | { type: typeof BattleEventType.ConfusionResisted; pokemonId: string }
  | { type: typeof BattleEventType.ConfusionFailed; pokemonId: string; reason: string }
  | { type: typeof BattleEventType.InfatuationTriggered; pokemonId: string; sourceId: string }
  | { type: typeof BattleEventType.InfatuationResisted; pokemonId: string; sourceId: string }
  | {
      type: typeof BattleEventType.KnockbackApplied;
      pokemonId: string;
      from: Position;
      to: Position;
    }
  | {
      type: typeof BattleEventType.KnockbackBlocked;
      pokemonId: string;
      reason: string;
    }
  | { type: typeof BattleEventType.AllOutAttack; attackerId: string; moveId: string }
  | { type: typeof BattleEventType.MagnitudeDrawn; attackerId: string; level: number }
  | {
      type: typeof BattleEventType.MultiHitComplete;
      attackerId: string;
      targetId: string;
      totalHits: number;
    }
  | { type: typeof BattleEventType.RechargeStarted; pokemonId: string }
  | { type: typeof BattleEventType.RechargeEnded; pokemonId: string }
  | {
      type: typeof BattleEventType.FallDamageDealt;
      pokemonId: string;
      amount: number;
      heightDiff: number;
    }
  | {
      type: typeof BattleEventType.WallImpactDealt;
      pokemonId: string;
      amount: number;
      heightDiff: number;
    }
  | {
      type: typeof BattleEventType.TerrainDamageDealt;
      pokemonId: string;
      terrain: TerrainType;
      amount: number;
    }
  | {
      type: typeof BattleEventType.TerrainStatusApplied;
      pokemonId: string;
      terrain: TerrainType;
      status: StatusType;
    }
  | {
      type: typeof BattleEventType.IceSlideApplied;
      pokemonId: string;
      from: Position;
      to: Position;
    }
  | {
      type: typeof BattleEventType.IceSlideCollision;
      sliderId: string;
      targetId: string;
      damage: number;
    }
  | { type: typeof BattleEventType.LethalTerrainKo; pokemonId: string; terrain: TerrainType }
  | { type: typeof BattleEventType.MoveCancelled; pokemonId: string; position: Position }
  | {
      type: typeof BattleEventType.AbilityActivated;
      pokemonId: string;
      abilityId: string;
      targetIds: string[];
    }
  | {
      type: typeof BattleEventType.HeldItemActivated;
      pokemonId: string;
      itemId: string;
      targetIds: string[];
      /** Esprit Frappeur throws the item at the one that holds it. */
      turnsOnHolder?: true;
    }
  | {
      type: typeof BattleEventType.HeldItemConsumed;
      pokemonId: string;
      itemId: string;
      /** Don Naturel spends its berry without eating it: Ruminant has nothing to chew again. */
      isUneaten?: true;
      /** Picore, Piqûre: the mon that ate this berry in its holder's place. */
      eatenById?: string;
    }
  | { type: typeof BattleEventType.ItemKnockedOff; pokemonId: string; itemId: string }
  | {
      type: typeof BattleEventType.ItemStolen;
      thiefId: string;
      victimId: string;
      itemId: string;
    }
  | {
      /** Handed over by Symbiose, or picked up by Ramassage once `fromId` had used it. */
      type: typeof BattleEventType.ItemPassedOn;
      fromId: string;
      toId: string;
      itemId: string;
    }
  | {
      type: typeof BattleEventType.ItemsSwapped;
      pokemonId: string;
      otherId: string;
      itemId?: string;
      otherItemId?: string;
    }
  | { type: typeof BattleEventType.ItemBurned; pokemonId: string; itemId: string }
  | { type: typeof BattleEventType.BerryEaten; eaterId: string; itemId: string }
  | { type: typeof BattleEventType.ItemRecycled; pokemonId: string; itemId: string }
  | { type: typeof BattleEventType.ItemFlung; pokemonId: string; itemId: string }
  | { type: typeof BattleEventType.ItemMoveFailed; pokemonId: string }
  | { type: typeof BattleEventType.CriticalHit; targetId: string }
  | { type: typeof BattleEventType.HpRestored; pokemonId: string; amount: number }
  | {
      type: typeof BattleEventType.WeatherSet;
      weather: Weather;
      turns: number;
      setterPokemonId?: string;
    }
  | { type: typeof BattleEventType.WeatherCleared; weather: Weather }
  | {
      type: typeof BattleEventType.WeatherDamage;
      pokemonId: string;
      amount: number;
      weather: Weather;
    }
  | {
      type: typeof BattleEventType.WeatherWar;
      previousWeather: Weather;
      newWeather: Weather;
      winnerPokemonId: string;
    }
  | { type: typeof BattleEventType.MoveCharging; pokemonId: string; moveId: string }
  | {
      type: typeof BattleEventType.Teleported;
      pokemonId: string;
      fromPosition: Position;
      toPosition: Position;
      targetTile: Position;
    }
  | {
      type: typeof BattleEventType.HitAndRunRetreat;
      pokemonId: string;
      fromPosition: Position;
      toPosition: Position;
    }
  | {
      type: typeof BattleEventType.HitAndRunRetreatFallback;
      pokemonId: string;
      reason: HitAndRunRetreatFallbackReason;
    }
  | {
      type: typeof BattleEventType.BatonPassed;
      casterId: string;
      targetId: string;
    }
  | {
      type: typeof BattleEventType.StatBoostsStolen;
      casterId: string;
      targetId: string;
    }
  | { type: typeof BattleEventType.Flinched; pokemonId: string }
  /** Aventure : un Pokémon d'une autre région, de trop haut niveau, n'écoute pas (decision-1212). */
  | { type: typeof BattleEventType.OrderIgnored; pokemonId: string }
  | {
      type: typeof BattleEventType.AuraPosted;
      casterId: string;
      kind: AuraKind;
      durationRounds: number;
    }
  | {
      type: typeof BattleEventType.AuraDissipated;
      casterId: string;
      kind: AuraKind;
      reason: AuraDissipatedReason;
    }
  | {
      type: typeof BattleEventType.AuraBroken;
      casterId: string;
      kind: AuraKind;
      breakerId: string;
      /** Absent when a talent did it (Brise-Barrière). */
      breakerMoveId?: string;
    }
  | {
      type: typeof BattleEventType.FieldTerrainPosted;
      casterId: string;
      kind: FieldTerrain;
      anchor: Position;
      tiles: Position[];
      durationTurns: number;
    }
  | {
      type: typeof BattleEventType.FieldTerrainExpired;
      casterId: string;
      kind: FieldTerrain;
    }
  | {
      type: typeof BattleEventType.DashBlockedByPsychicTerrain;
      pokemonId: string;
      blockedAt: Position;
    }
  | {
      type: typeof BattleEventType.DistortionPosted;
      casterId: string;
      anchor: Position;
      tiles: Position[];
      durationTurns: number;
    }
  | {
      type: typeof BattleEventType.DistortionExpired;
      casterId: string;
    }
  | {
      type: typeof BattleEventType.FieldGlobalPosted;
      casterId: string;
      kind: FieldGlobalKind;
      anchor: Position;
      tiles: Position[];
      durationTurns: number;
    }
  | {
      type: typeof BattleEventType.FieldGlobalExpired;
      casterId: string;
      kind: FieldGlobalKind;
    }
  | {
      type: typeof BattleEventType.TailwindSet;
      casterId: string;
      direction: Direction;
      turns: number;
    }
  | { type: typeof BattleEventType.TailwindEnded; casterId: string }
  | {
      type: typeof BattleEventType.GravityMoveBlocked;
      pokemonId: string;
      moveId: string;
    }
  | {
      type: typeof BattleEventType.EntryHazardPosted;
      kind: EntryHazardKind;
      tile: Position;
      layers: number;
    }
  | {
      type: typeof BattleEventType.EntryHazardTriggered;
      pokemonId: string;
      kind: EntryHazardKind;
      tile: Position;
      /** HP lost (Picots / Pièges de Roc). */
      damage?: number;
      /** Status inflicted (Pics Toxik → Poisoned / BadlyPoisoned). */
      status?: StatusType;
      /** Speed stages dropped (Toile Gluante, negative). */
      speedStages?: number;
    }
  | {
      type: typeof BattleEventType.EntryHazardRemoved;
      tiles: Position[];
    }
  | {
      type: typeof BattleEventType.EntryHazardAbsorbed;
      pokemonId: string;
      tile: Position;
    }
  | {
      type: typeof BattleEventType.StatChangeBlocked;
      pokemonId: string;
      stat: StatName;
      reason: ProtectionReason;
      protectingCasterId?: string;
    }
  | {
      type: typeof BattleEventType.StatusBlocked;
      pokemonId: string;
      status: StatusType;
      reason: ProtectionReason;
      protectingCasterId?: string;
    }
  | {
      type: typeof BattleEventType.SubstitutePosted;
      pokemonId: string;
      hp: number;
      /** What the holder paid for it: nothing for the ally Queulonage shelters. */
      hpLost: number;
    }
  | {
      type: typeof BattleEventType.SubstituteDamaged;
      pokemonId: string;
      damage: number;
      remaining: number;
    }
  | {
      type: typeof BattleEventType.SubstituteBroken;
      pokemonId: string;
      breakerId: string;
      breakerMoveId: string;
    }
  | {
      type: typeof BattleEventType.SubstituteFailed;
      pokemonId: string;
      reason: SubstituteFailedReason;
    }
  | {
      type: typeof BattleEventType.TauntBlocked;
      pokemonId: string;
      moveId: string;
    }
  | {
      type: typeof BattleEventType.MoveDisabled;
      pokemonId: string;
      moveId: string;
      turns: number;
    }
  | {
      type: typeof BattleEventType.MoveEncored;
      pokemonId: string;
      moveId: string;
      turns: number;
    }
  | {
      type: typeof BattleEventType.DisableBlocked;
      pokemonId: string;
      moveId: string;
    }
  | {
      type: typeof BattleEventType.EncoreBlocked;
      pokemonId: string;
      moveId: string;
    }
  | {
      type: typeof BattleEventType.DisableFailed;
      pokemonId: string;
    }
  | {
      type: typeof BattleEventType.EncoreFailed;
      pokemonId: string;
    }
  | {
      type: typeof BattleEventType.WishPosted;
      casterId: string;
      targetId: string;
    }
  | {
      type: typeof BattleEventType.WishHealed;
      pokemonId: string;
      amount: number;
    }
  | {
      type: typeof BattleEventType.MoveFailed;
      attackerId: string;
      moveId: string;
      /** Reactive-charge family (plan 150): why the move fizzled (Mitra-Poing struck / Carapiège not armed). */
      reason?: MoveFailedReason;
    }
  | {
      type: typeof BattleEventType.FocusInterrupted;
      pokemonId: string;
      moveId: string;
    }
  | {
      type: typeof BattleEventType.BeakBlastBurn;
      /** The charging Bec-Canon user whose beak burned the attacker. */
      pokemonId: string;
      /** The mon that made contact and got burned. */
      targetId: string;
    }
  | {
      type: typeof BattleEventType.ShellTrapArmed;
      pokemonId: string;
    }
  | { type: typeof BattleEventType.Imprisoned; pokemonId: string }
  | { type: typeof BattleEventType.ImprisonFailed; pokemonId: string }
  | { type: typeof BattleEventType.HealPrevented; pokemonId: string }
  | { type: typeof BattleEventType.SpiteApplied; pokemonId: string; ctPenalty: number }
  | { type: typeof BattleEventType.SpiteFailed; pokemonId: string }
  | {
      type: typeof BattleEventType.FutureSightPosted;
      casterId: string;
      tile: Position;
    }
  | { type: typeof BattleEventType.FutureSightFailed; attackerId: string }
  | {
      type: typeof BattleEventType.FutureSightStruck;
      casterId: string;
      tile: Position;
      /** Per-occupant hits of the landing AoE (empty if the locked area was vacated). */
      hits: { pokemonId: string; damage: number; fainted: boolean }[];
    }
  | {
      type: typeof BattleEventType.PerishAuraPosted;
      casterId: string;
      radius: number;
      turns: number;
    }
  | { type: typeof BattleEventType.PerishAuraTick; casterId: string; turns: number }
  | { type: typeof BattleEventType.PerishKo; pokemonId: string }
  | {
      type: typeof BattleEventType.PainSplitApplied;
      casterId: string;
      targetId: string;
      pooledHp: number;
    }
  | {
      type: typeof BattleEventType.EndeavorApplied;
      attackerId: string;
      targetId: string;
      damage: number;
    }
  | { type: typeof BattleEventType.EndeavorFailed; attackerId: string }
  | {
      type: typeof BattleEventType.SuperFangApplied;
      attackerId: string;
      targetId: string;
      damage: number;
    }
  | { type: typeof BattleEventType.SmackedDown; targetId: string }
  | { type: typeof BattleEventType.HelpingHandPosted; casterId: string; targetId: string }
  | { type: typeof BattleEventType.HelpingHandConsumed; pokemonId: string }
  | {
      type: typeof BattleEventType.FormChanged;
      pokemonId: string;
      /** Sprite to show from now on: the visual form, or the definition id back to the base form. */
      formId: string;
      /** Its HP once changed, when the form has another maximum (Zygarde). */
      hp?: { current: number; max: number };
      /** The starting form given back by a K.O.: nothing to announce. */
      isAfterKo?: true;
    }
  | {
      type: typeof BattleEventType.MegaEvolved;
      pokemonId: string;
      /** The Mega it becomes. */
      definitionId: string;
      /** The stone it took, if it needed one. */
      heldItemId?: HeldItemId;
    }
  | {
      type: typeof BattleEventType.TypeChanged;
      pokemonId: string;
      newTypes: PokemonType[];
      reason: TypeChangeReason;
    }
  | {
      type: typeof BattleEventType.MoveCopied;
      pokemonId: string;
      /** The source move slot that was overwritten (mimic / sketch). */
      slotMoveId: string;
      /** The move id copied into the slot (the target's last used move). */
      copiedMoveId: string;
    }
  | { type: typeof BattleEventType.MoveCopyFailed; pokemonId: string; moveId: string }
  | { type: typeof BattleEventType.StatStagesReset; pokemonIds: string[] }
  | { type: typeof BattleEventType.StatStagesCopied; casterId: string; targetId: string }
  | { type: typeof BattleEventType.StatStagesInverted; targetId: string }
  | {
      type: typeof BattleEventType.StatStagesSwapped;
      casterId: string;
      targetId: string;
      stats: StatName[];
    }
  | { type: typeof BattleEventType.SpeedSwapped; casterId: string; targetId: string }
  | {
      type: typeof BattleEventType.FinalGambitApplied;
      attackerId: string;
      targetId: string;
      damage: number;
    }
  | { type: typeof BattleEventType.ReviveOrHealFailed; casterId: string }
  | { type: typeof BattleEventType.DestinyBondPosted; casterId: string }
  | { type: typeof BattleEventType.DestinyBondTriggered; casterId: string; victimId: string }
  | { type: typeof BattleEventType.GrudgePosted; casterId: string }
  | {
      type: typeof BattleEventType.GrudgeTriggered;
      casterId: string;
      attackerId: string;
      moveId: string;
    }
  | { type: typeof BattleEventType.OneHitKo; targetId: string }
  | {
      type: typeof BattleEventType.LockInStarted;
      pokemonId: string;
      moveId: string;
      turns: number;
    }
  | { type: typeof BattleEventType.CritStageRaised; targetId: string; stages: number }
  | { type: typeof BattleEventType.GuaranteedCritArmed; pokemonId: string }
  | {
      type: typeof BattleEventType.AbilityChanged;
      pokemonId: string;
      /** The new effective ability id, or undefined when the ability was suppressed (Suc Digestif). */
      abilityId?: string;
      reason: AbilityChangeReason;
    }
  | { type: typeof BattleEventType.Cursed; casterId: string; targetId: string; hpLost: number }
  | {
      type: typeof BattleEventType.CurseDamage;
      targetId: string;
      amount: number;
      sourceId?: string;
    }
  | { type: typeof BattleEventType.SaltDamage; targetId: string; amount: number }
  | { type: typeof BattleEventType.Drowsy; targetId: string }
  | {
      type: typeof BattleEventType.BellyDrumUsed;
      pokemonId: string;
      hpLost: number;
      stats: readonly StatName[];
    }
  | { type: typeof BattleEventType.MagnetRisePosted; pokemonId: string; turns: number }
  | { type: typeof BattleEventType.MagnetRiseEnded; pokemonId: string }
  | {
      type: typeof BattleEventType.DrewAttention;
      casterId: string;
      /** Enemies that actually pivoted (powder-immune ones excluded for Poudre Fureur). */
      affectedIds: string[];
    }
  | { type: typeof BattleEventType.PromotedToActNext; casterId: string; targetId: string }
  | {
      type: typeof BattleEventType.AlliesSwapped;
      casterId: string;
      allyId: string;
      casterPosition: Position;
      allyPosition: Position;
    }
  | {
      type: typeof BattleEventType.Transformed;
      /** The mon that transformed. */
      pokemonId: string;
      /** The species it copied — drives the renderer's sprite swap. */
      intoDefinitionId: string;
      /** The copied move ids (the new selectable kit). */
      moveIds: string[];
    }
  | { type: typeof BattleEventType.Stockpiled; pokemonId: string; count: number }
  | { type: typeof BattleEventType.StockpileReleased; pokemonId: string }
  | {
      type: typeof BattleEventType.GuardSplit;
      casterId: string;
      targetId: string;
      defense: number;
      spDefense: number;
    }
  | {
      type: typeof BattleEventType.PowerSplit;
      casterId: string;
      targetId: string;
      attack: number;
      spAttack: number;
    }
  | { type: typeof BattleEventType.WeightReduced; pokemonId: string }
  | { type: typeof BattleEventType.AttackDefenseSwapped; pokemonId: string }
  | { type: typeof BattleEventType.DemotedToActLast; casterId: string; targetId: string }
  | {
      type: typeof BattleEventType.MoveBounced;
      pokemonId: string;
      attackerId: string;
      moveId: string;
    }
  | {
      type: typeof BattleEventType.MoveSnatched;
      snatcherId: string;
      casterId: string;
      moveId: string;
    }
  | { type: typeof BattleEventType.ArenaTrapped; pokemonId: string }
  | { type: typeof BattleEventType.ArenaReleased; pokemonId: string };
