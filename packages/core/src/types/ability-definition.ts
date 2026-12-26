import type { AbilityHandlerRegistry } from "../battle/ability-handler-registry";
import type { HeldItemHandlerRegistry } from "../battle/held-item-handler-registry";
import type { FieldTerrain } from "../enums/field-terrain";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { StatusType } from "../enums/status-type";
import type { Weather } from "../enums/weather";
import type { BattleEvent } from "./battle-event";
import type { BattleState } from "./battle-state";
import type { LocalizedText } from "./localized-text";
import type { MoveDefinition } from "./move-definition";
import type { PokemonInstance } from "./pokemon-instance";
import type { StatusRules } from "./status-rules";

export interface DamageModifyContext {
  self: PokemonInstance;
  opponent: PokemonInstance;
  move: MoveDefinition;
  isAttacker: boolean;
  attackerTypes: PokemonType[];
  defenderTypes: PokemonType[];
  effectiveness: number;
  isCrit: boolean;
  /** Effective weather at resolution time (None if a weather-suppressing ability is active). */
  weather: Weather;
  /** `weather` as `self` feels it: no sun nor rain under a Parapluie Solide. */
  feltWeather: Weather;
  /** True if the opponent has already acted before this move in the current action sequence. */
  targetAlreadyActed: boolean;
}

export interface AfterDamageContext {
  self: PokemonInstance;
  attacker: PokemonInstance;
  move: MoveDefinition;
  damageDealt: number;
  /** Registries, for a reaction that has to go through other Pokémon's abilities and items (Effilochage). */
  abilityRegistry?: AbilityHandlerRegistry;
  itemRegistry?: HeldItemHandlerRegistry;
  /** Effective types of any Pokémon on the field (Effilochage reaches beyond the attacker). */
  typesOf?: (pokemon: PokemonInstance) => PokemonType[];
  /** HP the hit actually took (the damage capped by the HP the holder had left). */
  hpLost: number;
  wasAtMaxHp: boolean;
  isCrit: boolean;
  state: BattleState;
  selfTypes: PokemonType[];
  attackerTypes: PokemonType[];
  random: () => number;
  /** True when the attacker holds Pare-Effet: contact-triggered reactions must not fire. */
  contactNullified?: boolean;
  /** Garde Magik (magic-guard): the attacker takes no retaliation damage. */
  attackerIgnoresIndirectDamage: boolean;
  /** How long a sleep lasts (Pose Spore). */
  statusRules?: StatusRules;
}

export interface AfterDamageDealtContext {
  self: PokemonInstance;
  target: PokemonInstance;
  move: MoveDefinition;
  damageDealt: number;
  state: BattleState;
  selfTypes: PokemonType[];
  targetTypes: PokemonType[];
  random: () => number;
  abilityRegistry?: AbilityHandlerRegistry;
  itemRegistry?: HeldItemHandlerRegistry;
}

export interface AfterAttackContext {
  self: PokemonInstance;
  move: MoveDefinition;
  /** The mons the attack reached themselves (no Clone in between), fastest first. */
  struck: readonly PokemonInstance[];
  /** The holder had an item in hand when it attacked, even spent since (Joyau, Dégommage). */
  heldItemAtStart: boolean;
}

export interface AfterStatusContext {
  self: PokemonInstance;
  source: PokemonInstance | null;
  status: StatusType;
  state: BattleState;
  selfTypes: PokemonType[];
  sourceTypes: PokemonType[];
  random: () => number;
  abilityRegistry?: AbilityHandlerRegistry;
}

export interface StatusBlockContext {
  self: PokemonInstance;
  status: StatusType;
  source: PokemonInstance | null;
  /** Effective weather at infliction time, as `self` feels it (no sun nor rain under a Parapluie Solide). */
  weather: Weather;
}

export interface MoveImmunityContext {
  self: PokemonInstance;
  move: MoveDefinition;
}

export interface AbilityAccuracyContext {
  self: PokemonInstance;
  target: PokemonInstance;
  move: MoveDefinition;
}

export interface AbilityEvasionContext {
  /** The defender (ability holder) being targeted. */
  self: PokemonInstance;
  /** The attacker whose move accuracy is being checked. */
  target: PokemonInstance;
  move: MoveDefinition;
}

export interface DrainAttemptContext {
  /** The drained Pokemon (the ability holder). */
  self: PokemonInstance;
  /** The attacker that would heal from the drain. */
  attacker: PokemonInstance;
  /** HP the attacker would have recovered. */
  drainAmount: number;
}

export interface DrainAttemptResult {
  redirect: boolean;
  events: BattleEvent[];
}

export interface StatusDurationContext {
  self: PokemonInstance;
  status: StatusType;
  duration: number;
}

