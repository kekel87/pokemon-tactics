import type { AbilityHandlerRegistry } from "../battle/ability-handler-registry";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { StatusType } from "../enums/status-type";
import type { TerrainType } from "../enums/terrain-type";
import type { DamageModifyContext } from "./ability-definition";
import type { BattleEvent } from "./battle-event";
import type { BattleState } from "./battle-state";
import type { GrantedMoveType } from "./granted-move-type";
import type { LocalizedText } from "./localized-text";
import type { MoveDefinition } from "./move-definition";
import type { PokemonInstance } from "./pokemon-instance";

export interface ItemReactionResult {
  events: BattleEvent[];
  consumeItem: boolean;
}

export interface ItemBlockResult {
  blocked: boolean;
  events: BattleEvent[];
}

export interface CritStageContext {
  self: PokemonInstance;
  move: MoveDefinition;
}

export interface AfterMoveDamageDealtContext {
  attacker: PokemonInstance;
  move: MoveDefinition;
  /** 0 when every hit of the move broke on a shell (Fantômasque, Tête de Gel). */
  damageDealt: number;
}

export interface AfterItemDamageContext {
  target: PokemonInstance;
  attacker: PokemonInstance;
  move: MoveDefinition;
  damageDealt: number;
  wasAtMaxHp: boolean;
  isSuperEffective: boolean;
  isContact: boolean;
  /** Garde Magik (magic-guard): the attacker takes no retaliation damage. */
  attackerIgnoresIndirectDamage: boolean;
  /** The holder stands on Champ Brumeux: it can't be confused, not even by its own berry. */
  isOnMistyTerrain: boolean;
}

export interface ItemEndTurnContext {
  pokemon: PokemonInstance;
  state: BattleState;
  selfTypes: PokemonType[];
  abilityRegistry?: AbilityHandlerRegistry;
}

export interface ItemTerrainContext {
  pokemon: PokemonInstance;
  terrain: TerrainType;
}

export interface ItemCtGainContext {
  pokemon: PokemonInstance;
}

export interface ItemAccuracyContext {
  self: PokemonInstance;
  target: PokemonInstance;
  move: MoveDefinition;
}

export interface ItemMoveImmunityContext {
  self: PokemonInstance;
  move: MoveDefinition;
}

export interface ItemTypeImmunityContext {
  self: PokemonInstance;
  moveType: PokemonType;
  /** Myria-Flèches: floating is no shelter. */
  hitsAirborne?: boolean;
}

export interface ItemStatChangeBlockContext {
  self: PokemonInstance;
  stat: StatName;
  stages: number;
  source: PokemonInstance | null;
}

export interface ItemAfterMoveUseContext {
  self: PokemonInstance;
  move: MoveDefinition;
}