export interface StatChangeBlockContext {
  self: PokemonInstance;
  stat: StatName;
  stages: number;
  source: PokemonInstance | null;
  /** Lowers the source's stat in place of the holder's (Armure Miroir); absent on a drop sent back. */
  bounceBack?: () => BattleEvent[];
}

export interface AbilityStatLoweredContext {
  self: PokemonInstance;
  stat: StatName;
  stages: number;
  source: PokemonInstance | null;
}

export interface TypeImmunityContext {
  self: PokemonInstance;
  moveType: PokemonType;
  /** Myria-Flèches: floating is no shelter. */
  hitsAirborne?: boolean;
}

export interface AfterKOContext {
  self: PokemonInstance;
  target: PokemonInstance;
  move: MoveDefinition;
  state: BattleState;
}

export interface BattleStartContext {
  self: PokemonInstance;
  state: BattleState;
  pokemonTypesMap: Map<string, PokemonType[]>;
  abilityRegistry: AbilityHandlerRegistry | undefined;
}

export interface LastHitContext {
  self: PokemonInstance;
  hpLost: number;
}

export interface AuraCheckContext {
  self: PokemonInstance;
  state: BattleState;
  pokemonTypesMap: Map<string, PokemonType[]>;
  /**
   * Registries of the affected Pokemon's ability and held item (plan 227): Intimidation runs the
   * same stat-drop blockers as a move (Corps Sain, Talisman Sain…) and wakes Acharné / Battant.
   */
  abilityRegistry: AbilityHandlerRegistry | undefined;
  itemRegistry: HeldItemHandlerRegistry | undefined;
  /**
   * Effective weather at check time, for `onStatusBlocked` (None if suppressed). A function: the
   * aura pass runs after every action, and only a fresh Intimidation target ever needs it.
   */
  readWeather: () => Weather;
  /** `readWeather` as `self` feels it: no sun nor rain under a Parapluie Solide. */
  readFeltWeather: () => Weather;
}

export interface BlockResult {
  blocked: boolean;
  events: BattleEvent[];
}

export interface DurationModifyResult {
  duration: number;
  events: BattleEvent[];
}

export interface AbilityEndTurnContext {
  self: PokemonInstance;
  state: BattleState;
  random: () => number;
  /** Effective weather (None if a weather-suppressing ability like Ciel Gris is active). */
  weather: Weather;
  /** `weather` as `self` feels it: no sun nor rain under a Parapluie Solide. */
  feltWeather: Weather;
}

export interface AbilityFlinchContext {
  self: PokemonInstance;
  state: BattleState;
}

export interface AbilityHandler {
  id: string;
  /**
   * True if Brise Moule (mold-breaker) ignores this ability while attacking.
   * Mirrors Showdown's `breakable` ability flag (injected from the reference by load-abilities).
   * Defensive abilities that hinder a move's execution are breakable; reactive abilities
   * (Statik, Corps Ardent, …) are not. Read by `resolveDefensiveAbility`.
   */
  breakable?: boolean;
  /**
   * True if this ability cannot be suppressed by Suc Digestif (gastro-acid) — Showdown's
   * `unsuppressable` flag (injected from the reference by load-abilities). No Gen 1 roster ability is
   * unsuppressable in practice, but the gate is honoured for correctness. Read by `handleSuppressAbility`.
   */
  unsuppressable?: boolean;
  /** Imitation and Décalquage can't copy it (Showdown's `failroleplay`, injected from the reference). */
  uncopyable?: boolean;
  /** Échange and Âme Vagabonde can't move it (Showdown's `failskillswap`), though it can be suppressed. */
  unswappable?: boolean;
  /** A Morphing copy gets it but it does nothing (Showdown's `notransform`, injected from the reference). */
  inertOnCopy?: boolean;
  blocksIndirectDamage?: boolean;
  blocksRecoil?: boolean;
  preventsCrit?: boolean;
  accuracyMultiplier?: number;
  /** The holder's moves pay no heed to the target's evasion stages (Œil Révélateur). */
  ignoresEvasion?: boolean;
  targetedCtBonus?: number;
  weatherSpeedBoost?: { weather: Weather; multiplier: number };
  /** Speed (CT) multiplier while the holder's tile bears this terrain, even off the ground (Surf Caudal). */
  terrainSpeedBoost?: { terrain: FieldTerrain; multiplier: number };
  weatherEvasionBoost?: { weather: Weather; stages: number };
  /** `turns` 0: the weather stands as long as a holder of the talent does (Souffle Delta). */
  weatherAutoSetter?: { weather: Weather; turns: number };
  /** Field terrain posted around the holder at battle start (Créa-Élec, Créa-Psy, Créa-Herbe, Créa-Brume). */
  terrainAutoSetter?: FieldTerrain;
  /** The holder's moves always crit a poisoned target (Cruauté). Read by `effectiveCritChance`. */
  critsAgainstPoisoned?: boolean;
  /** The holder can poison Poison- and Steel-type Pokémon (Corrosion). Read by `handle-status`. */
  poisonsAnyType?: boolean;
  /**
   * The holder cannot be moved by an enemy's effect: knockback, phazing back to spawn (Hurlement,
   * Cyclone, Projection) and the Carton Rouge eject (Ventouse). Read by `resistsForcedDisplacement`.
   */
  resistsForcedDisplacement?: boolean;
  /** Crit stages added to every move the holder uses (Chanceux). Read by `effectiveCritChance`. */
  critStageBonus?: number;
  /**
   * Multiplier on the Charge Time cost of the holder's status moves (Farceur, 0.75: the grid has no
   * priority, so the canon +1 becomes a cheaper turn). Read by `BattleEngine.moveCtBaseCost`.
   */
  statusMoveCtMultiplier?: number;
  /**
   * Multiplier on the Charge Time cost of one move, for a condition that depends on the move and the
   * holder (Ailes Bourrasque: Flying moves at full HP). Read by `BattleEngine.moveCtBaseCost`.
   */
  moveCtMultiplierFor?: (holder: PokemonInstance, move: MoveDefinition) => number;
  /**
   * Priority the talent adds to one move in the games (Farceur, Ailes Bourrasque, Prioguérison): for
   * `priorityGuardOf` alone, the grid pays it in Charge Time.
   */
  movePriorityBonusFor?: (holder: PokemonInstance, move: MoveDefinition) => number;
  /** The holder's status moves have no effect on Dark-type enemies (Farceur's canon counter). */
  statusMovesFailOnDark?: boolean;
  /**
   * The holder bounces an enemy's reflectable status move back at its caster (Miroir Magik). A zone
   * move is bounced once, at the caster only. Read by the BattleEngine target loop.
   */
  reflectsStatusMoves?: boolean;
  /** Stat-stage changes a move applies to the holder are inverted (Contestation). Read by `handleStatChange`. */
  invertsStatChanges?: boolean;
  /**
   * The holder ignores the moves of its own allies (Télépathe: an ally's zone no longer hits it).
   * Read by the BattleEngine target loop.
   */
  ignoresAllyMoves?: boolean;
  /**
   * Foes' priority moves have no effect on the holder nor on its teammates within 2 tiles (Corps
   * Coloré, Prestance Royale, Armure Caudale). Read by `priorityGuardOf`.
   */
  guardsSideFromPriority?: boolean;
  /** Falling to half its HP or less sends the holder home (Repli Tactique, Escampette). Read by the engine. */
  withdrawsAtHalfHp?: boolean;
  /** Par Ici and Poudre Fureur don't turn the holder around (Propulseur, Nerfs d'Acier). */
  ignoresRedirection?: boolean;
  /** The holder also gains what the foes within 3 tiles gain (Opportuniste). Read by `statChangeItemReactions`. */
  copiesFoeStatRises?: boolean;
  /** Speed (CT) multiplier applied while the holder carries a major status (Pied Véloce). */
  statusSpeedBoost?: { multiplier: number };
  /** Vaccin, Insomnia…: statuses its `onAuraCheck` cures as soon as the holder carries them. */
  shedsStatuses?: readonly StatusType[];
  suppressesWeatherEffects?: boolean;
  /** Envelocape, Voile Sable, Baigne Sable, Force Sable: the sandstorm does not hurt the holder. */
  immuneToWeatherDamage?: boolean;
  /**
   * Only super-effective damaging moves can hit the holder (Garde Mystik). Read by the type-immunity
   * pass of `effect-processor`. Indirect damage (status, weather, terrain) still applies.
   */
  blocksNonSuperEffective?: boolean;
  /**
   * After each move the holder uses, its next turn is a loafing turn: it may move but not act, the
   * same lock as a recharge (Absentéisme). Read by `BattleEngine` after a move resolves.
   */
  loafsAfterMove?: boolean;
  /** Multiplier on the Charge Time cost of every move the holder uses (Frein). */
  moveCtMultiplier?: number;
  /**
   * The holder's moves become Normal-type, damaging ones with ×1.2 power (Normalise). Applied by
   * `BattleEngine.resolveEffectiveMove`, so preview, legality and execution agree.
   */
  convertsMovesToNormal?: boolean;
  /**
   * The holder's Normal moves take this type, damaging ones with ×1.2 power (Peau Gelée, Peau
   * Féérique). Applied next to `convertsMovesToNormal` in `BattleEngine.resolveEffectiveMove`.
   */
  convertsNormalMovesTo?: PokemonType;
  /** The holder's sound moves take this type, power unchanged (Hydrata-Son). Read like `convertsNormalMovesTo`. */
  convertsSoundMovesTo?: PokemonType;
  /** The holder's moves are no contact at all (Longue Portée). Read like `convertsNormalMovesTo`. */
  movesAvoidContact?: boolean;
  /** The first move the holder uses is the only one left to it, as with a Choice item (Entêtement). */
  locksMove?: boolean;
  /** Chance that a turn ended on an attack costs half its Charge Time (Tir Vif). */
  attackCtHalveChance?: number;
  /** The holder's contact moves go through Abri and Détection (Poing Invisible). Read by `resolveEffectiveMove`. */
  contactBypassesProtect?: boolean;
  /** Share of the damage left to those moves on a protected target, all of it by default (Transperceuse). */
  guardedDamageShare?: number;
  /** The holder uses its moves as under the sun, whatever the weather (Méga-Soleil). Read by `weatherOfMoves`. */
  movesFeelSun?: boolean;
  /** Share of the damage a second strike deals after the holder's single-target attacks (Amour Filial). Read by `resolveEffectiveMove`. */
  secondStrikeShare?: number;
  /** Before each move, the holder takes that move's type (Protéen). Read by `BattleEngine.executeUseMove`. */
  adoptsMoveType?: boolean;
  /** Poison heals 1/8 max HP per tick instead of hurting (Soin Poison). Read by the status tick. */
  healsFromPoison?: boolean;
  /** Burn hurts 1/32 max HP per tick instead of 1/16 (Ignifugé). Read by the status tick. */
  halvesBurnDamage?: boolean;
  /** Stat-stage changes a move applies to the holder are doubled (Simple). Read by `handleStatChange`. */
  doublesStatChanges?: boolean;
  /**
   * For this many of the holder's own turns, its Speed (CT gain) is halved (Début Calme; the Attack
   * half lives in its `onDamageModify`). Counted by `PokemonInstance.abilityTurnCounter`.
   */
  slowStartTurns?: number;
  onAccuracyOverride?: () => boolean;
  onAccuracyModify?: (context: AbilityAccuracyContext) => number;
  onEvasionModify?: (context: AbilityEvasionContext) => number;
  onMoveImmunity?: (context: MoveImmunityContext) => BlockResult;
  onDrainAttempt?: (context: DrainAttemptContext) => DrainAttemptResult;
  onAfterKO?: (context: AfterKOContext) => BattleEvent[];
  onDamageModify?: (context: DamageModifyContext) => number;
  onAfterDamageReceived?: (context: AfterDamageContext) => BattleEvent[];
  /** Once per move, on its last hit, with the HP they took together (Courroupace, Folle Furie). */
  onAfterLastHit?: (context: LastHitContext) => BattleEvent[];
  /** `onAfterDamageReceived` or `onAfterLastHit` waits for the end of the hit: Sans Limite can silence it. */
  isSilencedBySheerForce?: boolean;
  onAfterDamageDealt?: (context: AfterDamageDealtContext) => BattleEvent[];
  /** Once per attack, when the move and all it set off are over (Magicien). */
  onAfterAttack?: (context: AfterAttackContext) => BattleEvent[];
  onAfterStatusReceived?: (context: AfterStatusContext) => BattleEvent[];
  onStatusBlocked?: (context: StatusBlockContext) => BlockResult;
  onStatusDurationModify?: (context: StatusDurationContext) => DurationModifyResult;
  onStatChangeBlocked?: (context: StatChangeBlockContext) => BlockResult;
  onAfterStatLowered?: (context: AbilityStatLoweredContext) => BattleEvent[];
  onTypeImmunity?: (context: TypeImmunityContext) => BlockResult;
  /** The form the holder joins the battle in, before anyone's turn order is worked out (Banc). */
  entryForm?: (self: PokemonInstance) => string | undefined;
  /**
   * The form the holder takes before it uses `move`, on the turn it winds it up if it has one (Déclic
   * Tactique, Plongée with Dégobage). The forecast reads it too.
   */
  formForMove?: (self: PokemonInstance, move: MoveDefinition) => string | undefined;
  onBattleStart?: (context: BattleStartContext) => BattleEvent[];
  onAuraCheck?: (context: AuraCheckContext) => BattleEvent[];
  onEndTurn?: (context: AbilityEndTurnContext) => BattleEvent[];
  onFlinch?: (context: AbilityFlinchContext) => BattleEvent[];
}

export interface AbilityDefinition extends AbilityHandler {
  name: LocalizedText;
  shortDescription: LocalizedText;
}