export interface HeldItemHandler {
  id: string;
  /** True for berries. Tension (unnerve) suppresses berry consumption while a living enemy carries it. */
  isBerry?: boolean;
  /** Plates, Drives, berries: the type that Jugement, Techno-Buster or Don Naturel takes from it. */
  grantedMoveType?: GrantedMoveType;
  /** A Gem (Joyau): spent on its first damaging move of its type; Calcination burns it like a berry. */
  isGem?: boolean;
  onDamageModify?: (context: DamageModifyContext) => number;
  /** Baies de résistance: true when the holder eats the berry to soften this very hit. */
  softensHit?: (moveType: PokemonType, isSuperEffective: boolean) => boolean;
  onCritStageBoost?: (context: CritStageContext) => number;
  /**
   * Fires ONCE per move on the total damage dealt across every hit and target (not per hit).
   * `damageDealt` is the accumulated total. Used by Orbe Vie (recoil), Grelot Coque (soin),
   * Joyau Normal (consommé). For per-hit contact reactions use `onAfterDamageReceived` instead.
   */
  onAfterMoveDamageDealt?: (context: AfterMoveDamageDealtContext) => BattleEvent[];
  onAfterDamageReceived?: (context: AfterItemDamageContext) => ItemReactionResult;
  /** `onAfterDamageReceived` waits for the end of the hit: Sans Limite can silence it. */
  isSilencedBySheerForce?: boolean;
  /** `onAfterDamageReceived` also fires on the hit that knocks the holder out (Casque Brut, Baies Jaboca et Pommo). */
  retaliatesWhenKnockedOut?: boolean;
  onEndTurn?: (context: ItemEndTurnContext) => BattleEvent[];
  onTerrainTick?: (context: ItemTerrainContext) => ItemBlockResult;
  /** Encens Plein, Ralentiqueue: `onCtGainModify` makes the holder act late, its Speed stays as it is. */
  actsLast?: boolean;
  onCtGainModify?: (context: ItemCtGainContext) => number;
  /** Balle Fer, Bracelet Macho, Power items: too heavy for Maladresse to undo `onCtGainModify`. */
  slowsDespiteKlutz?: boolean;
  onMoveLock?: () => boolean;
  /** A stage of the holder is below zero, whatever lowered it (Herbe Blanche). */
  onStatLowered?: (pokemon: PokemonInstance) => ItemReactionResult;
  /** The holder was hit by an opponent's Intimidation, even blocked (Orbe Frousse). */
  onIntimidated?: (pokemon: PokemonInstance) => ItemReactionResult;
  /** The holder's move missed a target on accuracy (Assurance Échec). */
  onMoveMissed?: (pokemon: PokemonInstance) => ItemReactionResult;
  onAccuracyModify?: (context: ItemAccuracyContext) => number;
  onEvasionModify?: (context: ItemAccuracyContext) => number;
  onFlinchChance?: (context: ItemAccuracyContext) => number;
  /** When true, entry hazards do nothing to the holder, who still soaks up Pics Toxik (Grosses Bottes). */
  ignoresEntryHazards?: boolean;
  /** Multiplier on what the holder drains or roots up: see `boostDrainedHp` (Big Root). */
  onDrainHealModify?: () => number;
  /** When true, a spent item is gone for good: nothing to recycle nor to pick up (Ballon). */
  leavesNothing?: boolean;
  /** When true, a hit taken by the Clone of its holder uses the item up all the same (Ballon). */
  popsBehindClone?: boolean;
  /** When true, the holder cannot select status-category moves (Assault Vest). */
  forbidsStatusMoves?: boolean;
  /** When true, a move-restricting volatile inflicted on the holder is cured at once (Mental Herb). */
  curesMoveRestriction?: boolean;
  /** Blocks an incoming move by a move-property (Lunettes Filtre vs moves Poudre). */
  onMoveImmunity?: (context: ItemMoveImmunityContext) => ItemBlockResult;
  /** Grants type immunity to an incoming damaging move (Ballon vs type Sol). */
  onTypeImmunity?: (context: ItemTypeImmunityContext) => ItemBlockResult;
  /** Blocks an opponent-inflicted stat drop on the holder (Talisman Sain). */
  onStatChangeBlocked?: (context: ItemStatChangeBlockContext) => ItemBlockResult;
  /** When true, the holder ignores weather chip damage (Lunettes Filtre). */
  immuneToWeatherDamage?: boolean;
  /** When true, the holder's contact moves ignore the target's contact-triggered effects (Pare-Effet). */
  protectsFromContactEffects?: boolean;
  /** When set, the holder's matching moves lose contact, muting the target's reactions (Gant de Boxe = moves Poing). */
  nullifiesContactForMove?: (move: MoveDefinition) => boolean;
  /** Fired once after the holder uses a move, whatever the move does (Spray Gorge vs moves Son). */
  onAfterMoveUse?: (context: ItemAfterMoveUseContext) => ItemReactionResult;
  /** On taking a damaging hit, teleport the HOLDER back to its spawn zone, then consume (Bouton Fuite). */
  ejectsHolderOnHit?: boolean;
  /** On taking a damaging hit, teleport the ATTACKER back to its spawn zone, then consume (Carton Rouge). */
  ejectsAttackerOnHit?: boolean;
  /** On losing a stat stage, whoever is behind it, the holder goes back to its spawn zone; then consumed (Sac Fuite). */
  ejectsHolderOnStatDrop?: boolean;
  /** The holder copies the stages a foe nearby gains, then the item is consumed (Feuille Copieuse). */
  copiesFoeStatRises?: boolean;
  /** The holder stands in a Distorsion zone (Chariot Distordu). */
  onDistortion?: (pokemon: PokemonInstance) => ItemReactionResult;
  /**
   * Unconditional "eat now" effect, applied to whoever eats this berry — the holder when fed via
   * Picore/Piqûre, or the target hit by a thrown berry (Dégommage). Bypasses the berry's normal
   * trigger gate (no HP threshold). Berries with a purely defensive effect (anti-type) leave this
   * unset → eating them does nothing. Returns the events to emit; mutates `eater` in place.
   */
  onEaten?: (eater: PokemonInstance, isOnMistyTerrain: boolean) => BattleEvent[];
  /** When true, a trapping status (Étreinte/Danse Flammes…) can never be applied to the holder (Carapace Mue). */
  immuneToTrapping?: boolean;
  /** When true, partial-trap statuses the holder inflicts last the maximum number of turns (Accro Griffe). */
  maximizesTrapDuration?: boolean;
  /** When true, partial-trap statuses the holder inflicts deal double per-turn damage (Bande Étreinte). */
  doublesTrapDamage?: boolean;
  /** When true, the holder's variable-hit moves always land the maximum number of hits (Dé Pipé). */
  maximizesMultiHit?: boolean;
  /** Probability (0..1) that the holder survives an otherwise lethal hit at 1 HP, from any HP (Bandeau). Not consumed. */
  survivesLethalHitChance?: number;
  /** When true, the holder is shielded from the added (secondary) effects of incoming moves (Cape Obscure, item mirror of Écran Poudre). */
  suppressesIncomingSecondary?: boolean;
  /**
   * Probability (0..1) that the Charge Time cost of the holder's turn is halved when it ends (Vive
   * Griffe: the grid has no priority, so the canon "moves first" becomes a quicker next turn).
   */
  ctHalveChance?: number;
  /**
   * Eaten when the holder ends a turn that costs at least `minCost` CT, which then costs `refund`
   * CT less (Baie Mepo: the grid has no PP, and PP only weigh on the CT cost).
   */
  ctRefundOnCostlyAction?: { minCost: number; refund: number };
  /** Like `ctHalveChance`, but certain when the condition holds, and the item is eaten (Baie Chérim). */
  ctHalveWhen?: (pokemon: PokemonInstance) => boolean;
  /** Base power when thrown via Dégommage (fling). Items without a value cannot be flung. */
  flingPower?: number;
  /** Status a thrown non-berry item inflicts on the target (Dégommage): orbs, Croc Rasoir… */
  flingStatus?: StatusType;
}

export interface HeldItemDefinition extends HeldItemHandler {
  name: LocalizedText;
  shortDescription: LocalizedText;
}
