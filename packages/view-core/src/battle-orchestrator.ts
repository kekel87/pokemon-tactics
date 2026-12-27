import {
  type Action,
  ActionKind,
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  BallOutcome,
  type BattleEngine,
  type BattleEvent,
  BattleEventType,
  type BattleState,
  ballCaptureChance,
  battleStateChecksum,
  CallMoveSourceKind,
  ctTempoOfCost,
  type Direction,
  directionFromTo,
  EffectKind,
  effectiveMoveIds,
  FieldGlobalKind,
  FieldTerrain,
  type ForfeitReason,
  isAdventureItemId,
  isEffectivelyGrounded,
  isMajorStatus,
  isShroudedInPlasma,
  isUproarLocked,
  isWithinAuraRadius,
  MoveBlockReason,
  type MoveDefinition,
  manhattanDistance,
  ownLossOf,
  type PokemonInstance,
  PokemonType,
  type Position,
  resolveBlastImpactTile,
  SemiInvulnerableState,
  StatusType,
  stepInDirection,
  TargetingKind,
} from "@pokemon-tactic/core";
import { isMegaForm } from "@pokemon-tactic/data";
import {
  BALL_SHAKE_MS,
  BallCue,
  BattleOutcomeKind,
  CombatPreviewOutcome,
  getTeamColorByPlayerId,
  MoveEffectForm,
  type MoveEffectPlayback,
  MovementPhase,
  PresentationCueKind,
  SpriteEffect,
  type StateChecksumDeps,
  type TilePointerSource,
} from "@pokemon-tactic/render-ports";
import { AnimationQueue } from "./AnimationQueue.js";
import { buildAuraRingSpecs } from "./aura-ring-view.js";
import {
  buildInfoPanelView,
  buildMegaPreview,
  buildTailwindView,
  buildTileInfoView,
  buildTimelineView,
  buildWeatherView,
} from "./battle-views.js";
import {
  combatClock,
  hitStopMs,
  isInstantCombat,
  KO_PAUSE_MS,
  MAX_ACTION_PAUSE_MS,
} from "./combat-pacing.js";
import { buildCombatPreviewView, type CombatPreviewResult } from "./combat-preview-view.js";
import {
  AURA_INDICATOR_SYMBOL,
  BATTLE_TEXT_QUEUE_DELAY_MS,
  CHARGING_INDICATOR_ID,
  CHARGING_INDICATOR_SYMBOL,
  DAMAGE_FLASH_TOTAL_MS,
  DISTORTION_ZONE_COLOR,
  FIELD_GLOBAL_COLOR_GRAVITY,
  FIELD_GLOBAL_COLOR_MAGIC_ROOM,
  FIELD_GLOBAL_COLOR_WATER_SPORT,
  FIELD_GLOBAL_COLOR_WONDER_ROOM,
  FIELD_TERRAIN_COLOR_ELECTRIC,
  FIELD_TERRAIN_COLOR_GRASSY,
  FIELD_TERRAIN_COLOR_MISTY,
  FIELD_TERRAIN_COLOR_PSYCHIC,
  ION_DELUGE_INDICATOR_SYMBOL,
  PERISH_AURA_INDICATOR_SYMBOL,
  UPROAR_AURA_INDICATOR_SYMBOL,
} from "./constants.js";
import { hpShownAfter, pendingDisplay } from "./event-playback.js";
import { forecastAsShown } from "./forecast-as-shown.js";
import { hpShareRange } from "./hp-share-range.js";
import { buildMoveContextualView } from "./move-contextual-view.js";
import {
  CastPose,
  castPose,
  LUNGE_FORMS,
  moveEffectForm,
  STRIKE_MARK_FORMS,
  targetRelation,
} from "./move-effect-form.js";
import { moveIntent, selfPreviewRadius } from "./move-intent.js";
import { blowsBeforeFalls } from "./presentation-order.js";
import { isLegalRemoteAction } from "./remote-action.js";
import { buildSecondaryEffectChip } from "./secondary-effect-chip.js";

/**
 * Battle loop orchestrator (plan 120 step 7b) — the engine-agnostic input FSM.
 * It owns the nine combat input states, calls
 * the core for every rule (legal actions, action submission, retreat tiles) and
 * sequences the resulting events through an `AnimationQueue`. It talks ONLY to
 * the three ports below, so it imports nothing from any renderer.
 *
 * Scope (décision: minimal loop): the board is re-synced from engine state after
 * each action (sprites snap to their final tile, KO'd Pokémon faint in place),
 * with a short pacing delay so multi-step/AI turns stay watchable. Fluid path
 * tweens, HP bars, status icons and floating text land at 4b/4c.
 */

import type {
  AttackPlayback,
  AttackSubmenuMoveView,
  BattleChrome,
  BattleFeedback,
  BattleOrchestratorConfig,
  BoardAuraIndicator,
  BoardDamageEstimate,
  BoardView,
  DirectionPickerHandle,
  ItemSubmenuEntryView,
  PresentationContext,
  RemoteActionEnvelope,
  RemoteActionOutcome,
  RemoteActionRejectionCause,
  SemiInvulnerableDisplay,
  TrainerActionMenuView,
  TrainerItemFamily,
  TurnOwner,
} from "@pokemon-tactic/render-ports";
import { buildOutcomeSummary } from "./battle-outcome-summary.js";
import { shouldAnnounceLocalElimination } from "./local-elimination";

export type {
  ActionMenuView,
  AttackPreviewKind,
  AttackSubmenuMoveView,
  AttackSubmenuView,
  BattleChrome,
  BattleFeedback,
  BattleInstruction,
  BattleOrchestratorConfig,
  BattleOutcomeMember,
  BattleOutcomeRewards,
  BattleOutcomeSide,
  BattleOutcomeSummary,
  BattleOutcomeTrainer,
  BoardAuraIndicator,
  BoardDamageEstimate,
  BoardFieldTerrain,
  BoardHighlight,
  BoardView,
  ConnectionNoticeView,
  DirectionPickerCallbacks,
  DirectionPickerHandle,
  ItemSubmenuEntryView,
  ItemSubmenuView,
  MegaPreviewView,
  RemoteActionEnvelope,
  RemoteActionOutcome,
  RemoteActionRejection,
  RemoteActionRejectionCause,
  SelectedItemView,
  SelectedMoveView,
  SemiInvulnerableDisplay,
  StateChecksumDeps,
  TrainerActionMenuView,
  TrainerItemFamily,
  TurnClockDeps,
  TurnClockView,
  TurnInfoView,
  TurnOwner,
} from "@pokemon-tactic/render-ports";
// Ports + chrome/board view-models live in the renderer contract package (plan
// 125). Re-exported here so existing importers keep resolving while the
// orchestrator moves to `@pokemon-tactic/view-core` in a later phase.
export { BattleOutcomeKind, ConnectionNoticeKind } from "@pokemon-tactic/render-ports";

/** Pacing between board-affecting events in the minimal loop (not a tween — a beat to follow the action). */
const BATTLE_STEP_DELAY_MS = 180;

/**
 * Combien d'actions distantes en avance on garde avant d'en jeter (plan 209, Lot C1).
 *
 * Le désordre légitime est borné par le nombre de pairs : à douze camps, au pire onze actions
 * peuvent doubler la nôtre. 64 laisse une marge confortable tout en refusant qu'un pair bavard
 * fasse gonfler la mémoire sans fin — le tampon est alimenté par le réseau, donc par autrui.
 */
const MAX_PENDING_REMOTE_ACTIONS = 64;

/** Un camp parti d'une partie en ligne, et combien d'actions sont jouées avant son départ. */
export interface Withdrawal {
  reason: ForfeitReason;
  actionIndex: number;
}

/**
 * Refus consécutifs au bout desquels une place distante est éliminée (plan 201, décision D1).
 *
 * Trois, et pas un : le premier refus peut être un bug de notre côté, et éliminer quelqu'un sur un
 * hoquet serait pire que le laisser jouer un tour de trop. Un pair réellement divergent, lui, voit
 * **tout** refusé — il atteint trois d'affilée en trois tours.
 */
const REMOTE_REJECTION_LIMIT = 3;

/** Zone identity colour per field terrain ("Champs"). */
const FIELD_TERRAIN_COLOR: Record<FieldTerrain, number> = {
  [FieldTerrain.Grassy]: FIELD_TERRAIN_COLOR_GRASSY,
  [FieldTerrain.Electric]: FIELD_TERRAIN_COLOR_ELECTRIC,
  [FieldTerrain.Misty]: FIELD_TERRAIN_COLOR_MISTY,
  [FieldTerrain.Psychic]: FIELD_TERRAIN_COLOR_PSYCHIC,
};

/** Zone identity colour per field-global kind (Gravité / Zone Étrange / Zone Magique). */
const FIELD_GLOBAL_COLOR: Record<FieldGlobalKind, number> = {
  [FieldGlobalKind.Gravity]: FIELD_GLOBAL_COLOR_GRAVITY,
  [FieldGlobalKind.WonderRoom]: FIELD_GLOBAL_COLOR_WONDER_ROOM,
  [FieldGlobalKind.MagicRoom]: FIELD_GLOBAL_COLOR_MAGIC_ROOM,
  [FieldGlobalKind.WaterSport]: FIELD_GLOBAL_COLOR_WATER_SPORT,
};

/** Predicted slots shown in the Charge-Time timeline (deep enough to see a mon's repeated turns). */
const CT_TIMELINE_SLOTS = 48;

/**
 * Battement du chronomètre de tour (plan 202). Court, parce qu'il porte **deux** rôles : rafraîchir
 * l'affichage assez souvent pour que le décompte soit fluide, et comparer l'échéance à l'horloge
 * murale (décision #947) — un battement ralenti par l'arrière-plan constate le dépassement au
 * réveil au lieu de le laisser filer.
 */
const TURN_CLOCK_TICK_MS = 250;

type InputState =
  | { phase: "action_menu" }
  | { phase: "select_move_destination" }
  | { phase: "attack_submenu" }
  | { phase: "confirm_mega_evolution" }
  | { phase: "select_attack_target"; moveId: string }
  | { phase: "confirm_attack"; moveId: string; action: Action }
  | { phase: "select_retreat_target"; moveId: string; action: Action; retreatTiles: Position[] }
  /** Aventure (plan 255) : le sac du dresseur, puis la cible de l'objet choisi, puis la confirmation. */
  | { phase: "item_submenu"; family: TrainerItemFamily }
  | { phase: "select_item_target"; family: TrainerItemFamily; itemId: string }
  | { phase: "confirm_item"; family: TrainerItemFamily; itemId: string; action: TrainerItemAction }
  | { phase: "select_direction" }
  | { phase: "animating" }
  /**
   * Le tour d'un joueur distant : rien n'est jouable ici, on attend un message (plan 201).
   *
   * Une phase à part et non `animating` : les deux verrouillent l'entrée, mais elles ne veulent pas
   * dire la même chose — l'une résout des événements en cours, l'autre attend le réseau. Les
   * distinguer est ce qui permettra au Lot B3 d'y accrocher son chien de garde sans deviner.
   */
  | { phase: "waiting_remote"; playerId: string }
  | { phase: "battle_over"; winnerId: string | null };

/**
 * Input family a phase belongs to (plan 184) — what the arrows/d-pad drive, and whether Confirm /
 * Cancel mean anything at all.
 *
 * - `menu`: the DOM action menu owns the arrows (focus), the board cursor is frozen in place.
 * - `board`: the arrows drive the tile cursor, Confirm validates the tile under it.
 * - `locked`: an animation is playing — no input is consumed (the board is mid-change).
 */
/**
 * Familles d'entrée. `watching` est né du plan 201, et d'un retour de recette.
 *
 * 🔴 `locked` bloque **tout**, actions de vue comprises (`input-router.ts`), et son commentaire le
 * justifiait ainsi : « les verrous durent moins d'une seconde ». C'était vrai d'une animation. Ça a
 * cessé de l'être avec le tour distant, qui dure le temps que l'autre joueur réfléchit — jusqu'à
 * 45 s de délai de grâce. On ne peut pas immobiliser la caméra tout ce temps : regarder le plateau
 * pendant que l'adversaire joue est le minimum.
 *
 * `watching` laisse donc passer ce qui ne touche pas à la partie — caméra, zoom, journal, timeline,
 * curseur de case, inspection — et rien d'autre. `locked` garde son sens strict : une action se résout, on n'y touche pas.
 *
 * `spectating` (plan 241) est ce que deviennent `locked` et `watching` quand **aucun joueur local
 * n'a de Pokemon en jeu** — combat entre IA seules, ou joueur éliminé qui regarde la fin. Sans tour
 * humain, les animations s'enchaînent sans jamais rendre la main : `locked` ne se levait plus, et le
 * menu de combat — la seule sortie — restait inatteignable de tout le combat. C'est `watching` plus
 * `Annuler`, qui ouvre le menu de combat ; aucun geste de jeu, et le curseur comme l'ouverture de
 * l'inspection se figent tant qu'une animation tourne (`isAnimating`). Il remplace aussi `watching`
 * pour qu'un joueur éliminé en ligne garde `Annuler` pendant qu'un adversaire réfléchit. Distinct de
 * `watching` par choix de l'humain (2026-10-13) : le tour distant d'un joueur encore en jeu garde
 * `Annuler` coupé.
 */
export type InputContext = "menu" | "board" | "locked" | "watching" | "spectating";

const INPUT_CONTEXT_BY_PHASE: Readonly<Record<InputState["phase"], InputContext>> = {
  action_menu: "menu",
  attack_submenu: "menu",
  confirm_mega_evolution: "menu",
  select_move_destination: "board",
  select_attack_target: "board",
  confirm_attack: "board",
  select_retreat_target: "board",
  select_direction: "board",
  item_submenu: "menu",
  select_item_target: "board",
  confirm_item: "board",
  animating: "locked",
  waiting_remote: "watching",
  // Le dialogue de victoire EST un menu (Rejouer / Retour au menu) : le classer `locked` le rendait
  // inatteignable à la manette, qui n'a pas de `Tab` pour naviguer dans une modale (retour humain
  // 2026-08-21).
  battle_over: "menu",
};

/** Displacements that carry the attacker to its target before the blow (dash moves). */
const DISPLACEMENT_EVENT_TYPES = new Set<string>([
  BattleEventType.PokemonMoved,
  BattleEventType.PokemonDashed,
  BattleEventType.Teleported,
]);

/**
 * Instantanée: how long the attacker flashes, so the player still sees who struck — in combat time,
 * ~200 ms real at the ×4 Instantanée clock.
 */
const INSTANT_ATTACKER_HIGHLIGHT_MS = 800;

/** Objet de soin ou lancer de ball : les deux actions du dresseur (plan 255). */
type TrainerItemAction = Extract<
  Action,
  { kind: typeof ActionKind.UseItem | typeof ActionKind.ThrowBall }
>;

function isTrainerItemAction(action: Action): action is TrainerItemAction {
  return action.kind === ActionKind.UseItem || action.kind === ActionKind.ThrowBall;
}

/** La famille d'un objet du sac : une ball se lance, le reste se donne à un allié. */
function itemFamily(itemId: string): TrainerItemFamily | null {
  if (!isAdventureItemId(itemId)) {
    return null;
  }
  const kind = ADVENTURE_ITEMS[itemId].effect.kind;
  // Une pierre ou le Fil de Liaison ne servent pas en combat.
  if (kind === AdventureItemEffectKind.Evolve) {
    return null;
  }
  return kind === AdventureItemEffectKind.Ball ? "ball" : "item";
}

/** Le temps entre deux secousses de la ball posée (plan 258). */
const BALL_SHAKE_PAUSE_MS = 280;

type DamageDealtEvent = Extract<BattleEvent, { type: typeof BattleEventType.DamageDealt }>;
type MoveStartedEvent = Extract<BattleEvent, { type: typeof BattleEventType.MoveStarted }>;

/** One blow of a move on one target, with what its impact is graded on. */
interface Strike {
  targetId: string;
  effectiveness: number;
  critical: boolean;
}

/** The attack being staged inside one `applyEvents` batch (plan 233). */
interface AttackStaging {
  attackerId: string;
  moveId: string;
  /** The move that struck: the called one when another move called it. */
  resolvedMoveId: string;
  /** Combat-clock time the attack started at: its sounds are timed from there. */
  startedAtMs: number;
  /** The move's type as it struck (morphs included): it tints the blows' sparks. */
  moveType: PokemonType;
  /** The animation's end, awaited before the next displacement / beat. */
  done: Promise<void> | null;
  /** The move effects it set off (plan 234), awaited before the attack ends — not before a dash. */
  effectsDone: Promise<void>[];
  /** A draining move: each target it lands on sends bubbles back to the caster. */
  drains: boolean;
  /** A rush trailing after-images of the caster, turned off when the attack ends. */
  trailing: boolean;
  /** The move's effect form (plan 234): melee families mark each blow instead of a spark. */
  form: MoveEffectForm | null;
  /** The attack animation is still playing (a dash keeps running on it, not on Walk). */
  swinging: boolean;
  /** Blows whose impact still has to play when their DamageDealt comes up. */
  pendingStrikes: Map<DamageDealtEvent, Strike>;
  /** Hit-stop left for this action, all targets and hits together. */
  pauseBudgetMs: number;
}

const BOARD_EVENT_TYPES = new Set<string>([
  BattleEventType.PokemonMoved,
  BattleEventType.PokemonDashed,
  BattleEventType.Teleported,
  BattleEventType.HitAndRunRetreat,
  // PokemonKo / PokemonEliminated are handled explicitly in applyEvents (they pace
  // the beat on the real Faint animation length, not the fixed step delay).
  // A cancelled charge (caster KO'd / target gone before turn 2): re-sync at the
  // cancel beat so the ⚡ indicator clears, the flyer lands and the caster snaps
  // back, instead of only correcting on the final sync (parity GameController).
  BattleEventType.MoveCancelled,
  // Terrain-inflicted status (e.g. ending a turn on a marsh → poisoned): re-sync at
  // the event beat so the status icon shows immediately, not only on the final sync.
  BattleEventType.TerrainStatusApplied,
  // Par Ici / Poudre Fureur (plan 155): re-sync so the enemies pivot to face the caster at the
  // event beat (syncBoard re-reads each mon's orientation via setFacing).
  BattleEventType.DrewAttention,
  // Interversion (plan 155): re-sync so both swapped mons glide to their new tiles at the swap beat.
  BattleEventType.AlliesSwapped,
]);

/**
 * Events that wait for the attack animation in flight to end (plan 233): the blow's own reactions
 * play during the swing, but every board re-sync (a sprite moving or turning) and every new beat
 * waits for it — derived from `BOARD_EVENT_TYPES`, so a new re-sync event waits by default.
 */
const AFTER_ATTACK_EVENT_TYPES = new Set<string>([
  ...BOARD_EVENT_TYPES,
  BattleEventType.MoveStarted,
  BattleEventType.KnockbackApplied,
  BattleEventType.KnockbackBlocked,
  BattleEventType.IceSlideApplied,
  BattleEventType.TurnEnded,
  // The KO / revive beats re-sync the board too (syncBoard), which would cut the swing short.
  BattleEventType.PokemonKo,
  BattleEventType.PokemonEliminated,
  BattleEventType.PokemonRevived,
  BattleEventType.TrainerReturned,
  BattleEventType.BallThrown,
]);

function semiInvulnerableDisplay(
  state: PokemonInstance["semiInvulnerableState"],
): SemiInvulnerableDisplay {
  if (state === SemiInvulnerableState.Flying) {
    return "flying";
  }
  return state === undefined ? null : "underground";
}

export class BattleOrchestrator {
  /**
   * Crochet de tour non humain, posé par l'hôte. Trois réponses :
   *
   * - un tableau d'événements — « j'ai joué, voilà le résultat » (l'IA a soumis elle-même) ;
   * - `false` — « c'est un humain local, ouvre le menu » ;
   * - `"pending"` — « c'est un joueur distant, attends un message » (plan 201).
   *
   * La troisième existe parce qu'un tour distant est **asynchrone** : il n'a ni événements à rendre
   * tout de suite, ni joueur local à qui rendre la main. La suite arrive par `submitRemoteAction`.
   */
  onTurnReady: ((activePokemonId: string) => BattleEvent[] | false | "pending") | null = null;

  private readonly queue = new AnimationQueue();
  private inputState: InputState = { phase: "animating" };
  private legalActions: Action[] = [];
  private picker: DirectionPickerHandle | null = null;
  private hoveredTile: Position | null = null;
  /** Enemy whose reachable-tile range is currently painted on hover (null = none). */
  private hoveredEnemyRangePokemonId: string | null = null;
  private previewDirection: Direction | null = null;
  /**
   * True while `previewDirection` holds only the DEFAULT shown when the phase opened, and not a
   * direction the player actually aimed (plan 183).
   *
   * It matters because a click confirms "in the hovered direction": seeding a default made a click
   * with no prior hover fire along the caster's facing instead of toward the clicked tile — a real
   * regression, caught by the fall-table e2e which clicks without hovering.
   */
  private previewDirectionIsDefault = false;
  /**
   * Facing a finger has aimed a directional pattern at (plan 183). Touch has no hover, so a tap that
   * CHANGES the direction previews it and only a tap repeating it commits. Seeded with the default
   * shown on entering the phase, so agreeing with that default costs one tap, not two.
   */
  private touchAimedDirection: Direction | null = null;
  /** Tiles of the current attack-target preview footprint (drives the confirm-phase flash). */
  private previewTiles: readonly Position[] = [];
  /** Living occupants of the locked footprint, in cycle order (combat preview, plan 175). */
  private previewTargetIds: readonly string[] = [];
  private previewFocusIndex = 0;
  /** Refus CONSÉCUTIFS par place distante (plan 201, décision D1). Un succès remet à zéro. */
  private readonly remoteRejectionsBySeat = new Map<number, number>();
  /**
   * Actions distantes arrivées **hors de leur tour**, gardées jusqu'à ce que ce soit le leur.
   *
   * 🔴 Pourquoi garder plutôt que refuser : la refuser compterait un refus **contre un joueur
   * honnête**, et trois suffisent à l'éliminer. Deux situations distinctes l'alimentent :
   *
   * 1. **Hors de notre attente** (plan 201) — les pairs ne montent pas le combat au même instant
   *    (carte, atlas), et un onglet en arrière-plan voit ses minuteurs plafonnés à 1 s, donc une
   *    action légitime peut arriver pendant notre animation ou nos événements de démarrage.
   * 2. **En avance sur notre journal** (plan 209, Lot C1) — `Room.broadcast` écrit sur **un canal
   *    par pair** et SCTP n'ordonne que *dans* un canal : à trois camps et plus, l'action d'un pair
   *    peut légitimement doubler celle d'un autre. C'est ce qui interdisait le FFA.
   *
   * 🔴 **Jamais en FIFO.** On y pioche l'index attendu, jamais la tête de file : deux actions
   * gardées dans le désordre et la mauvaise sortirait d'abord, repartirait en queue, et rien ne
   * relancerait la file puisque `refreshUI` est le seul point de reprise. La partie se figerait.
   */
  private readonly pendingRemoteActions: RemoteActionEnvelope[] = [];

  /** Les camps partis d'une partie en ligne qui continue sans eux. Voir `withdraw`. */
  private readonly withdrawals = new Map<string, Withdrawal>();
  private disposed = false;

  /**
   * État du chronomètre de tour (plan 202, Lot B3). Tout est `null` hors ligne : `config.turnClock`
   * absent, rien ne s'arme jamais.
   *
   * `actionCounter` est l'ancre qui définit « un tour », et le choix compte : `refreshUI()` est
   * rappelé **plusieurs fois par tour** (après chaque déplacement ou attaque acceptés), et
   * `enterActionMenu()` l'est en plus à chaque annulation. S'accrocher à l'un ou l'autre ferait
   * redémarrer la fenêtre en cours de tour — donc permettrait de geler la partie pour toujours en
   * annulant en boucle (décision #946). `state.actionCounter`, lui, est incrémenté exactement une
   * fois par tour d'acteur, par la boucle Charge Time (`beginActorTurn`).
   */
  /**
   * Dernier index d'action pour lequel une empreinte a été annoncée (plan 203, Lot B4).
   *
   * L'ancre est `appliedActionCount` et **pas** `state.actionCounter`, contrairement au chronomètre
   * juste au-dessus. Motif : cette valeur doit être **la même chez les deux pairs** pour que la
   * comparaison ait un sens, et c'est déjà l'index que porte chaque message `action`. L'horloge
   * d'action du combat, elle, est interne au moteur.
   */
  private lastChecksumIndex: number | null = null;
  private turnClockDeadlineAt: number | null = null;
  private turnClockCancel: (() => void) | null = null;
  private turnClockActionCounter: number | null = null;
  /** The Pokémon whose turn just began and has not had its `turn-start` cue yet (plan 238). */
  private turnToAnnounce: string | null = null;
  /** The Pokémon whose K.O. fall has played, until a revival (plan 238). */
  private readonly faintsPlayed = new Set<string>();
  /** HP on each bar right now: behind the engine's while an action is being played. */
  private readonly shownHp = new Map<string, number>();
  /** Full HP on each bar right now: Zygarde's grows with its Complete Forme. */
  private readonly shownMaxHp = new Map<string, number>();
  /** The Megas on screen, by Pokémon: one that falls has already left its form in the engine. */
  private readonly shownMegas = new Map<string, string>();
  /** Depuis quand l'animation en cours suspend le compte à rebours (`null` = pas suspendu). */
  private turnClockSuspendedAt: number | null = null;

  constructor(
    private readonly engine: BattleEngine,
    private readonly state: BattleState,
    private readonly moveDefinitions: ReadonlyMap<string, MoveDefinition>,
    private readonly board: BoardView,
    private readonly chrome: BattleChrome,
    private readonly feedback: BattleFeedback,
    private readonly config: BattleOrchestratorConfig,
    private readonly context: PresentationContext,
  ) {}

  /** Drain startup events (weather/abilities) then hand the first turn to the FSM. */
  start(): void {
    const startupEvents = this.engine.consumeStartupEvents();
    if (startupEvents.length > 0) {
      this.enqueueEvents(startupEvents, () => this.refreshUI());
    } else {
      this.refreshUI();
    }
  }

  dispose(): void {
    this.disposed = true;
    this.stopTurnClock();
    this.picker?.dispose();
    this.picker = null;
    this.board.setActive(null);
    this.chrome.hideMenus();
    this.chrome.updateInfoPanel(null);
    this.chrome.updateTileInfo(null);
    this.chrome.updateWeather(null);
    this.chrome.updateTailwind(null);
  }

  // --- Raw input entry points (wired by the combat screen: picking + keyboard) ---

  onTileClick(tile: Position, source: TilePointerSource = "pointer"): void {
    const phase = this.inputState;
    switch (phase.phase) {
      case "select_move_destination":
        this.tryMoveTo(tile);
        break;
      case "select_attack_target":
        // A finger aiming a directional pattern has to SEE the fan before firing it: a tap that
        // changes the direction only previews, a tap repeating it commits. A mouse already hovered.
        if (source === "touch" && this.aimDirectionalPatternByTouch(phase.moveId, tile)) {
          break;
        }
        this.tryPickTarget(phase.moveId, tile);
        break;
      case "confirm_attack":
        this.resolveAttack(phase.moveId, phase.action);
        break;
      case "select_retreat_target":
        this.tryPickRetreat(phase, tile);
        break;
      case "select_item_target":
        this.tryPickItemTarget(phase.family, phase.itemId, tile);
        break;
      case "confirm_item":
        this.submitItemAction(phase.action);
        break;
      default:
        break;
    }
  }

  /**
   * Re-aim a directional pattern from a touch tap. Returns true when the tap was consumed as an aim
   * (so the caller must NOT commit). Compares DIRECTIONS, not tiles: several tiles share a direction,
   * so a tile comparison would refuse to confirm a fan the player is already looking at.
   */
  private aimDirectionalPatternByTouch(moveId: string, tile: Position): boolean {
    const active = this.activePokemon();
    const move = this.effectiveMove(moveId);
    if (!active || !move || !this.isDirectionalPattern(move.targeting.kind)) {
      return false;
    }
    const direction = directionFromTo(active.position, tile);
    if (direction === this.touchAimedDirection) {
      return false;
    }
    this.touchAimedDirection = direction;
    this.updateAttackPreview(moveId, tile);
    return true;
  }

  /**
   * Tile a directional aim turns around, or null when the current phase is not aiming a direction
   * (plan 184, retour humain 2026-08-21).
   *
   * Aiming a cone / line / slash / dash picks a DIRECTION, not a tile: at the keyboard or the gamepad
   * the cursor must therefore stay on the caster and only the fan rotate — exactly like the
   * end-of-turn facing choice. Walking a tile cursor across the board to express a direction was the
   * mouse's idiom leaking into the keyboard's.
   */
  directionalAimCenter(): Position | null {
    if (this.inputState.phase !== "select_attack_target") {
      return null;
    }
    const active = this.activePokemon();
    const move = this.effectiveMove(this.inputState.moveId);
    if (!active || !move || !this.isDirectionalPattern(move.targeting.kind)) {
      return null;
    }
    return active.position;
  }

  /** Rotate the aimed fan of a directional pattern (keyboard / gamepad). False if not applicable. */
  aimDirectionalPattern(direction: Direction): boolean {
    const center = this.directionalAimCenter();
    if (center === null || this.inputState.phase !== "select_attack_target") {
      return false;
    }
    this.touchAimedDirection = direction;
    this.updateAttackPreview(this.inputState.moveId, stepInDirection(center, direction, 1));
    return true;
  }

  /**
   * Confirm pressed on the board by a keyboard or a gamepad (plan 184). Returns whether it was
   * consumed.
   *
   * The phase decides what Confirm even needs — which is why this lives here and not in the input
   * layer: the confirmation step ignores the tile entirely (`resolveAttack` reads the locked action),
   * a directional aim wants the aimed DIRECTION, and only the tile-designating phases want the
   * cursor. The first version asked the cursor for a tile in every phase, so the confirmation step
   * was unreachable at the keyboard: the cursor had never moved there, so there was no tile to give
   * (retour humain 2026-08-21).
   */
  onBoardConfirm(cursorTile: Position | null): boolean {
    switch (this.inputState.phase) {
      case "confirm_attack":
        this.resolveAttack(this.inputState.moveId, this.inputState.action);
        return true;
      case "confirm_item":
        this.submitItemAction(this.inputState.action);
        return true;
      case "select_attack_target":
        if (this.confirmDirectionalPattern()) {
          return true;
        }
        break;
      default:
        break;
    }
    if (cursorTile === null) {
      return false;
    }
    this.onTileClick(cursorTile, "pointer");
    return true;
  }

  /** Fire the aimed directional pattern (keyboard / gamepad Confirm). False if not applicable. */
  private confirmDirectionalPattern(): boolean {
    const center = this.directionalAimCenter();
    if (center === null || this.inputState.phase !== "select_attack_target") {
      return false;
    }
    const active = this.activePokemon();
    // Nothing aimed yet: the phase opens with the fan along the caster's facing, so Confirm commits
    // that default rather than doing nothing (same rule as the first tap on touch).
    const direction = this.previewDirection ?? active?.orientation;
    if (direction === undefined) {
      return false;
    }
    this.tryPickTarget(this.inputState.moveId, stepInDirection(center, direction, 1));
    return true;
  }

  /**
   * Which family of input the player is in (plan 184). The keyboard/gamepad layer routes an arrow
   * press to the board cursor or to the DOM menu focus depending on it — a decision the 5 scattered
   * `keydown` listeners it replaces used to take by guessing from `event.key`.
   *
   * Derived from the phase and the board, never stored: `inputState` stays the single source of
   * truth.
   */
  inputContext(): InputContext {
    const context = INPUT_CONTEXT_BY_PHASE[this.inputState.phase];
    const isHandsOff = context === "locked" || context === "watching";
    return isHandsOff && !this.hasLocalPokemonInPlay() ? "spectating" : context;
  }

  /**
   * Events are being played (the stretch before the first turn included): the board changes under
   * any cursor, so nothing points at it.
   */
  isAnimating(): boolean {
    return this.inputState.phase === "animating";
  }

  /**
   * A seat played at this screen still has a Pokemon standing — false in an AI-only battle. Not
   * `isLocalPlayer`, which reads the same empty list the other way round (every seat is the viewer).
   */
  private hasLocalPokemonInPlay(): boolean {
    const locals = this.config.localPlayerIds ?? this.config.humanPlayerIds ?? [];
    return [...this.state.pokemon.values()].some(
      (pokemon) => pokemon.currentHp > 0 && locals.includes(pokemon.playerId),
    );
  }

  /** Notified whenever `inputContext()` changes, so the router doesn't poll it on every key. */
  onInputContextChanged: ((context: InputContext) => void) | null = null;

  /** Last context handed to `onInputContextChanged` — `locked` is what a listener assumes at first. */
  private notifiedContext: InputContext = "locked";

  /**
   * Notify a context change. Called on every phase transition, and on every `refreshUI`: the
   * context also depends on who is still standing, and AI turns chain `animating` → `animating`
   * with no transition to hang the notification on.
   */
  private syncInputContext(): void {
    const context = this.inputContext();
    if (context === this.notifiedContext) {
      return;
    }
    this.notifiedContext = context;
    this.onInputContextChanged?.(context);
  }

  /**
   * The only writer of `inputState`. Centralised so an input-context change can never be missed:
   * a phase transition that forgot to notify would leave the arrows driving the wrong consumer.
   */
  private setInputState(next: InputState): void {
    const previousPhase = this.inputState.phase;
    this.inputState = next;
    // Une action se résout : la case survolée devient une information PÉRIMÉE (le plateau change
    // sous elle). On la DÉSÉLECTIONNE, on ne se contente pas de cacher le curseur — sinon le
    // prochain rafraîchissement repeint la fiche du Pokemon d'avant depuis cet état resté en place
    // (retour humain 2026-08-21).
    if (next.phase === "animating") {
      this.hoveredTile = null;
      // Et la portée peinte au survol avec elle. Aucun événement de survol ne viendra l'éteindre —
      // c'est une transition de phase, pas un mouvement de souris — et depuis que le survol vit
      // aussi pendant `waiting_remote` (2026-09-16), la laisser allumée figerait les cases du
      // Pokemon distant par-dessus l'animation de son propre déplacement.
      this.clearEnemyRangeHover();
    }
    // Le chrono ne court pas pendant qu'une action se résout (plan 202) : l'animation de l'action
    // précédente n'a pas à manger le temps de réflexion du joueur.
    this.setTurnClockSuspended(next.phase === "animating");
    /*
     * Entrée et sortie de l'attente d'un tour distant (plan 202, décision #951).
     *
     * Signalé ICI et pas au site d'entrée : `setInputState` est le seul entonnoir, donc aucune sortie
     * de la phase ne peut être oubliée — et il y en a plusieurs (action reçue, forfait, fin de
     * partie). Un chien de garde qu'on oublie d'éteindre est pire que pas de chien de garde.
     */
    // Here for the same reason: the Mega preview is left by a cancel, an action, a forfeit…
    if (previousPhase === "confirm_mega_evolution" && next.phase !== previousPhase) {
      this.board.setPreviewFlash([]);
    }
    const waitedBefore = previousPhase === "waiting_remote";
    const waitsNow = next.phase === "waiting_remote";
    if (waitsNow && !waitedBefore) {
      this.config.onWaitingRemote?.(next.playerId);
    } else if (waitedBefore && !waitsNow) {
      this.config.onWaitingRemote?.(null);
    }
    this.syncInputContext();
  }

  /**
   * Remonter d'un cran dans le flux de tour. **Renvoie s'il y avait vraiment quelque chose à
   * annuler** (plan 187).
   *
   * Ce booléen est ce qui permet à l'hôte de distinguer « j'ai reculé » de « il n'y avait nulle part
   * où reculer » — au menu d'actions racine et sur le plateau au repos, il n'y a rien à défaire, et
   * `Échap` y sert alors à ouvrir le menu de combat. Faire remonter la vérité est plus juste qu'une
   * liste de phases écrite en dur côté app, qui dériverait au premier ajout de phase.
   */
  onEscape(): boolean {
    const phase = this.inputState;
    switch (phase.phase) {
      case "select_move_destination":
      case "attack_submenu":
      case "confirm_mega_evolution":
      case "item_submenu":
      case "select_direction":
        this.enterActionMenu();
        return true;
      case "select_attack_target":
        this.enterAttackSubmenu();
        return true;
      case "select_item_target":
        this.enterItemSubmenu(phase.family);
        return true;
      case "confirm_item":
        this.enterItemTarget(phase.family, phase.itemId);
        return true;
      case "confirm_attack":
      case "select_retreat_target": {
        // Un motif STATIQUE (soi-même, croix, zone) saute la phase de ciblage (plan 183) : revenir
        // « à la phase d'avant » y renvoyait donc à une phase qui se re-confirme aussitôt, et
        // l'annulation paraissait ne rien faire (retour humain 2026-08-21, Plénitude). Pour ces
        // motifs, l'étape d'avant est la LISTE D'ATTAQUES.
        const move = this.effectiveMove(phase.moveId);
        if (move && this.isStaticPattern(move.targeting.kind)) {
          this.enterAttackSubmenu();
          return true;
        }
        this.enterAttackTarget(phase.moveId);
        return true;
      }
      default:
        // Menu d'actions racine, plateau au repos, tour verrouillé : rien à annuler.
        return false;
    }
  }

  /** Space/Enter = Wait (end the turn after picking a facing) — only from the root menu. */
  onConfirmKey(): void {
    if (this.inputState.phase === "action_menu") {
      this.enterDirection();
    }
  }

  /**
   * Cycle the combat preview to the next/previous target of the footprint (plan 175). Returns true
   * when it actually consumed the input, so the host only swallows the key (Tab) when there was
   * something to cycle — otherwise normal focus navigation must keep working.
   */
  onCycleTargetKey(delta: number): boolean {
    if (this.inputState.phase !== "confirm_attack" || this.previewTargetIds.length <= 1) {
      return false;
    }
    this.cycleCombatPreviewTarget(delta);
    return true;
  }

  /** Hover a tile → show that Pokémon in the info panel (off a Pokémon → the active one). */
  onTileHover(tile: Position | null): void {
    // Frozen while a battle animation resolves: hovering shouldn't repaint the info
    // panel / enemy range mid-action (skip while animating).
    if (this.inputState.phase === "animating") {
      return;
    }
    this.hoveredTile = tile;
    // Aiming an area move: hovering another Pokémon of the footprint focuses it (human 2026-07-25),
    // alongside Tab / Shift+Tab. Hovering elsewhere keeps the current focus rather than clearing it.
    if (this.inputState.phase === "confirm_attack") {
      const hoveredId = this.pokemonAt(tile)?.id;
      const index = hoveredId === undefined ? -1 : this.previewTargetIds.indexOf(hoveredId);
      if (index !== -1) {
        this.previewFocusIndex = index;
      }
    }
    this.refreshInfoPanel();
    this.refreshTileInfo();
    const hovered = this.pokemonAt(tile);
    this.updateEnemyRangeHover(hovered);
    if (this.inputState.phase === "select_attack_target") {
      this.updateAttackPreview(this.inputState.moveId, tile);
    }
    if (this.inputState.phase === "select_item_target") {
      this.updateItemPreview(this.inputState.family, this.inputState.itemId, tile);
    }
  }

  /**
   * Paint a hovered Pokémon's reachable-tile range (threat preview): during the planning phases and
   * while a remote player takes their turn, for any living Pokémon that isn't the viewer's own.
   *
   * `waiting_remote` est là depuis le 2026-09-16 (première partie en ligne réelle) : le pair distant
   * ne voyait RIEN de la portée de celui qui joue. Et il ne pouvait pas non plus aller la chercher,
   * parce que cette phase était exclue des phases de planification. Rien ne réplique les
   * surbrillances — `setHighlights("move", …)` n'a qu'un appelant, le clic local sur « Déplacement »
   * — donc plutôt qu'un message d'intention et un incrément de `NETWORK_VERSION`, on laisse le pair
   * interroger l'état déterministe qu'il possède déjà. Purement local, rien sur le réseau.
   *
   * La garde porte sur le **spectateur** (`viewerPlayerId`) et non plus sur celui qui agit : c'est
   * la même chose partout sauf pendant un tour distant, où l'ancienne formulation masquait
   * précisément le Pokemon qu'on veut regarder. La portée d'ATTAQUE, elle, reste cachée — l'humain
   * a tranché « déplacement seulement » le 2026-09-16, l'effet de surprise fait partie du jeu.
   */
  private updateEnemyRangeHover(hovered: PokemonInstance | null): void {
    const active = this.activePokemon();
    const phase = this.inputState.phase;
    const planningPhases: ReadonlySet<InputState["phase"]> = new Set([
      "action_menu",
      "select_move_destination",
      "attack_submenu",
      "confirm_mega_evolution",
      "waiting_remote",
    ]);
    if (
      !active ||
      !planningPhases.has(phase) ||
      !hovered ||
      hovered.playerId === this.viewerPlayerId() ||
      hovered.currentHp <= 0 ||
      // Le Pokemon actif reste exclu tant qu'il est de NOTRE côté : ses cases sont déjà peintes par
      // `setHighlights("move", …)`. Pendant un tour distant c'est l'inverse — c'est la seule qu'on
      // ait à montrer.
      (hovered.id === active?.id && phase !== "waiting_remote")
    ) {
      this.clearEnemyRangeHover();
      return;
    }
    if (hovered.id === this.hoveredEnemyRangePokemonId) {
      return;
    }
    this.board.setHighlights("enemy", this.hoveredRangeTiles(hovered, active));
    this.hoveredEnemyRangePokemonId = hovered.id;
  }

  /**
   * Les cases à peindre sous un Pokemon survolé — et il y a DEUX questions différentes derrière.
   *
   * Pour un Pokemon qui n'est pas en train de jouer, on montre une PRÉVISION de son prochain tour :
   * `getReachableTilesForPokemon` est exactement ça, et le fait qu'il ignore ce qui a déjà été
   * consommé n'a pas de sens à ce moment-là.
   *
   * Pour celui qui joue — le cas du tour distant — la question est autre : « où peut-il encore
   * aller, maintenant ? ». On la pose au moteur, qui la calcule déjà pour l'acteur courant. Sans ça
   * on peignait, à un Pokemon distant ayant DÉJÀ bougé, une portée qu'il ne pouvait plus emprunter —
   * de l'information fausse donnée à l'adversaire (relevé en revue de code ET par test-writer,
   * 2026-09-16).
   *
   * ⚠️ Le remède d'abord envisagé, filtrer sur `movedThisTurn`, aurait été FAUX : ce drapeau veut
   * dire « a changé de position ce tour-ci, déplacement propre, recul ou glissade comprise », et il
   * existe pour couper le soin de Racines — pas pour autoriser un second déplacement. Un Pokemon
   * qu'on vient de faire reculer serait apparu immobilisé alors qu'il peut encore bouger.
   */
  private hoveredRangeTiles(
    hovered: PokemonInstance,
    active: PokemonInstance,
  ): readonly Position[] {
    if (hovered.id !== active.id) {
      return this.engine.getReachableTilesForPokemon(hovered.id);
    }
    return this.engine
      .getLegalActions(hovered.playerId)
      .filter(
        (action): action is Extract<Action, { kind: typeof ActionKind.Move }> =>
          action.kind === ActionKind.Move,
      )
      .map((action) => action.path.at(-1))
      .filter(isPosition);
  }

  private clearEnemyRangeHover(): void {
    if (this.hoveredEnemyRangePokemonId !== null) {
      this.board.setHighlights("enemy", []);
      this.hoveredEnemyRangePokemonId = null;
    }
  }

  // --- FSM ---

  private activePokemon(): PokemonInstance | null {
    const id = this.state.activePokemonId;
    return id ? (this.state.pokemon.get(id) ?? null) : null;
  }

  /** The living Pokémon on `tile`, if any (for hover-to-inspect). */
  private pokemonAt(tile: Position | null): PokemonInstance | null {
    if (!tile) {
      return null;
    }
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp > 0 && pokemon.position.x === tile.x && pokemon.position.y === tile.y) {
        return pokemon;
      }
    }
    return null;
  }

  /** A seat played at this screen — every seat when no player is declared (an AI-only battle). */
  private isLocalPlayer(playerId: string): boolean {
    const locals = this.config.localPlayerIds ?? this.config.humanPlayerIds ?? [];
    return locals.length === 0 || locals.includes(playerId);
  }

  /**
   * Whose eyes the panels read through (plan 176). While the acting player is human, that is them
   * (hotseat hands the view over with the turn); during an AI turn the view stays with the human, so
   * the enemy now taking its turn is still rendered as an enemy — fog included.
   */
  private viewerPlayerId(): string | null {
    // `localPlayerIds` et non `humanPlayerIds` (plan 201) : en ligne, la seconde contient
    // l'adversaire distant, dont le tour ferait basculer le point de vue des panneaux chez lui. Sans
    // suite propre — le fog en ligne est cosmétique et assumé (décision #863) — c'est juste la
    // lecture juste, qui tombe gratuitement avec le champ. En local les deux listes sont la même.
    const humans = this.config.localPlayerIds ?? this.config.humanPlayerIds ?? [];
    const actingPlayerId = this.activePokemon()?.playerId ?? null;
    if (humans.length === 0) {
      return actingPlayerId;
    }
    if (actingPlayerId !== null && humans.includes(actingPlayerId)) {
      return actingPlayerId;
    }
    return humans[0] ?? actingPlayerId;
  }

  /**
   * À qui appartient le tour, du point de vue de la personne devant l'écran (plan 201).
   *
   * « À vous » n'est dit que s'il n'y a **qu'une** place locale : en hot-seat les deux camps sont
   * locaux, et l'annoncer des deux côtés ne dirait à personne de qui c'est le tour — or c'est
   * précisément ce que le plan 188 demande de savoir en se passant l'écran.
   */
  private turnOwner(actingPlayerId: string): TurnOwner {
    const humans = this.config.humanPlayerIds ?? [];
    if (humans.length > 0 && !humans.includes(actingPlayerId)) {
      return "ai";
    }
    const locals = this.config.localPlayerIds ?? humans;
    if (locals.length === 1 && locals[0] === actingPlayerId) {
      return "you";
    }
    return "player";
  }

  /** Push the hovered (or active) Pokémon to the info panel + the current weather. */
  private refreshInfoPanel(): void {
    if (this.disposed) {
      return;
    }
    // Left panel = the ACTIVE Pokémon only (human 2026-07-25). Hovering another mon used to hijack
    // this card; that readout now lives on the cursor card, which never displaces your own status.
    // The actor is NOT always an ally: on an AI turn this card shows the enemy that is playing, and
    // it must stay fogged (plan 176) instead of dumping its exact HP / item / ability once per turn.
    const active = this.activePokemon();
    const base = active
      ? buildInfoPanelView(
          this.context,
          active,
          this.state,
          this.engine.getDisplaySpeed(active),
          active.playerId === this.viewerPlayerId(),
        )
      : null;
    // While a confirm is open the panel keeps its attack extension and the cursor card stays locked
    // on the focused target — every refresh must re-attach both, or moving the mouse wipes them.
    const confirmPreview = base ? this.buildConfirmPreview() : null;
    this.chrome.updateInfoPanel(
      base && confirmPreview ? { ...base, attack: confirmPreview.attack } : base,
    );
    if (confirmPreview) {
      this.chrome.updateCursorPanel(confirmPreview.target);
    } else {
      this.refreshCursorPanel();
    }
    this.chrome.updateWeather(buildWeatherView(this.state));
    this.chrome.updateTailwind(buildTailwindView(this.state));
  }

  /** The confirm-phase forecast for the focused target, or null when no attack is locked in. */
  private buildConfirmPreview(): CombatPreviewResult | null {
    const active = this.activePokemon();
    const state = this.inputState;
    if (!active || state.phase !== "confirm_attack" || !this.context.isDamagePreviewEnabled()) {
      return null;
    }
    const displayMove =
      this.engine.getEffectiveMove(active.id, state.moveId) ??
      this.moveDefinitions.get(state.moveId);
    if (!displayMove) {
      return null;
    }
    return buildCombatPreviewView(
      this.context,
      this.engine,
      this.state,
      active.id,
      state.moveId,
      displayMove,
      this.previewTargetIds,
      this.previewFocusIndex,
      state.action.kind === ActionKind.UseMove ? state.action.targetPosition : undefined,
    );
  }

  /**
   * Cursor card: whoever sits under the cursor. Left untouched while a confirm is open — there the
   * card belongs to the focused target and is driven by `refreshCombatPreview`.
   */
  private refreshCursorPanel(): void {
    if (this.disposed || this.inputState.phase === "confirm_attack") {
      return;
    }
    const active = this.activePokemon();
    const hovered = this.pokemonAt(this.hoveredTile);
    // Shown only over ANOTHER Pokémon: hovering the active one would just duplicate the left panel
    // (human 2026-07-25), and an empty tile clears the card entirely.
    const shown = hovered && hovered.id !== active?.id ? hovered : null;
    // Perspective (plan 174, corrected plan 176): "ally" = same team as the VIEWER, which is the
    // acting player only while a human is acting — see `viewerPlayerId`.
    const isAlly = shown != null && shown.playerId === this.viewerPlayerId();
    this.chrome.updateCursorPanel(
      shown
        ? buildInfoPanelView(
            this.context,
            shown,
            this.state,
            this.engine.getDisplaySpeed(shown),
            isAlly,
          )
        : null,
    );
  }

  /** Push the hovered tile's terrain + modifiers (defaults to the active Pokémon's tile). */
  private refreshTileInfo(): void {
    if (this.disposed) {
      return;
    }
    // Hidden while aiming or confirming (human 2026-07-25): the row belongs to the attack forecast
    // then, and a stale terrain card beside it just adds noise.
    const aiming =
      this.inputState.phase === "select_attack_target" ||
      this.inputState.phase === "confirm_attack";
    const position = this.hoveredTile ?? this.activePokemon()?.position ?? null;
    this.chrome.updateTileInfo(
      !aiming && position ? buildTileInfoView(this.context, this.state, position) : null,
    );
  }

  /**
   * Refresh the turn timeline from the current order (Charge-Time predicts ahead).
   * Pass `previewMoveId` while a move is being targeted/confirmed to preview how it
   * shifts the upcoming order.
   */
  private refreshTimeline(previewMoveId?: string): void {
    const ctSequence = this.engine.predictCtTimeline(CT_TIMELINE_SLOTS, previewMoveId);
    this.chrome.updateTimeline(
      buildTimelineView(this.state, ctSequence, previewMoveId !== undefined),
    );
  }

  // --- Somme de contrôle d'état (plan 203, Lot B4) ---------------------------------------------

  /**
   * Annonce notre empreinte d'état si une action vient d'être appliquée.
   *
   * Appelé depuis `refreshUI()` comme `syncTurnClock`, et pour la même raison : c'est la comparaison
   * d'index qui fait le tri, pas l'endroit de l'appel. `refreshUI()` tourne plusieurs fois par tour.
   *
   * L'index 0 est annoncé au montage — c'est **l'empreinte de lancement**, émise après la phase de
   * placement et avant la première action. Elle couvre le placement, dont le tirage local avait déjà
   * produit deux plateaux différents une fois (décision #902), et elle passe par le même chemin que
   * les autres, sans cas particulier.
   */
  private syncStateChecksum(): void {
    const checksum = this.config.stateChecksum;
    if (checksum === undefined) {
      return;
    }
    const actionIndex = this.appliedActionCount;
    if (this.lastChecksumIndex === actionIndex) {
      return;
    }
    this.lastChecksumIndex = actionIndex;
    /*
     * `Math.max(1, …)` et pas un jet : une cadence de 0 rendait `actionIndex % 0` donc `NaN`, donc
     * `NaN !== 0`, donc un détecteur ÉTEINT sans une ligne d'erreur — une faute de frappe suffisait.
     * Le repli va dans le sens sûr : une valeur absurde fait vérifier PLUS souvent, jamais moins.
     * Jeter ici serait pire, `refreshUI` tournant dans la file d'animation (voir
     * `publishStateChecksum`). Relevé en revue de code.
     */
    if (actionIndex % Math.max(1, checksum.everyNActions) !== 0) {
      return;
    }
    this.publishStateChecksum(checksum, actionIndex);
  }

  /**
   * Force l'annonce de l'empreinte à l'index courant, hors cadence.
   *
   * 🔴 **Referme un trou réel, trouvé en revue de code.** `start()` court AVANT
   * `online.attach()` — il est appelé à la fin de `runBattle`, l'appelant branche le réseau après —
   * et quand le moteur n'a aucun événement de démarrage à jouer (aucun talent d'entrée, aucune météo
   * de carte), `start()` appelle `refreshUI()` de façon **synchrone**. L'empreinte de lancement
   * partait donc alors que le salon n'était pas encore branché : jetée, et l'index 0 déjà marqué
   * comme annoncé, donc jamais réessayé. Une divergence née pendant le placement (#902) repassait
   * en silence — et le détecteur couvrait le placement ou non **selon la composition des équipes**,
   * ce qui est le pire des deux mondes pour une recette. Même chose sur un combat repris, dont les
   * événements de démarrage sont déjà consommés par le rejeu.
   *
   * Appelé par `attach`, une fois les écouteurs en place.
   */
  emitStateChecksum(): void {
    const checksum = this.config.stateChecksum;
    if (checksum === undefined || this.disposed) {
      return;
    }
    const actionIndex = this.appliedActionCount;
    this.lastChecksumIndex = actionIndex;
    this.publishStateChecksum(checksum, actionIndex);
  }

  /**
   * 🔴 **Le jet est attrapé ICI, et pas laissé remonter.** `canonicalize` échoue exprès sur un
   * nombre non fini ou une forme non prévue — fail-fast juste, dans le core. Mais `refreshUI` tourne
   * dans la file d'animation, dont `enqueue` fait `void this.flush()` sans `try` : un jet y rejette
   * une promesse que personne n'écoute **et** laisse `running` à `true` pour toujours, donc la file
   * ne repart plus jamais. Plus d'animation, plus de menu d'action, et comme les deux pairs ont le
   * même état, **les deux se figent au même instant, sans un mot**. C'est strictement pire que le
   * faux positif qu'on cherche à éviter : celui-là affiche au moins une phrase.
   *
   * Aucun champ de `BattleState` ne peut y mener aujourd'hui — mais c'est le raisonnement que
   * l'étape 2 de ce lot refuse de tenir pour `Math.log` : la propriété tient par coïncidence de
   * contenu, rien ne la surveille, et un champ neuf par plan de talents la casse. Relevé en revue.
   */
  private publishStateChecksum(checksum: StateChecksumDeps, actionIndex: number): void {
    let digest: string;
    try {
      digest = battleStateChecksum(this.state);
    } catch (error) {
      this.config.onStateChecksumFailed?.(error);
      return;
    }
    checksum.report(actionIndex, digest);
  }

  // --- Chronomètre de tour (plan 202, Lot B3) --------------------------------------------------

  /**
   * Ouvre une fenêtre de chrono si — et seulement si — le tour vient de changer.
   *
   * Appelé depuis `refreshUI()`, qui tourne plusieurs fois par tour : c'est la comparaison de
   * `actionCounter` qui fait le tri, pas l'endroit de l'appel.
   */
  private syncTurnClock(): void {
    const clock = this.config.turnClock;
    if (clock === undefined) {
      return;
    }
    const counter = this.state.actionCounter ?? 0;
    if (this.turnClockActionCounter === counter) {
      // Même tour : la fenêtre court déjà, on n'y touche pas. C'est toute la décision #946.
      return;
    }
    this.turnClockActionCounter = counter;
    this.turnClockSuspendedAt = null;
    this.turnClockDeadlineAt = clock.now() + clock.durationMs;
    this.armTurnClockTick();
    this.publishTurnClock();
  }

  private armTurnClockTick(): void {
    const clock = this.config.turnClock;
    if (clock === undefined) {
      return;
    }
    this.turnClockCancel?.();
    this.turnClockCancel = clock.schedule(() => this.onTurnClockTick(), TURN_CLOCK_TICK_MS);
  }

  private onTurnClockTick(): void {
    this.turnClockCancel = null;
    const clock = this.config.turnClock;
    if (this.disposed || clock === undefined || this.turnClockDeadlineAt === null) {
      return;
    }
    if (this.inputState.phase === "battle_over") {
      this.stopTurnClock();
      return;
    }
    // Suspendu pendant qu'une action se résout : l'animation de l'action précédente n'a pas à manger
    // le temps de réflexion. On continue de battre pour savoir quand elle finit, sans rien décider.
    if (this.turnClockSuspendedAt !== null) {
      this.publishTurnClock();
      this.armTurnClockTick();
      return;
    }
    if (clock.now() < this.turnClockDeadlineAt) {
      this.publishTurnClock();
      this.armTurnClockTick();
      return;
    }
    this.expireTurnClock();
  }

  /**
   * L'échéance est passée.
   *
   * 🔴 **On ne soumet que pour une place locale.** Le chrono d'un tour distant n'est ici que pour
   * s'afficher : c'est au client de l'intéressé de soumettre son propre dépassement, et c'est toute
   * l'idée du chrono auto-déclarant (#864). Soumettre à sa place ferait exactement l'arbitrage
   * d'horloge que ce modèle existe pour éviter.
   */
  private expireTurnClock(): void {
    const active = this.activePokemon();
    if (!active || !this.isLocalPlayer(active.playerId)) {
      this.turnClockDeadlineAt = null;
      this.publishTurnClock();
      return;
    }
    this.turnClockDeadlineAt = null;
    this.publishTurnClock();
    // Une visée ou une confirmation ouverte n'y change rien : attendre qu'elle se ferme laissait la
    // partie en suspens, et les autres éliminaient pour silence un joueur présent.
    this.clearConfirmPreview();
    this.board.clearPreview();
    /*
     * 🔴 `EndTurn`, et surtout PAS l'action « Attendre » (`CT_WAIT`).
     *
     * « Attendre » n'est légale que si le Pokemon n'a NI bougé NI agi. Un dépassement survenant
     * après un déplacement déjà validé se ferait donc refuser par le moteur — c'est le bug que
     * `game-designer` a trouvé dans la première rédaction du plan 202 (décision #948). `EndTurn`
     * avec l'orientation courante est toujours légale, ne décide rien à la place du joueur, et
     * traverse le replay sans cas particulier.
     */
    this.executeAction(
      {
        kind: ActionKind.EndTurn,
        pokemonId: active.id,
        direction: active.orientation,
      },
      true,
    );
  }

  private publishTurnClock(): void {
    const clock = this.config.turnClock;
    if (clock === undefined) {
      return;
    }
    const active = this.activePokemon();
    if (this.turnClockDeadlineAt === null || !active) {
      this.chrome.updateTurnClock(null);
      return;
    }
    const reference = this.turnClockSuspendedAt ?? clock.now();
    this.chrome.updateTurnClock({
      remainingMs: Math.max(0, this.turnClockDeadlineAt - reference),
      durationMs: clock.durationMs,
      owner: this.turnOwner(active.playerId),
    });
  }

  private stopTurnClock(): void {
    this.turnClockCancel?.();
    this.turnClockCancel = null;
    this.turnClockDeadlineAt = null;
    this.turnClockSuspendedAt = null;
    if (this.config.turnClock !== undefined) {
      this.chrome.updateTurnClock(null);
    }
  }

  /**
   * Gèle ou dégèle le compte à rebours sur l'entrée et la sortie d'`animating`.
   *
   * Le dégel **décale l'échéance** de la durée gelée, il ne la recalcule pas : la fenêtre garde le
   * temps qu'il lui restait avant l'animation.
   */
  private setTurnClockSuspended(suspended: boolean): void {
    const clock = this.config.turnClock;
    if (clock === undefined || this.turnClockDeadlineAt === null) {
      return;
    }
    if (suspended) {
      this.turnClockSuspendedAt ??= clock.now();
      return;
    }
    if (this.turnClockSuspendedAt === null) {
      return;
    }
    this.turnClockDeadlineAt += clock.now() - this.turnClockSuspendedAt;
    this.turnClockSuspendedAt = null;
  }

  /**
   * Re-render, in the current language, every piece of text this orchestrator built (plan 221) —
   * the panels and the attack list. The menus the chrome holds are its own business
   * (`LocalizableBattleChrome.relocalize`). Leaves the phase untouched: an aim in progress, an open
   * submenu or a confirm are found again as they were.
   *
   * Not `refreshUI()`: that one fires `onTurnReady`, the AI / remote-peer hook.
   */
  relocalize(): void {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return;
    }
    if (this.inputState.phase === "attack_submenu") {
      this.showAttackSubmenu();
    } else if (this.inputState.phase === "confirm_mega_evolution") {
      this.showMegaPreview();
    }
    if (this.inputState.phase === "item_submenu") {
      this.showItemSubmenu(this.inputState.family);
    }
    this.refreshInfoPanel();
    this.refreshTileInfo();
  }

  private refreshUI(): void {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return;
    }
    this.syncInputContext();
    const active = this.activePokemon();
    if (!active) {
      return;
    }
    this.legalActions = this.engine.getLegalActions(active.playerId);
    this.chrome.updateTurnInfo({
      activePokemonId: active.id,
      playerId: active.playerId,
      owner: this.turnOwner(active.playerId),
    });
    // Avant le reste : la fenêtre du tour doit s'ouvrir même si un rafraîchissement plus loin
    // échoue. Sans effet quand le tour n'a pas changé (voir `syncTurnClock`).
    this.syncTurnClock();
    this.syncStateChecksum();
    if (this.settleWithdrawals(true)) {
      return;
    }
    this.syncBoard();
    this.refreshInfoPanel();
    this.refreshTileInfo();
    this.refreshTimeline();
    this.board.panCameraTo(active.position);
    if (this.announceTurnStart(active)) {
      return;
    }

    const aiEvents = this.onTurnReady?.(active.id);
    if (aiEvents === "pending") {
      // Tour distant : le plateau se verrouille et on attend `submitRemoteAction`. Surtout pas
      // `enterActionMenu()` — c'est le piège que `localPlayerIds` existe pour fermer : une place
      // distante est rabattue sur `human` dans le setup, donc sans cette branche le menu d'actions
      // s'ouvrirait ici et le joueur local jouerait le tour de son adversaire.
      this.setInputState({ phase: "waiting_remote", playerId: active.playerId });
      this.chrome.hideMenus();
      this.board.clearHighlights();
      /*
       * Une action gardée attend peut-être ici — arrivée pendant qu'on animait, ou en avance sur
       * notre journal. Une à la fois : celle-ci relancera la file, qui repassera par `refreshUI`
       * pour la suivante. Piochée par index, jamais en tête : voir `pendingRemoteActions`.
       */
      const expectedIndex = this.engine.actionLogLength;
      const kept = this.takePendingRemoteAction(expectedIndex);
      if (kept !== undefined) {
        this.submitRemoteAction(kept);
      } else if (this.pendingRemoteActions.length > 0) {
        /*
         * 🔴 Le tampon n'est pas vide mais l'action attendue n'y est PAS : il manque une pièce, et
         * c'est ici qu'on s'en aperçoit. Signaler depuis la seule réception (`submitRemoteAction`)
         * ne suffisait pas — une action mise de côté pendant une animation n'émettait rien, et le
         * trou restait muet jusqu'à ce que la partie pende. Ré-émis à chaque entrée en attente, ce
         * signal réarme aussi le filet quand le trou se DÉPLACE.
         */
        this.config.onRemoteActionGap?.(expectedIndex);
      }
      return;
    }
    if (Array.isArray(aiEvents)) {
      // The AI submitted its actions itself inside the hook, so the engine's log has already grown.
      this.config.onActionCommitted?.();
      this.setInputState({ phase: "animating" });
      this.chrome.hideMenus();
      this.board.clearHighlights();
      this.enqueueEvents(aiEvents, () => this.refreshUI());
      return;
    }
    this.enterActionMenu();
  }

  /**
   * The turn that just began gets its cue (plan 238), the camera turning to the newcomer, and its
   * turn goes on once what the cue started has settled: an AI's action waits for the cry, so the
   * two never play over each other. Whether there is anything to wait for is the receiver's call —
   * nothing, for a turn played at this screen. True when the turn is deferred that way: `refreshUI`
   * runs again once it is done.
   */
  private announceTurnStart(active: PokemonInstance): boolean {
    const announced = this.turnToAnnounce === active.id;
    this.turnToAnnounce = null;
    const cue = this.config.onPresentationCue;
    if (!announced || cue === undefined) {
      return false;
    }
    const locals = this.config.localPlayerIds ?? this.config.humanPlayerIds ?? [];
    cue({
      kind: PresentationCueKind.TurnStart,
      pokemonId: active.id,
      local: locals.includes(active.playerId),
    });
    const settled = this.config.presentationSettled;
    if (settled === undefined) {
      return false;
    }
    this.queue.enqueue(async () => {
      await settled();
      if (!this.disposed) {
        this.refreshUI();
      }
    });
    return true;
  }

  private enterActionMenu(): void {
    this.clearConfirmPreview();
    this.board.clearPreview();
    this.board.clearHighlights();
    this.setInputState({ phase: "action_menu" });
    // Drop any move-preview reshuffle, back to the plain upcoming order.
    this.refreshTimeline();
    const active = this.activePokemon();
    if (active) {
      this.board.setActive(active.id);
    }
    const megaOffer = active && this.engine.megaOfferOf(active.id);
    this.chrome.showActionMenu({
      canMove: this.legalActions.some((a) => a.kind === ActionKind.Move),
      canAct:
        this.legalActions.some((a) => a.kind === ActionKind.UseMove) ||
        (active !== null && this.isEveryMoveBlocked(active)),
      canUndoMove: this.legalActions.some((a) => a.kind === ActionKind.UndoMove),
      mega: megaOffer && {
        blockedBy: megaOffer.blockedBy,
        onSelect: () => this.enterMegaPreview(),
      },
      onMove: () => this.enterMoveDestination(),
      onAttack: () => this.enterAttackSubmenu(),
      onWait: () => this.enterDirection(),
      onUndoMove: () => this.submitUndoMove(),
      ...(active?.isTrainer === true ? { trainer: this.trainerMenu() } : {}),
    });
  }

  private enterMegaPreview(): void {
    const active = this.activePokemon();
    if (active && this.showMegaPreview()) {
      this.setInputState({ phase: "confirm_mega_evolution" });
      this.board.setPreviewFlash([active.id]);
    }
  }

  /** Split from `enterMegaPreview` so a language switch can rebuild it in place, like the attack list. */
  private showMegaPreview(): boolean {
    const active = this.activePokemon();
    const offer = active && this.engine.megaOfferOf(active.id);
    const preview = active && offer && buildMegaPreview(this.context, active, offer);
    if (!preview) {
      return false;
    }
    this.chrome.showMegaPreview({
      ...preview,
      onConfirm: () => {
        this.executeAction({ kind: ActionKind.MegaEvolve, pokemonId: active.id });
      },
      onCancel: () => this.onEscape(),
    });
    return true;
  }

  // --- Trainer items (Aventure, plan 255) ---

  /**
   * Les entrées « Objet » et « Poké Ball » du menu d'un dresseur. « Objet » s'ouvre dès que le sac en
   * contient, pour qu'on voie ses Potions même grisées faute de blessé ; « Poké Ball » reste grisée
   * sans cible légale (un combat de dresseur n'en a jamais).
   */
  private trainerMenu(): TrainerActionMenuView {
    return {
      canUseItem: this.bagHolds("item"),
      canThrowBall: this.itemActions("ball").length > 0,
      onItem: () => this.enterItemSubmenu("item"),
      onBall: () => this.enterItemSubmenu("ball"),
    };
  }

  /** Le sac du joueur actif contient-il au moins un objet de la famille ? */
  private bagHolds(family: TrainerItemFamily): boolean {
    const active = this.activePokemon();
    const bag = active === null ? {} : (this.state.adventure?.bags[active.playerId] ?? {});
    return Object.entries(bag).some(
      ([itemId, count]) => (count ?? 0) > 0 && itemFamily(itemId) === family,
    );
  }

  /** Les actions légales de la famille, pour un objet donné si `itemId` est fourni. */
  private itemActions(family: TrainerItemFamily, itemId?: string): TrainerItemAction[] {
    return this.legalActions
      .filter(isTrainerItemAction)
      .filter(
        (action) =>
          itemFamily(action.itemId) === family &&
          (itemId === undefined || action.itemId === itemId),
      );
  }

  private enterItemSubmenu(family: TrainerItemFamily): void {
    this.clearConfirmPreview();
    this.board.clearPreview();
    this.board.clearHighlights();
    if (!this.showItemSubmenu(family)) {
      return;
    }
    this.setInputState({ phase: "item_submenu", family });
  }

  /** Les objets du sac de cette famille, avec leur quantité ; false sans dresseur actif. */
  private showItemSubmenu(family: TrainerItemFamily): boolean {
    const active = this.activePokemon();
    if (!active) {
      return false;
    }
    const bag = this.state.adventure?.bags[active.playerId] ?? {};
    const items: ItemSubmenuEntryView[] = [];
    for (const [itemId, count] of Object.entries(bag)) {
      if ((count ?? 0) <= 0 || itemFamily(itemId) !== family) {
        continue;
      }
      if (!isAdventureItemId(itemId)) {
        continue;
      }
      const usable = this.itemActions(family, itemId).length > 0;
      items.push({
        itemId,
        count: count ?? 0,
        effect: ADVENTURE_ITEMS[itemId].effect,
        usable,
      });
    }
    this.chrome.showItemSubmenu({
      family,
      items,
      onSelect: (itemId) => this.enterItemTarget(family, itemId),
      onCancel: () => this.enterActionMenu(),
    });
    return true;
  }

  /** Les cases des cibles légales de l'objet, entourées ; le clic sur l'une passe à la confirmation. */
  private enterItemTarget(family: TrainerItemFamily, itemId: string): void {
    this.board.clearPreview();
    this.board.setPreviewFlash([]);
    this.board.setDamageEstimates([]);
    const targets = this.itemTargetTiles(family, itemId);
    this.board.setOutline(targets, family === "item");
    this.chrome.showSelectedItem(
      { itemId, onCancel: () => this.onEscape() },
      family === "item" ? "selectItemTarget" : "selectBallTarget",
    );
    this.setInputState({ phase: "select_item_target", family, itemId });
  }

  private itemTargetTiles(family: TrainerItemFamily, itemId: string): Position[] {
    return this.itemActions(family, itemId).map((action) => action.targetPosition);
  }

  /** L'action légale qui vise cette case, s'il y en a une. */
  private itemActionAt(
    family: TrainerItemFamily,
    itemId: string,
    tile: Position | null,
  ): TrainerItemAction | undefined {
    if (!tile) {
      return undefined;
    }
    return this.itemActions(family, itemId).find((action) =>
      positionEquals(action.targetPosition, tile),
    );
  }

  /** Le sauvage de cette case, seul à montrer une chance de capture. */
  private wildAt(tile: Position | null): PokemonInstance | undefined {
    const pokemon = this.pokemonAt(tile);
    const wildPlayerIds = this.state.adventure?.wildPlayerIds ?? [];
    return pokemon !== null &&
      pokemon.isTrainer !== true &&
      wildPlayerIds.includes(pokemon.playerId)
      ? pokemon
      : undefined;
  }

  private updateItemPreview(
    family: TrainerItemFamily,
    itemId: string,
    tile: Position | null,
  ): void {
    const action = this.itemActionAt(family, itemId, tile);
    this.board.clearPreview();
    if (action) {
      this.board.showPreview(family === "item" ? "heal" : "attack", [action.targetPosition]);
    }
    this.showCaptureChance(family, itemId, action ? this.wildAt(tile) : undefined);
  }

  /** En visant avec une ball, la chance de capture au-dessus du sauvage (plan 258). */
  private showCaptureChance(
    family: TrainerItemFamily,
    itemId: string,
    target: PokemonInstance | undefined,
  ): void {
    if (family !== "ball" || target === undefined) {
      this.board.setDamageEstimates([]);
      return;
    }
    const percent = Math.round(ballCaptureChance(target, itemId) * 100);
    this.board.setDamageEstimates([
      {
        pokemonId: target.id,
        min: 0,
        max: 0,
        label: this.context.translate("battle.captureChance", { percent }),
        immune: false,
      },
    ]);
  }

  private submitItemAction(action: TrainerItemAction): void {
    this.clearConfirmPreview();
    this.board.clearPreview();
    this.executeAction(action);
  }

  private tryPickItemTarget(family: TrainerItemFamily, itemId: string, tile: Position): void {
    const action = this.itemActionAt(family, itemId, tile);
    if (!action) {
      // Une ball sur un allié : la réplique du Prof. Chen, et rien n'est dépensé.
      if (family === "ball" && this.pokemonAt(tile)?.playerId === this.activePokemon()?.playerId) {
        this.chrome.updateInstruction("ballNotNow");
      }
      return;
    }
    if (!this.config.confirmAttack) {
      this.submitItemAction(action);
      return;
    }
    const target = this.pokemonAt(tile);
    this.board.clearPreview();
    this.board.showPreview(family === "item" ? "heal" : "attack", [tile]);
    this.board.setPreviewFlash(target ? [target.id] : []);
    this.showCaptureChance(family, itemId, this.wildAt(tile));
    this.chrome.updateInstruction("confirm");
    this.setInputState({ phase: "confirm_item", family, itemId, action });
  }

  /** Every move is barred for a reason the attack list spells out (Lune Rouge alone, last turn's move). */
  private isEveryMoveBlocked(pokemon: PokemonInstance): boolean {
    const moveIds = effectiveMoveIds(pokemon);
    return (
      moveIds.length > 0 &&
      moveIds.every((moveId) => this.engine.moveBlockReason(pokemon.id, moveId) !== null)
    );
  }

  private enterMoveDestination(): void {
    const destinations = this.moveActions()
      .map((action) => action.path.at(-1))
      .filter(isPosition);
    this.board.setHighlights("move", destinations);
    // Was `hideMenus()`: it left the screen with nothing at all, so a touch player had no way back
    // out of the phase (plan 183).
    this.chrome.showCancellableInstruction("selectMoveDestination", () => this.onEscape());
    this.setInputState({ phase: "select_move_destination" });
  }

  private tryMoveTo(tile: Position): void {
    const action = this.moveActions().find((candidate) =>
      positionEquals(candidate.path.at(-1), tile),
    );
    if (!action) {
      this.enterActionMenu();
      return;
    }
    this.executeAction(action);
  }

  private enterAttackSubmenu(): void {
    // Revenir d'un cran doit défaire les surcouches de la confirmation : sans ça, annuler une attaque
    // à motif statique (Destruction) laissait les Pokemon de la zone clignoter avec leurs dégâts
    // prévus, comme si l'attaque était toujours en cours (retour humain 2026-08-21). `enterAttackTarget`
    // le faisait déjà ; ce chemin-là est nouveau depuis que l'annulation d'un motif statique revient
    // ici plutôt qu'à une phase de ciblage qui n'existe pas.
    this.clearConfirmPreview();
    this.board.clearPreview();
    this.board.clearHighlights();
    if (!this.showAttackSubmenu()) {
      return;
    }
    this.setInputState({ phase: "attack_submenu" });
    // No move chosen yet → plain upcoming order (clears a previous move preview).
    this.refreshTimeline();
  }

  /**
   * Builds the attack list and hands it to the chrome. Split from `enterAttackSubmenu` so a language
   * switch can rebuild it in place (plan 221): its contextual causes and effect chips are text,
   * computed here once per opening. Returns false when there is no active Pokemon.
   */
  private showAttackSubmenu(): boolean {
    const active = this.activePokemon();
    if (!active) {
      return false;
    }
    // Show ALL of the actor's moves (greyed when out of PP or out of range),
    // each with the reason that bars it.
    const targetableMoveIds = new Set(this.useMoveActions().map((action) => action.moveId));

    const moves: AttackSubmenuMoveView[] = [];
    for (const moveId of effectiveMoveIds(active)) {
      const definition = this.moveDefinitions.get(moveId);
      if (!definition) {
        continue;
      }
      const ctCost = this.engine.previewMoveCtCost(moveId).base;
      const hasTargets = targetableMoveIds.has(moveId);
      moves.push({
        // The type shown is the one the move will strike with (Taurogne, Jugement, Ball'Météo).
        definition: { ...definition, type: this.effectiveMove(moveId)?.type ?? definition.type },
        hasTargets,
        // Base cost only: no target is picked at submenu time, so the per-target Pression surcharge
        // is unknowable here (it is folded into the confirm-phase forecast instead, plan 178).
        // Pips and number both come from the caster's cost, so Farceur's cut shows in both.
        ctCost,
        costTempo: ctTempoOfCost(ctCost),
        effectChip: buildSecondaryEffectChip(this.context, definition),
        contextual: buildMoveContextualView(
          this.context,
          this.engine.previewCasterMoveContext(active.id, moveId),
          definition,
        ),
        ...(hasTargets
          ? {}
          : {
              blockReason:
                this.engine.moveBlockReason(active.id, moveId) ?? MoveBlockReason.NoTarget,
            }),
      });
    }
    this.chrome.showAttackSubmenu({
      moves,
      onSelect: (moveId) => this.enterAttackTarget(moveId),
      onCancel: () => this.enterActionMenu(),
    });
    return true;
  }

  private enterAttackTarget(moveId: string): void {
    this.clearConfirmPreview();
    this.touchAimedDirection = null;

    // Move-copy (plan 144): a call-move that resolves WITHOUT a pre-picked target (Métronome /
    // Blabla Dodo / Photocopie) rolls the called move now, then targets it. Mimique (target-last)
    // first picks an enemy through the normal flow — its resolution happens in tryPickTarget.
    const callActive = this.activePokemon();
    const callBase = this.moveDefinitions.get(moveId);
    if (
      callActive &&
      callBase?.callMove !== undefined &&
      callBase.callMove !== CallMoveSourceKind.TargetLast &&
      callActive.pendingCalledMove?.sourceMoveId !== moveId
    ) {
      const prepared = this.engine.prepareCalledMove(callActive.id, moveId);
      if ("failed" in prepared) {
        // Nothing to call yet (Photocopie/Blabla Dodo with no source move). Don't fizzle instantly:
        // fall through to the move's OWN targeting (Self) so the player still goes through the normal
        // target + confirm flow — the engine fizzles (MoveFailed + turn spent) on submit.
      } else {
        // Pending is now set → re-fetch legal actions so this move's target tiles reflect the called
        // move's pattern (the cached snapshot still had the Self placeholder).
        this.legalActions = this.engine.getLegalActions(callActive.playerId);
      }
    }
    // Outline only the valid target tiles of a genuinely ranged/targeted move. Never
    // flood them with the red "attack" fill (a buff/heal move keeps its blue footprint),
    // and never outline static (Self/Cross/Zone — showEntryPreview fills the footprint)
    // nor directional (Cone/Line/Slash/Dash — orientation only) moves: outlining their
    // adjacent target tiles drew stray red borders.
    const move = this.effectiveMove(moveId);
    const active = this.activePokemon();
    let targets: readonly Position[] = [];
    let beneficialOutline = false;
    if (
      move !== undefined &&
      active &&
      (move.targetsAlly === true || move.targetsAllyOrSelf === true) &&
      "range" in move.targeting
    ) {
      // Ally/self moves (heal an ally, baton pass…) only occupy a tile when an ally
      // is in reach, looking empty otherwise. Outline the whole reach range so the
      // player sees where it can land — self-or-ally reaches from range 0 (parity
      // GameController.enterAttackTarget). Paint it blue (beneficial), like the
      // ground buff preview.
      const grid = this.engine.getGrid();
      const minRange = move.targetsAllyOrSelf === true ? 0 : move.targeting.range.min;
      targets = grid.getTilesInRange(active.position, minRange, move.targeting.range.max);
      beneficialOutline = true;
    } else if (
      move !== undefined &&
      !this.isStaticPattern(move.targeting.kind) &&
      !this.isDirectionalPattern(move.targeting.kind)
    ) {
      targets = this.targetActions(moveId).map((action) => action.targetPosition);
    }
    this.board.setOutline(targets, beneficialOutline);
    // Move-copy: while a called move is pending, show the SOURCE move (Métronome) with its identity
    // masked for the random callers (reveal=false → "???"), or the copied move's name for the
    // deterministic copies (reveal=true). The board pattern is the called move's (pending swap).
    const pending = active?.pendingCalledMove;
    const isCalledPending = pending?.sourceMoveId === moveId;
    const masked = isCalledPending === true && pending?.reveal === false;
    const displayMoveId =
      isCalledPending === true && pending?.reveal === true ? pending.calledMoveId : moveId;
    const definition = this.moveDefinitions.get(displayMoveId);
    const aimedKind = this.effectiveMove(moveId)?.targeting.kind;
    if (definition) {
      this.chrome.showSelectedMove(
        // Same handler Escape drives — the chrome renders it as a Cancel button, the only way back
        // on a touch screen (plan 183).
        { definition, masked, onCancel: () => this.onEscape() },
        // A cône/ligne/fauche/charge aims a DIRECTION, so calling it a "cible" misled the player
        // (retour humain 2026-08-20).
        aimedKind !== undefined && this.isDirectionalPattern(aimedKind)
          ? "aimDirection"
          : "selectTarget",
      );
    }
    this.setInputState({ phase: "select_attack_target", moveId });
    this.previewDirection = null;
    this.board.clearPreview();
    this.showEntryPreview(moveId);
    // Charge-Time: preview how committing this move reshuffles the upcoming order.
    this.refreshTimeline(moveId);

    /*
     * Directional patterns (cône, ligne, fauche, charge) are aimed by the pointer, so on a phone they
     * used to open on an empty board: nothing showed until the player guessed they had to tap
     * somewhere ("on comprend pas ce qu'il faut faire", human 2026-08-20). Open on the caster's own
     * facing instead — the fan is visible immediately, and `touchAimedDirection` is seeded with it so
     * accepting that default costs ONE tap, while tapping elsewhere re-aims first.
     */
    const aimingActive = this.activePokemon();
    const aimingMove = this.effectiveMove(moveId);
    if (!aimingActive || !aimingMove) {
      return;
    }
    if (this.isDirectionalPattern(aimingMove.targeting.kind)) {
      this.touchAimedDirection = aimingActive.orientation;
      this.updateAttackPreview(
        moveId,
        stepInDirection(aimingActive.position, aimingActive.orientation, 1),
      );
      // Painted, but nobody has aimed yet: a click must still resolve toward the clicked tile.
      this.previewDirectionIsDefault = true;
      return;
    }
    /*
     * Static patterns (Soi-même / croix / zone) are centred on the caster: there is no target to
     * pick, and the phase existed only to swallow a click that confirmed "on ANY click". So it asked
     * the player to choose between one option (retour humain 2026-08-20). Skip straight to the
     * confirmation, which keeps the footprint AND adds the damage forecast for the same single click.
     */
    if (this.isStaticPattern(aimingMove.targeting.kind)) {
      this.tryPickTarget(moveId, aimingActive.position);
    }
  }

  // --- Attack-target previews (port of GameController.handleTileHover, plan 121 4b-5) ---

  /** The B4-resolved move for the active caster (Nature Power swap, etc.), or the static def. */
  private effectiveMove(moveId: string): MoveDefinition | undefined {
    const active = this.activePokemon();
    const staticDefinition = this.moveDefinitions.get(moveId);
    if (!active) {
      return staticDefinition;
    }
    return this.engine.getEffectiveMove(active.id, moveId) ?? staticDefinition;
  }

  private isStaticPattern(kind: TargetingKind): boolean {
    return (
      kind === TargetingKind.Self || kind === TargetingKind.Cross || kind === TargetingKind.Zone
    );
  }

  /**
   * Cone/Line/Slash/Dash: orientation-only moves. The player picks a direction, not a
   * precise target tile — clicking anywhere confirms in the hovered direction. Dash lands
   * automatically as far as it can travel (portée auto), so it's never outlined on landing
   * tiles; only its HOVER trail is drawn directionally.
   */
  private isDirectionalPattern(kind: TargetingKind): boolean {
    return (
      kind === TargetingKind.Cone ||
      kind === TargetingKind.Line ||
      kind === TargetingKind.Slash ||
      kind === TargetingKind.Dash
    );
  }

  /** Static patterns (Self/Cross/Zone) preview their footprint immediately, centred on the caster. */
  private showEntryPreview(moveId: string): void {
    const active = this.activePokemon();
    const move = this.effectiveMove(moveId);
    if (!active || !move) {
      return;
    }
    // Charge turn of a two-turn move: highlight the caster's own tile (the wind-up).
    if (this.engine.isWindingUp(active.id, moveId)) {
      this.previewTiles = [{ x: active.position.x, y: active.position.y }];
      this.board.showPreview("buff", this.previewTiles);
      // Outline the wind-up tile too; blue since it's the caster's own charge
      // tile, not an attack target.
      this.board.setOutline(this.previewTiles, true);
      return;
    }
    if (!this.isStaticPattern(move.targeting.kind)) {
      return;
    }
    // Zone/Cross radiate from the caster and do NOT hit its own tile (e.g. Séisme): drop it, so the
    // preview matches the tooltip. A Self move lights the caster, or the whole radius of its effect.
    const isSelf = move.targeting.kind === TargetingKind.Self;
    const selfRadius = isSelf ? selfPreviewRadius(move) : undefined;
    const tiles =
      selfRadius === undefined
        ? this.engine
            .tilesHitBy(active.id, moveId, active.position)
            .filter((position) => isSelf || !positionEquals(position, active.position))
        : this.engine.getGrid().getTilesInRange(active.position, 0, selfRadius);
    this.previewTiles = tiles;
    this.board.showPreview(moveIntent(move), tiles);
  }

  /** Cursor-following preview while picking a target: directional fan or single-tile footprint. */
  private updateAttackPreview(moveId: string, tile: Position | null): void {
    const active = this.activePokemon();
    const move = this.effectiveMove(moveId);
    if (!active || !move || this.isStaticPattern(move.targeting.kind)) {
      return;
    }
    // Charge turn: the preview is fixed on the caster (set by showEntryPreview); a
    // hover must not move/clear it.
    if (this.engine.isWindingUp(active.id, moveId)) {
      return;
    }
    let affected: readonly Position[];

    // Cone/Line/Slash/Dash all preview directionally (the fan/trail toward the cursor).
    if (this.isDirectionalPattern(move.targeting.kind)) {
      if (!tile) {
        this.previewDirection = null;
        this.previewTiles = [];
        this.board.clearPreview();
        this.chrome.updateInstruction("aimDirection");
        return;
      }
      const direction = directionFromTo(active.position, tile);
      if (direction === this.previewDirection) {
        return;
      }
      this.previewDirection = direction;
      this.previewDirectionIsDefault = false;
      const reach = move.targeting.kind === TargetingKind.Dash ? move.targeting.maxDistance : 1;
      const target = stepInDirection(active.position, direction, reach);
      affected = this.engine.tilesHitBy(active.id, moveId, target);
    } else {
      const isValidTarget =
        tile !== null &&
        this.targetActions(moveId).some((action) => positionEquals(action.targetPosition, tile));
      if (!isValidTarget || !tile) {
        this.previewTiles = [];
        this.board.clearPreview();
        return;
      }
      affected = this.engine.tilesHitBy(active.id, moveId, tile);
    }

    // A dash thrown back on the spot names its own tile: nobody there is a target.
    this.previewTiles =
      move.targeting.kind === TargetingKind.Dash
        ? affected.filter((position) => !positionEquals(position, active.position))
        : affected;
    this.board.clearPreview();
    if (move.targeting.kind === TargetingKind.Dash) {
      // Dash trail in yellow + landing/impact tile in the move's intent colour, so the
      // run-up reads apart from the hit (mirrors the tooltip's yellow dash cells).
      this.showDashPreview(moveId, move, active, affected);
    } else {
      this.board.showPreview(moveIntent(move), affected);
    }
    if (move.targeting.kind === TargetingKind.Blast && tile) {
      const grid = this.engine.getGrid();
      const impact = resolveBlastImpactTile(active.position, tile, grid, move);
      if (impact) {
        this.board.showPreview("blast", [impact]);
      }
    }
  }

  /**
   * Paint a dash: its run in yellow, and only the tile it really strikes in the move's colour. The
   * allies it runs past stay yellow, nothing happens to them. `resolveDash` names the last tile alone,
   * so the straight run-up is rebuilt here.
   */
  private showDashPreview(
    moveId: string,
    move: MoveDefinition,
    caster: PokemonInstance,
    footprint: readonly Position[],
  ): void {
    const landing = footprint.find((position) => !positionEquals(position, caster.position));
    if (!landing) {
      this.board.showPreview("dash", footprint);
      this.chrome.updateInstruction("aimDirection");
      return;
    }
    const outcome = this.engine.previewDash(caster.id, moveId, landing);
    this.chrome.updateInstruction(outcome?.isFatal ? "aimFatalDash" : "aimDirection");
    const struck = outcome?.struck ?? null;
    const direction = directionFromTo(caster.position, landing);
    const steps = manhattanDistance(caster.position, landing);
    const run = Array.from({ length: steps }, (_, index) =>
      stepInDirection(caster.position, direction, index + 1),
    ).filter((tile) => struck === null || !positionEquals(tile, struck));
    if (run.length > 0) {
      this.board.showPreview("dash", run);
    }
    if (struck) {
      this.board.showPreview(moveIntent(move), [struck]);
    }
  }

  private tryPickTarget(moveId: string, tile: Position): void {
    const action = this.resolveTargetAction(moveId, tile);
    if (!action) {
      return;
    }
    if (this.config.confirmAttack) {
      // Keep the buff/attack-coloured footprint preview from updateAttackPreview —
      // do NOT repaint the tile red (the confirm step only adds the flash +
      // damage estimates), so a buff/heal move stays blue through confirmation.
      const active = this.activePokemon();
      const isFatalDash =
        active !== null &&
        active !== undefined &&
        action.kind === ActionKind.UseMove &&
        this.engine.previewDash(active.id, moveId, action.targetPosition)?.isFatal === true;
      this.chrome.updateInstruction(isFatalDash ? "confirmFatalDash" : "confirm");
      this.setInputState({ phase: "confirm_attack", moveId, action });
      // Flash the living occupants of the locked footprint (parity, plan 123 4d-3).
      this.board.setPreviewFlash(this.previewOccupantIds());
      // Predicted-damage overlay on each target (parity, plan 123 4d-4; setting-gated).
      if (this.context.isDamagePreviewEnabled()) {
        this.board.setDamageEstimates(this.buildDamageEstimates(moveId, action));
        // Detailed forecast panel (plan 175) — every occupant of the footprint is a cyclable
        // target, allies included, since hitting one is a real (and sometimes wanted) outcome.
        this.previewTargetIds = this.previewSubjectIds(moveId, action);
        this.previewFocusIndex = this.defaultPreviewFocusIndex(action);
        this.refreshCombatPreview();
      }
      return;
    }
    this.resolveAttack(moveId, action);
  }

  /** Living Pokémon standing on the current preview footprint (confirm-phase flash). */
  private previewOccupantIds(): string[] {
    const ids: string[] = [];
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp <= 0) {
        continue;
      }
      if (this.previewTiles.some((tile) => positionEquals(pokemon.position, tile))) {
        ids.push(pokemon.id);
      }
    }
    return ids;
  }

  /** Whom the forecast panel details: the living in the footprint, and the fallen the move raises. */
  private previewSubjectIds(moveId: string, action: Action): string[] {
    const occupantIds = this.previewOccupantIds();
    const active = this.activePokemon();
    const raised =
      active && action.kind === ActionKind.UseMove
        ? this.engine.previewRaisedMon(active.id, moveId, action.targetPosition)
        : null;
    return raised?.isRevived === true ? [...occupantIds, raised.pokemon.id] : occupantIds;
  }

  /** Predicted-damage overlays for the enemies under the locked footprint (port of GameController.showDamageEstimates). */
  private buildDamageEstimates(moveId: string, action: Action): BoardDamageEstimate[] {
    const active = this.activePokemon();
    if (!active || action.kind !== ActionKind.UseMove) {
      return [];
    }
    const estimates: BoardDamageEstimate[] = [];
    if (this.engine.previewDash(active.id, moveId, action.targetPosition)?.isFatal) {
      estimates.push(this.knockOutEstimate(active));
    }
    for (const pokemon of this.state.pokemon.values()) {
      if (
        pokemon.currentHp <= 0 ||
        pokemon.id === active.id ||
        !this.previewTiles.some((tile) => positionEquals(pokemon.position, tile))
      ) {
        continue;
      }
      const fogged = pokemon.playerId !== this.viewerPlayerId() && this.context.isEnemyInfoHidden();
      const forecast = forecastAsShown(this.context, this.engine, this.state, {
        attacker: active,
        moveId,
        target: pokemon,
        targetPosition: action.targetPosition,
      });
      if (forecast?.isFatalGambit) {
        estimates.push(this.knockOutEstimate(pokemon));
        continue;
      }
      const estimate = forecast?.damage;
      if (!estimate) {
        continue;
      }
      const loss = ownLossOf(estimate);
      const immune = estimate.effectiveness === 0;
      // Nothing to show for a non-immune zero-damage hit.
      if (!immune && estimate.min === 0 && estimate.max === 0) {
        continue;
      }
      // Fog (plan 176): this overlay sits right above the target's head, beside a panel already
      // reading in percent — leaving it in absolute HP would both hand back the max HP the fog hides
      // and contradict the card on screen at the same instant.
      const clone =
        estimate.pastClone === undefined
          ? ""
          : `${this.context.translate("infoPanel.volatile.substituteHidden")} `;
      const label = immune
        ? this.context.translate("battle.immune")
        : `${clone}${
            fogged
              ? `${hpShareRange(estimate, pokemon.maxHp, "-")}%`
              : formatDamageRange(estimate.min, estimate.max)
          }${formatFacingSuffix(estimate.facingModifier)}`;
      estimates.push({
        pokemonId: pokemon.id,
        min: loss.min,
        max: loss.max,
        label,
        immune,
      });
    }
    return estimates;
  }

  private knockOutEstimate(pokemon: PokemonInstance): BoardDamageEstimate {
    return {
      pokemonId: pokemon.id,
      min: pokemon.currentHp,
      max: pokemon.currentHp,
      label: this.context.translate("combatPreview.ohko.headline"),
      immune: false,
    };
  }

  /**
   * The target the panel opens on: the one actually aimed at, not merely the first occupant of the
   * footprint — otherwise aiming a blast past an ally would open on the ally (game-designer, 2026-07-25).
   */
  private defaultPreviewFocusIndex(action: Action): number {
    if (action.kind !== ActionKind.UseMove) {
      return 0;
    }
    const aimed = this.previewTargetIds.findIndex((id) => {
      const pokemon = this.state.pokemon.get(id);
      return pokemon !== undefined && positionEquals(pokemon.position, action.targetPosition);
    });
    return aimed === -1 ? 0 : aimed;
  }

  /** Rebuild the attack extension + target card from the current focus. */
  private refreshCombatPreview(): void {
    this.refreshInfoPanel();
    this.refreshTileInfo();
  }

  /** Move the panel's focus to the next/previous target of the footprint, wrapping around. */
  private cycleCombatPreviewTarget(delta: number): void {
    const count = this.previewTargetIds.length;
    if (count <= 1) {
      return;
    }
    this.previewFocusIndex = (this.previewFocusIndex + delta + count) % count;
    this.refreshCombatPreview();
  }

  /** Tear down every confirm-phase overlay (board flash, damage labels, preview panel). */
  private clearConfirmPreview(): void {
    this.board.setPreviewFlash([]);
    this.board.setDamageEstimates([]);
    this.previewTargetIds = [];
    this.previewFocusIndex = 0;
    this.refreshInfoPanel();
  }

  /** Branch to the Hit&Run retreat picker, or execute directly. */
  private resolveAttack(moveId: string, action: Action): void {
    this.clearConfirmPreview();
    const active = this.activePokemon();

    // Move-copy (plan 144): Mimique (target-last). Confirming the ENEMY pick resolves the copy here
    // (so the flow is: target enemy → confirm → copy/fail → [if copied] target the copied move →
    // confirm). On success, re-enter targeting to place the copied move; on failure, fall through to
    // execute (the engine fizzles → MoveFailed + turn spent), so success and failure share the same
    // first "target + confirm" step.
    const callBase = this.moveDefinitions.get(moveId);
    if (
      active &&
      callBase?.callMove === CallMoveSourceKind.TargetLast &&
      active.pendingCalledMove?.sourceMoveId !== moveId &&
      action.kind === ActionKind.UseMove
    ) {
      const enemyId = this.engine.getGrid().getOccupant(action.targetPosition) ?? undefined;
      const prepared = this.engine.prepareCalledMove(active.id, moveId, enemyId);
      if (!("failed" in prepared)) {
        this.legalActions = this.engine.getLegalActions(active.playerId);
        this.enterAttackTarget(moveId);
        return;
      }
    }

    const move = active ? this.engine.getEffectiveMove(active.id, moveId) : null;
    const targeting = (move ?? this.moveDefinitions.get(moveId))?.targeting;
    if (
      active &&
      move &&
      targeting?.kind === TargetingKind.HitAndRun &&
      action.kind === ActionKind.UseMove &&
      this.mayComeBackFrom(active, move, action)
    ) {
      const retreatTiles = this.engine.retreatTilesOf(active.id, moveId);
      if (retreatTiles.length > 0) {
        this.board.setHighlights("retreat", retreatTiles);
        this.chrome.updateInstruction("selectRetreat");
        this.setInputState({ phase: "select_retreat_target", moveId, action, retreatTiles });
        return;
      }
    }
    this.executeAction(action);
  }

  /**
   * Demi-Tour and the like bring their user back only from a hit: no tile to ask for on nobody, nor on
   * foes the forecast announces as out of its reach. What it keeps secret, the question keeps too.
   */
  private mayComeBackFrom(
    active: PokemonInstance,
    move: MoveDefinition,
    { moveId, targetPosition }: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  ): boolean {
    const struckIds = this.engine
      .tilesHitBy(active.id, moveId, targetPosition)
      .flatMap((tile) => this.pokemonAt(tile)?.id ?? [])
      .filter((id) => id !== active.id);
    return struckIds.some((_id, index) => {
      const forecast = buildCombatPreviewView(
        this.context,
        this.engine,
        this.state,
        active.id,
        moveId,
        move,
        struckIds,
        index,
        targetPosition,
      );
      return forecast?.attack.outcome !== CombatPreviewOutcome.NoEffect;
    });
  }

  private tryPickRetreat(
    phase: Extract<InputState, { phase: "select_retreat_target" }>,
    tile: Position,
  ): void {
    if (!phase.retreatTiles.some((candidate) => positionEquals(candidate, tile))) {
      return;
    }
    if (phase.action.kind !== ActionKind.UseMove) {
      return;
    }
    this.executeAction({ ...phase.action, retreatPosition: { x: tile.x, y: tile.y } });
  }

  private enterDirection(): void {
    const active = this.activePokemon();
    if (!active) {
      return;
    }
    this.board.clearHighlights();
    this.setInputState({ phase: "select_direction" });
    // Hide the active's HUD while the direction arrows are up so the HP bar doesn't
    // clutter the choice; restore on
    // confirm/cancel (syncBoard never re-shows a hidden HUD on its own).
    this.board.setHudVisible(active.id, false);
    // Backing out has to tear the picker down and restore the HUD, which plain `onEscape` does NOT
    // do — hence a shared closure rather than routing the button through it (plan 183).
    const cancelDirection = (): void => {
      this.picker?.dispose();
      this.picker = null;
      this.board.setHudVisible(active.id, true);
      this.enterActionMenu();
    };
    this.chrome.showCancellableInstruction("selectDirection", cancelDirection);
    this.picker = this.board.showDirectionPicker(active.position, active.orientation, {
      onPreview: (direction) => this.board.setFacing(active.id, direction),
      onConfirm: (direction) => {
        this.picker = null;
        this.board.setHudVisible(active.id, true);
        this.executeAction({ kind: ActionKind.EndTurn, pokemonId: active.id, direction });
      },
      // Fired by the picker itself (Escape through the scene), so the handle is already gone.
      onCancel: () => {
        this.picker = null;
        this.board.setHudVisible(active.id, true);
        this.enterActionMenu();
      },
    });
  }

  private submitUndoMove(): void {
    const active = this.activePokemon();
    const undo = this.legalActions.find((a) => a.kind === ActionKind.UndoMove);
    if (active && undo) {
      this.executeAction(undo);
    }
  }

  // --- Action submission + event sequencing ---

  /**
   * Une action reçue d'un joueur distant (plan 201, Lot B2). **Seul point d'entrée du réseau dans la
   * vue.**
   *
   * Quatre contrôles, dans cet ordre — du moins cher au plus cher, et du plus révélateur au plus
   * banal :
   *
   * 1. **l'index** : sommes-nous au même point du journal ? (décision D3)
   * 2. **la place** : l'acteur courant appartient-il bien au camp émetteur ?
   * 3. **la légalité** : l'action est-elle dans `getLegalActions()`, retraite mise à part (piège 3) ;
   * 4. **le moteur** : et s'il la refuse quand même, c'est un refus aussi.
   *
   * 🔴 Un refus n'est **pas** une correction. L'émetteur a soumis à son propre moteur *avant* de
   * diffuser, donc quand on refuse, on est déjà divergents — on ne lui redemande rien (décision D1),
   * on compte. Trois refus **consécutifs** d'une même place et l'hôte l'élimine ; un succès remet le
   * compteur à zéro, parce qu'un hoquet isolé est un bug plausible et qu'un pair réellement divergent
   * voit **tout** refusé, donc atteint trois d'affilée.
   *
   * @returns ce qu'il est advenu de l'enveloppe — appliquée, gardée pour plus tard, ou refusée.
   *   🔴 « Gardée » n'est PAS un échec : l'appelant qui les confond s'arrête sur une action
   *   parfaitement légitime. Voir `RemoteActionOutcome`.
   */
  submitRemoteAction(envelope: RemoteActionEnvelope): RemoteActionOutcome {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return "rejected";
    }
    if (this.inputState.phase !== "waiting_remote") {
      // Pas encore notre attente : on garde, on ne juge pas. Voir `pendingRemoteActions`.
      this.keepPendingRemoteAction(envelope);
      return "kept";
    }
    const expected = this.engine.actionLogLength;
    if (envelope.actionIndex > expected) {
      /*
       * 🔴 EN AVANCE, donc LÉGITIME (plan 209, Lot C1). L'émetteur a vu plus d'actions que nous :
       * il en manque une, qui chemine encore sur le canal d'un autre pair. Rien ici n'accuse
       * personne — c'est le maillage qui n'ordonne pas entre ses canaux, pas ce pair qui triche.
       * On garde, et `refreshUI` la repêchera quand notre journal l'aura rattrapée.
       */
      this.keepPendingRemoteAction(envelope);
      this.config.onRemoteActionGap?.(expected);
      return "kept";
    }
    if (envelope.actionIndex < expected) {
      const [played] = this.actionsSince(envelope.actionIndex);
      if (JSON.stringify(played) === JSON.stringify(envelope.action)) {
        // La même, qu'un rattrapage nous avait déjà donnée : elle finit seulement son trajet.
        return "applied";
      }
      // EN RETARD, et différente : son journal a divergé du nôtre. Celui-là se refuse, et c'est le
      // seul écart d'index qui compte encore un refus.
      return this.rejectRemoteAction(envelope.seat, {
        kind: "desynced_index",
        expected,
        received: envelope.actionIndex,
      });
    }
    const active = this.activePokemon();
    if (!active || active.playerId !== envelope.playerId) {
      return this.rejectRemoteAction(envelope.seat, { kind: "not_this_seat" });
    }
    this.engine.prepareReceivedAction(envelope.action);
    if (!isLegalRemoteAction(this.engine.getLegalActions(active.playerId), envelope.action)) {
      return this.rejectRemoteAction(envelope.seat, { kind: "not_legal" });
    }
    const submitted = this.engine.submitAction(active.playerId, envelope.action);
    if (!submitted.success) {
      // Le moteur peut refuser ce que `getLegalActions` ne dit pas : la case de retraite, exclue de
      // la projection canonique à dessein, est validée ici et nulle part avant.
      return this.rejectRemoteAction(envelope.seat, {
        kind: "engine_refused",
        error: submitted.error,
      });
    }
    this.remoteRejectionsBySeat.delete(envelope.seat);
    this.afterActionAccepted(submitted.events);
    return "applied";
  }

  /**
   * Met une action distante de côté, et purge ce qui ne servira plus (plan 209, Lot C1).
   *
   * La purge n'est pas du confort : une action dont l'index est passé **sous** notre journal a été
   * appliquée par un autre chemin — un rattrapage `resync`, typiquement — et plus rien ne viendra
   * la réclamer. Sans ce ménage elle resterait à occuper le tampon pour toujours.
   */
  private keepPendingRemoteAction(envelope: RemoteActionEnvelope): void {
    const applied = this.engine.actionLogLength;
    for (let index = this.pendingRemoteActions.length - 1; index >= 0; index -= 1) {
      const kept = this.pendingRemoteActions[index];
      if (kept !== undefined && kept.actionIndex < applied) {
        this.pendingRemoteActions.splice(index, 1);
      }
    }
    if (this.pendingRemoteActions.length >= MAX_PENDING_REMOTE_ACTIONS) {
      /*
       * Plafond atteint : on jette la PLUS AVANCÉE, jamais la plus proche d'être jouée. Celle qu'on
       * sacrifie est la moins près de servir, et le rattrapage `resync` sait la redemander — alors
       * qu'abandonner la plus proche figerait la file qu'on essaie de vider.
       */
      let furthest = 0;
      for (let index = 1; index < this.pendingRemoteActions.length; index += 1) {
        const candidate = this.pendingRemoteActions[index];
        const current = this.pendingRemoteActions[furthest];
        if (
          candidate !== undefined &&
          current !== undefined &&
          candidate.actionIndex > current.actionIndex
        ) {
          furthest = index;
        }
      }
      this.pendingRemoteActions.splice(furthest, 1);
    }
    this.pendingRemoteActions.push(envelope);
  }

  /**
   * Retire du tampon l'action dont c'est le tour, s'il y en a une (plan 209, Lot C1).
   *
   * 🔴 Par index, jamais en tête de file — c'est tout l'intérêt du tampon. Voir
   * `pendingRemoteActions` pour ce que coûterait un `shift()`.
   */
  private takePendingRemoteAction(expected: number): RemoteActionEnvelope | undefined {
    const at = this.pendingRemoteActions.findIndex((envelope) => envelope.actionIndex === expected);
    if (at === -1) {
      return undefined;
    }
    const [taken] = this.pendingRemoteActions.splice(at, 1);
    return taken;
  }

  /**
   * Le combat est-il terminé ? (plan 202, retour de recette 2026-09-09.)
   *
   * Le module réseau en a besoin pour se taire : un abandon fait partir le pair, donc son canal se
   * referme, donc un délai de grâce s'ouvre — et le bandeau « en attente de reconnexion » s'affichait
   * **par-dessus l'écran de victoire**, à attendre quelqu'un dont la partie était déjà finie.
   */
  isBattleOver(): boolean {
    return this.inputState.phase === "battle_over";
  }

  /**
   * Les actions enregistrées **à partir** de cet index (plan 202, étape 5).
   *
   * Membre mince et volontairement mince : le rattrapage a besoin de la queue du journal, et la vue
   * n'expose pas son moteur pour autant. C'est le pendant en lecture de `submitRemoteAction`.
   */
  actionsSince(index: number): readonly Action[] {
    const { actions } = this.engine.exportReplay();
    // Avec celles qui attendent la fin d'une animation : leur auteur est peut-être déjà parti, et
    // personne d'autre ne les rendrait.
    for (let next = actions.length; ; next += 1) {
      const kept = this.pendingRemoteActions.find(({ actionIndex }) => actionIndex === next);
      if (kept === undefined) {
        return actions.slice(index);
      }
      actions.push(kept.action);
    }
  }

  /**
   * Combien d'actions ce moteur a déjà appliquées (plan 202, étape 5).
   *
   * C'est l'index qu'un revenant annonce en réclamant la suite. Un accesseur plutôt que
   * `actionsSince(0).length`, qui recopierait tout le journal pour le compter.
   */
  get appliedActionCount(): number {
    return this.engine.actionLogLength;
  }

  /**
   * Le camp d'un Pokemon, ou `null` s'il n'est pas de ce combat : le rattrapage en a besoin, ses actions
   * voyageant sans auteur. Rendu en `playerId` et non en place, que la vue ne connaît pas.
   */
  ownerOf(pokemonId: string): string | null {
    return this.state.pokemon.get(pokemonId)?.playerId ?? null;
  }

  /**
   * Un camp quitte la partie — abandon, ou parties qui ne concordent plus (plan 201).
   *
   * 🔴 **Seul point d'entrée du forfait dans la vue, et il doit l'être.** `engine.forfeit()` rend ses
   * événements ; les appeler depuis l'application sans les remettre à la file d'animation les rendait
   * **invisibles pour tout le monde** — rien n'écoute le moteur (`engine.on` n'a aucun appelant en
   * production), tout passe par `feedback.report` depuis `applyEvents`. Conséquence trouvée en revue :
   * l'équipe éliminée restait debout, la ligne de journal qui explique l'élimination ne s'affichait
   * jamais, la télémétrie de fin ne partait pas, il n'y avait pas d'écran de victoire, et
   * l'orchestrateur restait en attente **pour toujours**. Exactement la panne que ce lot existe pour
   * empêcher.
   *
   * Par ce chemin, tout retombe en place sans un cas particulier : `afterActionAccepted` persiste,
   * verrouille l'entrée, joue les événements — et le `BattleEnded` qu'ils portent déclenche
   * `enterBattleOver`, donc l'écran de victoire et la fermeture du salon.
   */
  applyForfeit(playerId: string, reason?: ForfeitReason): boolean {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return false;
    }
    const result = this.engine.forfeit(playerId, reason);
    if (!result.success) {
      return false;
    }
    this.afterActionAccepted(result.events);
    return true;
  }

  /**
   * Un camp quitte une partie en ligne (`applyForfeit`, au moment où tous les écrans en sont au même
   * point).
   *
   * La nouvelle arrive chez chacun à un instant différent, les autres ayant pu jouer entre-temps :
   * appliquée à réception, elle donnait des parties différentes, et les survivants étaient interrompus.
   * Le tour du camp parti est le seul point que personne ne passe sans lui, donc son équipe tombe
   * là, après les actions qu'il avait déjà envoyées. Quand son départ termine le combat, l'instant
   * n'importe plus : il est appliqué aussitôt.
   */
  withdraw(playerId: string, withdrawal: Withdrawal): void {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return;
    }
    if (!this.withdrawals.has(playerId)) {
      this.withdrawals.set(playerId, withdrawal);
    }
    this.settleWithdrawals(this.inputState.phase !== "animating");
  }

  /**
   * @param isTurnOpen faux tant qu'une animation court : l'empreinte de ce tour n'est pas encore partie,
   *   et elle se compare d'un écran à l'autre avant le départ.
   * @returns vrai si un camp vient de tomber : la suite repassera par `refreshUI`.
   */
  private settleWithdrawals(isTurnOpen: boolean): boolean {
    if (this.withdrawals.size === 0) {
      return false;
    }
    const standing = new Set<string>();
    for (const { playerId, currentHp } of this.state.pokemon.values()) {
      if (currentHp > 0) {
        standing.add(playerId);
      }
    }
    const leaving = [...this.withdrawals.keys()].filter((playerId) => standing.has(playerId));
    if (standing.size - leaving.length <= 1) {
      let hasFallen = false;
      for (const playerId of leaving) {
        hasFallen =
          this.applyForfeit(playerId, this.withdrawals.get(playerId)?.reason) || hasFallen;
      }
      return hasFallen;
    }
    const activePlayerId = this.activePokemon()?.playerId;
    if (!isTurnOpen || activePlayerId === undefined || !leaving.includes(activePlayerId)) {
      return false;
    }
    const next = this.engine.actionLogLength;
    const withdrawal = this.withdrawals.get(activePlayerId);
    if (withdrawal === undefined || next < withdrawal.actionIndex) {
      return false;
    }
    const hasPlayed = this.pendingRemoteActions.some(
      (kept) => kept.actionIndex === next && kept.playerId === activePlayerId,
    );
    return !hasPlayed && this.applyForfeit(activePlayerId, withdrawal.reason);
  }

  private rejectRemoteAction(seat: number, cause: RemoteActionRejectionCause): RemoteActionOutcome {
    const strike = (this.remoteRejectionsBySeat.get(seat) ?? 0) + 1;
    this.remoteRejectionsBySeat.set(seat, strike);
    this.config.onRemoteActionRejected?.({
      seat,
      strike,
      limit: REMOTE_REJECTION_LIMIT,
      cause,
    });
    return "rejected";
  }

  /**
   * Une action du joueur LOCAL. Elle part aux pairs en plus d'être appliquée — c'est le seul chemin
   * qui diffuse : l'IA tourne des deux côtés (décision #901), donc diffuser la sienne la ferait
   * jouer deux fois, et une action distante est déjà connue de tout le monde.
   */
  /**
   * `timedOut` marque une action née de l'expiration du chronomètre et non d'un choix (plan 202,
   * décision #952). Elle voyage avec elle, parce qu'à la réception un `end_turn` volontaire et un
   * `end_turn` subi sont **le même message** — et n'appellent pas la même conclusion.
   */
  private executeAction(action: Action, timedOut?: true): void {
    const active = this.activePokemon();
    if (!active) {
      return;
    }
    this.picker?.dispose();
    this.picker = null;
    // Relevé AVANT la soumission : c'est l'index que le pair confrontera au sien (décision D3).
    const actionIndex = this.engine.actionLogLength;
    const played = this.engine.withCopiedMon(action);
    const result = this.engine.submitAction(active.playerId, played);
    if (!result.success) {
      this.enterActionMenu();
      return;
    }
    this.config.onLocalAction?.(played, actionIndex, timedOut);
    this.afterActionAccepted(result.events);
  }

  /**
   * Ce qui suit toute action acceptée, d'où qu'elle vienne : persistance, verrouillage de l'entrée,
   * et la file d'animation. Partagé par le chemin local et le chemin réseau — sans quoi le second
   * aurait son propre cycle de vie à maintenir en parallèle du premier.
   */
  private afterActionAccepted(events: readonly BattleEvent[]): void {
    // Persist before the animation, not after: the action is already committed to the engine, and a
    // tab discarded mid-animation must resume with it (plan 181).
    this.config.onActionCommitted?.();
    this.setInputState({ phase: "animating" });
    this.chrome.hideMenus();
    this.board.clearHighlights();
    this.enqueueEvents(events, () => this.refreshUI());
  }

  /** Queue a batch of events to apply to the board, then run `next` once drained. */
  private enqueueEvents(events: readonly BattleEvent[], next: () => void): void {
    this.queue.enqueue(async () => {
      await this.applyEvents(events);
      // Left, or stopped, while the batch was playing: its verdict is already given.
      if (this.disposed || this.inputState.phase === "battle_over") {
        return;
      }
      const ended = events.find((event) => event.type === BattleEventType.BattleEnded);
      if (ended && ended.type === BattleEventType.BattleEnded) {
        this.enterBattleOver(ended.winnerId);
        return;
      }
      /*
       * Plan 210, lot D2 : APRÈS `applyEvents`, donc après que la chute du dernier Pokemon ait été
       * jouée en entier — le joueur doit la voir avant qu'on lui dise ce qu'elle signifie. Puis la
       * file continue : le combat se poursuit derrière le dialogue, c'est ce que « Continuer à
       * regarder » promet.
       */
      if (shouldAnnounceLocalElimination(events, this.config.localPlayerIds)) {
        this.chrome.showEliminated();
      }
      next();
    });
  }

  private async applyEvents(engineEvents: readonly BattleEvent[]): Promise<void> {
    const events = blowsBeforeFalls(engineEvents);
    // A mon struck several times sees its bar step down hit by hit, paced to the floating numbers.
    const hitsByTarget = new Map<string, number>();
    for (const event of events) {
      if (event.type === BattleEventType.DamageDealt && event.amount > 0) {
        hitsByTarget.set(event.targetId, (hitsByTarget.get(event.targetId) ?? 0) + 1);
      }
    }

    // Entry hazards (plan 131): the engine resolves every trapped tile up front, but the player
    // should see each tick AS the sprite steps onto that tile: the
    // PokemonMoved handler replays them through moveAlongPath's per-tile callback, and the main loop
    // skips those. A trigger without a step (Anti-Air, Interversion…) plays there.
    const hazardsTold = new Set<BattleEvent>();

    let attack: AttackStaging | null = null;
    // One stat effect per Pokémon and direction per batch: a move raising two stats reads as one rise.
    const statEffectsShown = new Set<string>();

    for (const [index, event] of events.entries()) {
      if (this.disposed) {
        return;
      }
      if (hazardsTold.has(event)) {
        continue;
      }
      if (attack && AFTER_ATTACK_EVENT_TYPES.has(event.type)) {
        // A new move or the turn's end closes the attack; anything else only waits for its swing.
        const closes =
          event.type === BattleEventType.MoveStarted || event.type === BattleEventType.TurnEnded;
        await (closes ? this.endAttack(attack) : this.finishAttack(attack));
        if (this.disposed) {
          return;
        }
        if (closes) {
          attack = null;
        }
      }
      // Damage on the attacker itself (recoil) kicks its Hurt pose: let the swing finish first.
      if (
        attack?.done &&
        event.type === BattleEventType.DamageDealt &&
        event.targetId === attack.attackerId &&
        !attack.pendingStrikes.has(event)
      ) {
        await this.finishAttack(attack);
        if (this.disposed) {
          return;
        }
      }
      // A deferred blow (multi-hit, dash) lands before its number and damage blink show.
      if (event.type === BattleEventType.DamageDealt) {
        const strike = attack?.pendingStrikes.get(event);
        if (attack && strike) {
          attack.pendingStrikes.delete(event);
          this.playStrike(attack, strike);
        }
      }
      // Le verdict d'une ball (« Capturé ! ») s'annonce une fois la ball retombée, pas avant le lancer ;
      // l'icône d'un objet monte une fois le geste du dresseur fini.
      if (
        event.type !== BattleEventType.BallThrown &&
        event.type !== BattleEventType.AdventureItemUsed
      ) {
        this.feedback.report(event);
        this.showTold(event, events.slice(index + 1));
      }
      if (
        (event.type === BattleEventType.FieldGlobalPosted &&
          (event.kind === FieldGlobalKind.Gravity || event.kind === FieldGlobalKind.MagicRoom)) ||
        event.type === BattleEventType.SmackedDown
      ) {
        // Land the mon(s) just grounded (Gravité / Zone Magique / Anti-Air) BEFORE the immediate
        // terrain/hazard damage floats, so a mon visibly touches down first instead of dying mid-air.
        this.refreshGroundingPose();
        await combatBeat(BATTLE_STEP_DELAY_MS);
      }
      if (event.type === BattleEventType.DamageDealt && "targetId" in event) {
        this.flashDamage(event.targetId);
        if ((hitsByTarget.get(event.targetId) ?? 0) > 1 && event.amount > 0) {
          await combatBeat(BATTLE_TEXT_QUEUE_DELAY_MS);
        }
      }
      if (event.type === BattleEventType.SuperFangApplied) {
        // Croc Fatal deals fixed HP damage without a Damage effect — mirror the single-hit reaction
        // (red flash) so it reads as an attack, not a passive HP tick.
        this.flashDamage(event.targetId);
      }
      if (event.type === BattleEventType.MoveCharging) {
        this.playChargeEffect(event.pokemonId, event.moveId);
      }
      if (event.type === BattleEventType.TurnStarted) {
        // Announced from `refreshUI`, once the camera has turned to the newcomer.
        this.turnToAnnounce = event.pokemonId;
      }
      this.playEventEffects(event, attack, statEffectsShown);

      if (event.type === BattleEventType.MoveStarted) {
        // Face the target and play the move's category animation (plan 122 4c-3) up to the blow:
        // its reactions then play during the rest of the swing (plan 233).
        attack = await this.stageAttack(event, events, index);
        if (this.disposed) {
          return;
        }
      } else if (
        event.type === BattleEventType.PokemonMoved ||
        event.type === BattleEventType.PokemonDashed
      ) {
        // Glide along the path with per-step Walk/Hop + flyer glide (plan 123 4d-5).
        const moverTypes = this.engine.getPokemonTypes(event.pokemonId);
        const mover = this.state.pokemon.get(event.pokemonId);
        // Gravité / Anti-Air: a grounded flyer walks like a land mon (no glide/hover) — mirror the core grounding.
        const moverGrounded = mover !== undefined && isEffectivelyGrounded(this.state, mover);
        this.config.onPresentationCue?.({
          kind: PresentationCueKind.Movement,
          pokemonId: event.pokemonId,
          phase: MovementPhase.Start,
        });
        await this.board.moveAlongPath(event.pokemonId, event.path, {
          isFlying: moverTypes.includes(PokemonType.Flying) && !moverGrounded,
          isGhost: moverTypes.includes(PokemonType.Ghost),
          onTileReached: this.entryHazardTickFor(
            event.pokemonId,
            events.slice(index + 1),
            hazardsTold,
          ),
          // A dash runs on its attack swing, set off at the swing's impact (playtest 2026-10-07). The
          // engine reports the run as an ordinary PokemonMoved: it is the attacker moving mid-attack,
          // before its blows land.
          keepPose:
            attack?.attackerId === event.pokemonId &&
            attack.pendingStrikes.size > 0 &&
            attack.swinging,
        });
        this.config.onPresentationCue?.({
          kind: PresentationCueKind.Movement,
          pokemonId: event.pokemonId,
          phase: MovementPhase.End,
        });
        if (this.disposed) {
          return;
        }
        this.syncBoard(events.slice(index + 1));
      } else if (
        event.type === BattleEventType.KnockbackApplied ||
        event.type === BattleEventType.IceSlideApplied
      ) {
        // Glide to the pushed tile instead of snapping (plan 123 4d-2). Knockback
        // plays the Hurt pose; the ice slide just drifts.
        this.config.onPresentationCue?.({
          kind: PresentationCueKind.Movement,
          pokemonId: event.pokemonId,
          phase: MovementPhase.Start,
        });
        await this.board.impactGlide(event.pokemonId, event.to, {
          hurt: event.type === BattleEventType.KnockbackApplied,
        });
        this.config.onPresentationCue?.({
          kind: PresentationCueKind.Movement,
          pokemonId: event.pokemonId,
          phase: MovementPhase.End,
        });
        if (this.disposed) {
          return;
        }
        this.syncBoard(events.slice(index + 1));
      } else if (event.type === BattleEventType.KnockbackBlocked) {
        await this.board.impactShake(event.pokemonId);
        if (this.disposed) {
          return;
        }
      } else if (event.type === BattleEventType.SubstitutePosted) {
        // Clonage posted: swap the sprite to the dummy doll. The HP bar keeps
        // showing the holder's own HP.
        this.board.setSubstitute(event.pokemonId, true);
      } else if (event.type === BattleEventType.SubstituteDamaged) {
        // The doll absorbs the hit: flash it (the floating "-N" comes from feedback).
        this.flashDamage(event.pokemonId);
      } else if (event.type === BattleEventType.SubstituteBroken) {
        // Doll destroyed: reveal the real sprite again.
        this.board.setSubstitute(event.pokemonId, false);
      } else if (event.type === BattleEventType.MegaEvolved) {
        await this.playMegaEvolution(event.pokemonId, event.definitionId);
        if (this.disposed) {
          return;
        }
      } else if (event.type === BattleEventType.FormChanged) {
        if (isMegaForm(event.formId)) {
          // Shown by its `MegaEvolved`, light and all.
          continue;
        }
        // A weather look (Ceriflor, Morphéo) or a battle form (Exagide): the sprite, then the portraits.
        this.board.setSpecies(event.pokemonId, event.formId);
        this.refreshTimeline();
        if (event.isAfterKo !== true) {
          await combatBeat(BATTLE_STEP_DELAY_MS);
        }
      } else if (event.type === BattleEventType.Transformed) {
        // Morphing / Imposteur: swap the sprite to the copied species; syncBoard refreshes
        // the move menu + HUD from the core state (HP bar stays the morphed mon's own).
        this.board.setSpecies(event.pokemonId, event.intoDefinitionId);
        this.syncBoard(events.slice(index + 1));
      } else if (
        event.type === BattleEventType.WallImpactDealt ||
        event.type === BattleEventType.TerrainDamageDealt ||
        event.type === BattleEventType.FallDamageDealt ||
        (event.type === BattleEventType.EntryHazardTriggered && event.damage !== undefined)
      ) {
        // Dash-into-wall recoil / psychic-barrier impact / terrain tick / fall (cliff
        // or knockback into lava/deep water): flash the victim before any following PokemonKo (the
        // floating "-N" comes from feedback.report). Victim is `pokemonId`, not `targetId`.
        this.flashDamage(event.pokemonId);
      } else if (event.type === BattleEventType.PainSplitApplied) {
        this.flashDamage(event.targetId);
      } else if (event.type === BattleEventType.EndeavorApplied) {
        this.flashDamage(event.targetId);
      } else if (event.type === BattleEventType.FutureSightStruck) {
        // Prescience landing: flash every occupant of the AoE (KO handled separately).
        for (const hit of event.hits) {
          this.flashDamage(hit.pokemonId);
        }
      } else if (
        (event.type === BattleEventType.PokemonKo ||
          event.type === BattleEventType.PokemonEliminated) &&
        !this.faintsPlayed.has(event.pokemonId)
      ) {
        // A K.O. is followed by its Eliminated: one fall, one cry (plan 238 playtest heard two).
        this.faintsPlayed.add(event.pokemonId);
        // Let the victim's damage reaction (Hurt pose + red flash) finish before the
        // Faint collapse: the preceding DamageDealt kicked the Hurt one-shot without
        // awaiting, so without this the KO cuts in the instant the hit lands. Wait the
        // longer of the Hurt pose and the flash (the flash covers atlases lacking Hurt).
        const hurtMs = Math.max(
          this.board.hurtAnimationDurationMs(event.pokemonId),
          DAMAGE_FLASH_TOTAL_MS,
        );
        await combatBeat(hurtMs);
        if (this.disposed) {
          return;
        }
        const megaId = this.shownMegas.get(event.pokemonId);
        this.config.onPresentationCue?.({
          kind: PresentationCueKind.Faint,
          pokemonId: event.pokemonId,
          ...(megaId === undefined ? {} : { megaId }),
        });
        // The cry first, heard whole, then the fall (PokeRogue's order, plan 238).
        await this.config.presentationSettled?.();
        if (this.disposed) {
          return;
        }
        // syncBoard plays the Faint pose (freeze on the last frame); wait its real
        // length so the fall plays out fully before the next beat, falling back
        // to the fixed step delay.
        this.syncBoard(events.slice(index + 1));
        await combatBeat(this.board.koAnimationDurationMs(event.pokemonId) || BATTLE_STEP_DELAY_MS);
        await combatBeat(KO_PAUSE_MS);
      } else if (event.type === BattleEventType.AdventureItemUsed) {
        // Le soin brille sur le Pokémon au moment où le dresseur donne l'objet (image « use » du
        // geste) ; un objet perdu (case vide, sans effet) ne brille sur personne.
        const gesture = this.startTrainerGesture(event.userId, "Item");
        await gesture.impact;
        if (this.disposed) {
          return;
        }
        const targetId = event.targetId;
        const helped = event.hpRestored > 0 || event.curedStatus !== undefined;
        if (targetId !== undefined && helped) {
          this.playEffectOn(targetId, MoveEffectForm.Heal);
        }
        this.feedback.report(event);
        this.showTold(event, events.slice(index + 1));
        await gesture.done;
        await combatBeat(BATTLE_STEP_DELAY_MS);
      } else if (event.type === BattleEventType.BallThrown) {
        await this.playBallThrow(event);
        if (this.disposed) {
          return;
        }
        this.feedback.report(event);
      } else if (event.type === BattleEventType.TrainerReturned) {
        // Le dresseur à terre revient (plan 255) : comme une renaissance, à sa nouvelle case.
        this.faintsPlayed.delete(event.pokemonId);
        this.syncBoard(events.slice(index + 1));
        await combatBeat(BATTLE_STEP_DELAY_MS);
      } else if (event.type === BattleEventType.PokemonRevived) {
        this.faintsPlayed.delete(event.pokemonId);
        // Vœu Soin (healing-wish): bring the target back / top it off, then let the beat breathe.
        this.syncBoard(events.slice(index + 1));
        await combatBeat(BATTLE_STEP_DELAY_MS);
      } else if (BOARD_EVENT_TYPES.has(event.type)) {
        this.syncBoard(events.slice(index + 1));
        await combatBeat(BATTLE_STEP_DELAY_MS);
      }
      // Keep the info panel HP/badges live as damage, status and KO events drain.
      this.refreshInfoPanel();
    }
    if (attack) {
      await this.endAttack(attack);
      if (this.disposed) {
        return;
      }
    }
    this.syncBoard();
    this.refreshInfoPanel();
    this.refreshTileInfo();
  }

  /**
   * Plan 233: play a move's animation up to its hit frame. The blow's impact (white flash, shake,
   * hit-stop) plays right there — unless the attacker first dashes to its target or the move strikes
   * several times, in which case each blow plays its impact as its DamageDealt comes up.
   */
  private async stageAttack(
    event: MoveStartedEvent,
    events: readonly BattleEvent[],
    index: number,
  ): Promise<AttackStaging> {
    const { attackerId, moveId } = event;
    const { strikes, displacedBeforeHit } = collectStrikes(events, index, attackerId);
    const move = this.moveDefinitions.get(event.resolvedMoveId ?? moveId);
    const caster = this.state.pokemon.get(attackerId)?.position;
    const form = move
      ? moveEffectForm(
          move,
          targetRelation(move, caster ? { caster, affectedTiles: event.affectedTiles } : undefined),
        )
      : null;
    const attack: AttackStaging = {
      attackerId,
      moveId,
      resolvedMoveId: event.resolvedMoveId ?? moveId,
      startedAtMs: combatClock.now(),
      moveType: event.resolvedType ?? move?.type ?? PokemonType.Normal,
      done: null,
      effectsDone: [],
      drains: move?.effects.some((effect) => effect.kind === EffectKind.Drain) === true,
      trailing: false,
      form,
      swinging: false,
      pendingStrikes: strikes,
      pauseBudgetMs: MAX_ACTION_PAUSE_MS,
    };
    this.config.onPresentationCue?.({ kind: PresentationCueKind.AttackStart, attackerId, moveId });
    if (isInstantCombat()) {
      // Instantanée: no swing at all — face the target and land the blow straight away.
      this.board.setFacing(attackerId, event.direction);
      this.flashWhite(attackerId, INSTANT_ATTACKER_HIGHLIGHT_MS);
      // No swing to wait for, but the attack still ends — its cue marks the beat.
      attack.done = Promise.resolve();
    } else {
      // Melee families lunge at their target on the blow, as PMD Origins' contact poses do.
      const playback = this.board.playAttack(
        attackerId,
        event.direction,
        form === null || !move ? CastPose.Attack : castPose(form, move),
        {
          lunge: form !== null && LUNGE_FORMS.has(form),
        },
      );
      attack.done = playback.done;
      attack.swinging = true;
      void playback.done.then(() => {
        attack.swinging = false;
      });
      await playback.impact;
      if (this.disposed) {
        return attack;
      }
    }
    this.config.onPresentationCue?.({ kind: PresentationCueKind.Impact, attackerId, moveId });
    // Melee families mark each blow as it lands (`playImpactSpark`), not the swing itself.
    if (move && form !== null && !STRIKE_MARK_FORMS.has(form) && !isInstantCombat()) {
      // Plan 234: the move's effect leaves on the swing's impact frame; a travelling one (a
      // projectile, a beam) carries the blow, which then lands on its arrival.
      if (form === MoveEffectForm.Rush) {
        attack.trailing = true;
        this.board.setAfterImages(attackerId, true);
      }
      const effect = this.playMoveEffect(event, form, attack);
      attack.effectsDone.push(effect.done);
      await effect.impact;
      if (this.disposed) {
        return attack;
      }
    }
    if (displacedBeforeHit) {
      // A dash sets off on the swing's impact frame (playtest 2026-10-07): the run carries the blow
      // instead of waiting for the whole swing in place, the swing playing on during the run.
      attack.done = Promise.resolve();
    }
    const struckTargets = new Set([...strikes.values()].map((strike) => strike.targetId));
    const multiHit = struckTargets.size < strikes.size;
    if (!multiHit && !displacedBeforeHit) {
      const landed = [...strikes.values()];
      strikes.clear();
      this.playImpact(attack, landed);
    }
    return attack;
  }

  /** A two-turn move's first turn: the caster gathers power, tinted by the move's type (plan 234). */
  private playChargeEffect(pokemonId: string, moveId: string): void {
    const caster = this.state.pokemon.get(pokemonId);
    const move = this.moveDefinitions.get(moveId);
    if (!caster || !move || isInstantCombat()) {
      return;
    }
    const playback = this.board.playMoveEffect(pokemonId, {
      form: MoveEffectForm.Charge,
      type: move.type,
      targetPosition: caster.position,
      affectedTiles: [caster.position],
      effectiveness: 1,
    });
    this.cueEffect(MoveEffectForm.Charge, playback);
  }

  /**
   * An effect on one Pokémon, where it stands now (plan 234): a stat change, a heal, a status, a
   * shield, a blocked status — or a recoil's spark (`type` then tints it).
   */
  private playEffectOn(
    pokemonId: string,
    form: MoveEffectForm,
    details: { status?: StatusType; type?: PokemonType } = {},
  ): void {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon || isInstantCombat()) {
      return;
    }
    const playback = this.board.playMoveEffect(pokemonId, {
      form,
      type: details.type ?? PokemonType.Normal,
      targetPosition: pokemon.position,
      affectedTiles: [],
      effectiveness: 1,
      ...(details.status === undefined ? {} : { status: details.status }),
    });
    this.cueEffect(form, playback, details.status);
  }

  /** The effects a battle event shows on a Pokémon, beyond the move's own (plan 234). */
  private playEventEffects(
    event: BattleEvent,
    attack: AttackStaging | null,
    statEffectsShown: Set<string>,
  ): void {
    switch (event.type) {
      case BattleEventType.StatChanged: {
        const key = `${event.targetId}:${Math.sign(event.stages)}`;
        if (event.stages !== 0 && !statEffectsShown.has(key)) {
          statEffectsShown.add(key);
          this.playEffectOn(
            event.targetId,
            event.stages > 0 ? MoveEffectForm.StatUp : MoveEffectForm.StatDown,
          );
        }
        break;
      }
      case BattleEventType.StatusApplied:
        this.playEffectOn(event.targetId, MoveEffectForm.Status, { status: event.status });
        break;
      case BattleEventType.TurnStarted: {
        // A lasting (major) status bites or holds the Pokémon back at the start of its turn.
        const status = this.state.pokemon
          .get(event.pokemonId)
          ?.statusEffects.find((effect) => isMajorStatus(effect.type))?.type;
        if (status !== undefined) {
          this.playEffectOn(event.pokemonId, MoveEffectForm.Status, { status });
        }
        break;
      }
      case BattleEventType.ConfusionTriggered:
        this.playEffectOn(event.pokemonId, MoveEffectForm.Status, { status: StatusType.Confused });
        break;
      case BattleEventType.InfatuationTriggered:
        this.playEffectOn(event.pokemonId, MoveEffectForm.Status, {
          status: StatusType.Infatuated,
        });
        break;
      case BattleEventType.HpRestored:
      case BattleEventType.WishHealed:
        this.playEffectOn(event.pokemonId, MoveEffectForm.Heal);
        break;
      case BattleEventType.DefenseTriggered:
        if (event.blocked) {
          this.playEffectOn(event.defenderId, MoveEffectForm.Shield);
        }
        break;
      case BattleEventType.StatusBlocked:
        this.playEffectOn(event.pokemonId, MoveEffectForm.Blocked);
        break;
      case BattleEventType.DamageDealt:
        if (event.drainedBy !== undefined) {
          this.playSeedDrain(event.targetId, event.drainedBy);
        }
        if (event.recoil === true) {
          this.playEffectOn(event.targetId, MoveEffectForm.Impact, {
            type: attack?.moveType ?? PokemonType.Normal,
          });
        }
        break;
      default:
        break;
    }
  }

  /** Vampigraine's tick, at the end of the seeded Pokémon's turn: its HP fly back to the sower. */
  private playSeedDrain(seededId: string, sowerId: string): void {
    const seeded = this.state.pokemon.get(seededId);
    if (!seeded || isInstantCombat()) {
      return;
    }
    const playback = this.board.playMoveEffect(sowerId, {
      form: MoveEffectForm.Drain,
      type: PokemonType.Grass,
      targetPosition: seeded.position,
      affectedTiles: [],
      effectiveness: 1,
      targetPokemonId: seeded.id,
    });
    this.cueEffect(MoveEffectForm.Drain, playback);
  }

  /** A draining blow: bubbles fly back from its target to the caster (plan 234), as in the series. */
  private playDrainEffect(attack: AttackStaging, strike: Strike): void {
    const target = this.state.pokemon.get(strike.targetId);
    if (
      !attack.drains ||
      !target ||
      strike.targetId === attack.attackerId ||
      strike.effectiveness <= 0 ||
      isInstantCombat()
    ) {
      return;
    }
    const playback = this.board.playMoveEffect(attack.attackerId, {
      form: MoveEffectForm.Drain,
      type: attack.moveType,
      targetPosition: target.position,
      affectedTiles: [],
      effectiveness: 1,
      targetPokemonId: strike.targetId,
      moveId: attack.resolvedMoveId,
    });
    attack.effectsDone.push(playback.done);
    this.cueEffect(MoveEffectForm.Drain, playback);
  }

  /** Start a move's visual effect (plan 234), announced to the presentation cues. */
  private playMoveEffect(
    event: MoveStartedEvent,
    form: MoveEffectForm,
    attack: AttackStaging,
  ): MoveEffectPlayback {
    const playback = this.board.playMoveEffect(event.attackerId, {
      form,
      type: attack.moveType,
      targetPosition: event.targetPosition,
      affectedTiles: event.affectedTiles,
      effectiveness: 1,
      moveId: attack.resolvedMoveId,
      sinceAttackStartMs: combatClock.now() - attack.startedAtMs,
    });
    this.cueEffect(form, playback);
    return playback;
  }

  /**
   * A blow's visual on its target (one per blow, none on an immunity or in Instantanée): the melee
   * family's own mark, tinted by the type and struck from the caster; a blade's sweep already
   * covers it; any other move shows the generic spark.
   */
  private playImpactSpark(attack: AttackStaging, strike: Strike): void {
    const target = this.state.pokemon.get(strike.targetId);
    if (strike.effectiveness <= 0 || isInstantCombat() || !target) {
      return;
    }
    if (attack.form === MoveEffectForm.Blade) {
      return;
    }
    if (attack.form !== null && STRIKE_MARK_FORMS.has(attack.form)) {
      const playback = this.board.playMoveEffect(attack.attackerId, {
        form: attack.form,
        type: attack.moveType,
        targetPosition: target.position,
        affectedTiles: [target.position],
        effectiveness: strike.effectiveness,
        targetPokemonId: strike.targetId,
        moveId: attack.resolvedMoveId,
      });
      this.cueEffect(attack.form, playback);
      return;
    }
    // Played from the struck Pokémon's tile as the board shows it now (a knockback comes after).
    const playback = this.board.playMoveEffect(strike.targetId, {
      form: MoveEffectForm.Impact,
      type: attack.moveType,
      targetPosition: target.position,
      affectedTiles: [],
      effectiveness: strike.effectiveness,
      moveId: attack.resolvedMoveId,
    });
    this.cueEffect(MoveEffectForm.Impact, playback);
  }

  /** Light gathers, the sprite changes inside it, a wave leaves the Mega: the same for every side. */
  private async playMegaEvolution(pokemonId: string, definitionId: string): Promise<void> {
    this.playEffectOn(pokemonId, MoveEffectForm.MegaGather);
    const { impact, sign, done } = this.board.playMegaEvolution(pokemonId, definitionId);
    await impact;
    if (this.disposed) {
      return;
    }
    this.showMegaSign(pokemonId, definitionId);
    this.playEffectOn(pokemonId, MoveEffectForm.MegaBurst);
    this.refreshTimeline();
    await sign;
    if (this.disposed) {
      return;
    }
    this.config.onPresentationCue?.({ kind: PresentationCueKind.MegaCry, megaId: definitionId });
    await done;
    await this.config.presentationSettled?.();
    await combatBeat(BATTLE_STEP_DELAY_MS);
  }

  private showMegaSign(pokemonId: string, definitionId: string): void {
    if (isMegaForm(definitionId)) {
      this.shownMegas.set(pokemonId, definitionId);
    } else {
      this.shownMegas.delete(pokemonId);
    }
    this.board.setMegaSign(pokemonId, isMegaForm(definitionId));
  }

  private cueEffect(form: MoveEffectForm, playback: MoveEffectPlayback, status?: StatusType): void {
    if (playback.durationMs <= 0) {
      return;
    }
    this.config.onPresentationCue?.({
      kind: PresentationCueKind.Effect,
      form,
      durationMs: playback.durationMs,
      impactMs: playback.impactMs,
      ...(status === undefined ? {} : { status }),
    });
  }

  /** A blow whose impact was deferred to its own DamageDealt (multi-hit, dash). */
  private playStrike(attack: AttackStaging, strike: Strike): void {
    const moreBlowsOnTarget = [...attack.pendingStrikes.values()].some(
      (pending) => pending.targetId === strike.targetId,
    );
    if (moreBlowsOnTarget) {
      // An intermediate blow of a multi-hit move: no hit-stop (it would pile up).
      this.config.onPresentationCue?.({ kind: PresentationCueKind.Hit, ...strike, rankOnBeat: 0 });
      this.playImpactSpark(attack, strike);
      return;
    }
    this.playImpact(attack, [strike]);
  }

  /**
   * Land blows at once: the attacker and its targets hold their frame for the strongest blow's
   * hit-stop, within the action budget. Nothing waits for it: the blow's damage (darkening blink,
   * Hurt pose, bar, number) lands on the same beat, the Hurt pose itself held by the freeze.
   */
  private playImpact(attack: AttackStaging, strikes: readonly Strike[]): void {
    let pauseMs = 0;
    for (const [rankOnBeat, strike] of strikes.entries()) {
      this.config.onPresentationCue?.({ kind: PresentationCueKind.Hit, ...strike, rankOnBeat });
      this.playImpactSpark(attack, strike);
      this.playDrainEffect(attack, strike);
      pauseMs = Math.max(pauseMs, hitStopMs(strike.effectiveness, strike.critical));
    }
    pauseMs = Math.min(pauseMs, attack.pauseBudgetMs);
    if (pauseMs <= 0) {
      return;
    }
    attack.pauseBudgetMs -= pauseMs;
    this.config.onPresentationCue?.({ kind: PresentationCueKind.HitStop, durationMs: pauseMs });
    this.board.holdFrame(attack.attackerId, pauseMs);
    for (const strike of strikes) {
      this.board.holdFrame(strike.targetId, pauseMs);
    }
  }

  /** Darkening damage blink (+ Hurt pose) on a Pokémon, announced to the presentation cues. */
  private flashDamage(pokemonId: string): void {
    this.board.flashDamage(pokemonId);
    this.cueSpriteEffect(pokemonId, SpriteEffect.DamageFlash, DAMAGE_FLASH_TOTAL_MS);
  }

  private flashWhite(pokemonId: string, durationMs: number): void {
    this.board.flashWhite(pokemonId, durationMs);
    this.cueSpriteEffect(pokemonId, SpriteEffect.WhiteFlash, durationMs);
  }

  private cueSpriteEffect(pokemonId: string, effect: SpriteEffect, durationMs: number): void {
    this.config.onPresentationCue?.({
      kind: PresentationCueKind.SpriteEffect,
      pokemonId,
      effect,
      durationMs,
    });
  }

  /** Wait for the attack animation in flight to end. */
  private async finishAttack(attack: AttackStaging): Promise<void> {
    const done = attack.done;
    attack.done = null;
    await done;
  }

  /**
   * The attack's whole action is over — swing, dash and every blow — and its cue fires. Not at the
   * swing's end: a dash move lands its blow after the swing, at the end of the run.
   */
  private async endAttack(attack: AttackStaging): Promise<void> {
    await this.finishAttack(attack);
    await Promise.all(attack.effectsDone);
    if (attack.trailing) {
      this.board.setAfterImages(attack.attackerId, false);
    }
    this.config.onPresentationCue?.({
      kind: PresentationCueKind.AttackEnd,
      attackerId: attack.attackerId,
      moveId: attack.moveId,
    });
    await this.config.presentationSettled?.();
  }

  /**
   * Lancer de ball (plan 258) : la ball vole de la main du dresseur au sauvage, l'avale en se posant,
   * tremble une fois par secousse, puis le relâche ou le garde. Sans icône de ball, le sauvage
   * clignote à chaque secousse (plan 255). La chute de K.O. du capturé ne joue pas : le
   * `PokemonEliminated` qui suit la capture la sauterait.
   */
  private async playBallThrow(
    event: Extract<BattleEvent, { type: typeof BattleEventType.BallThrown }>,
  ): Promise<void> {
    // La ball quitte la main au moment fort du geste, pas à sa fin : elle suit le mouvement.
    const gesture = this.startTrainerGesture(event.throwerId, "Throw");
    await gesture.impact;
    if (this.disposed) {
      return;
    }
    const wild =
      event.outcome === BallOutcome.Captured || event.outcome === BallOutcome.BrokeFree
        ? event.targetId
        : undefined;
    const url = this.context.getAdventureItemIconUrl?.(event.itemId) ?? null;
    if (url === null) {
      if (wild !== undefined) {
        await this.flashBallShakes(wild, event.shakes);
      }
      if (this.disposed) {
        return;
      }
    } else {
      this.ballCue(BallCue.Throw);
      const ball = this.board.throwBall(event.throwerId, event.targetPosition, url);
      await ball.landed;
      if (this.disposed) {
        ball.dispose();
        return;
      }
      this.ballCue(BallCue.Bounce);
      if (wild === undefined) {
        // Case vide ou dresseur qui bloque : la ball s'ouvre sur rien et se perd.
        this.ballCue(BallCue.Release);
        await ball.open();
        ball.dispose();
        await combatBeat(BATTLE_STEP_DELAY_MS);
        return;
      }
      // L'éclair de l'ouverture couvre le sauvage au moment où il disparaît.
      this.board.setRemoved(wild, true);
      this.ballCue(BallCue.Release);
      await ball.open();
      for (let shake = 0; shake < event.shakes && !this.disposed; shake++) {
        await combatBeat(BALL_SHAKE_PAUSE_MS);
        this.ballCue(BallCue.Shake);
        await ball.shake();
      }
      await combatBeat(BALL_SHAKE_PAUSE_MS);
      if (this.disposed) {
        ball.dispose();
        return;
      }
      if (event.outcome === BallOutcome.Captured) {
        this.ballCue(BallCue.Lock);
        await ball.capture();
        this.ballCue(BallCue.Catch);
      } else {
        this.ballCue(BallCue.Release);
        this.board.setRemoved(wild, false);
        this.board.flashWhite(wild, BALL_SHAKE_MS);
        await ball.breakOut();
      }
      ball.dispose();
      if (this.disposed) {
        return;
      }
    }
    if (event.outcome === BallOutcome.Captured && wild !== undefined) {
      this.faintsPlayed.add(wild);
      this.board.setRemoved(wild, true);
    }
    await combatBeat(BATTLE_STEP_DELAY_MS);
  }

  /** Un moment de la ball, pour son son (plan 259). */
  private ballCue(moment: BallCue): void {
    this.config.onPresentationCue?.({ kind: PresentationCueKind.Ball, moment });
  }

  private async flashBallShakes(targetId: string, shakeCount: number): Promise<void> {
    const shakes = Math.max(1, shakeCount);
    for (let shake = 0; shake < shakes && !this.disposed; shake++) {
      this.board.flashWhite(targetId, BALL_SHAKE_MS / 2);
      await combatBeat(BALL_SHAKE_MS);
    }
  }

  /**
   * Le geste du dresseur (plan 255), tourné vers sa cible : le moteur l'a déjà orienté. Son `impact`
   * tombe sur l'image où SpriteKiln marque le lâcher de la ball ou le don de l'objet.
   */
  private startTrainerGesture(trainerId: string, animation: "Item" | "Throw"): AttackPlayback {
    const trainer = this.state.pokemon.get(trainerId);
    if (trainer === undefined) {
      return { impact: Promise.resolve(), done: Promise.resolve() };
    }
    this.board.setFacing(trainerId, trainer.orientation);
    return this.board.playAttack(trainerId, trainer.orientation, animation);
  }

  private isCaptured(pokemonId: string): boolean {
    return this.state.adventure?.capturedIds.includes(pokemonId) === true;
  }

  /** Move the HP bars and the status icon an event has just told about. */
  private showTold(event: BattleEvent, upcoming: readonly BattleEvent[]): void {
    const shown = (id: string): number =>
      this.shownHp.get(id) ?? this.state.pokemon.get(id)?.currentHp ?? 0;
    for (const [id, hp] of hpShownAfter(event, shown)) {
      const pokemon = this.state.pokemon.get(id);
      if (pokemon) {
        if (event.type === BattleEventType.FormChanged && event.hp !== undefined) {
          this.shownMaxHp.set(id, event.hp.max);
        }
        const shownMaxHp = this.shownMaxHp.get(id) ?? pokemon.maxHp;
        const shownHp = Math.min(hp, shownMaxHp);
        this.shownHp.set(id, shownHp);
        this.board.updateHp(id, shownHp, shownMaxHp);
      }
    }
    const { statuses } = pendingDisplay(upcoming);
    for (const id of pendingDisplay([event]).statuses) {
      const pokemon = this.state.pokemon.get(id);
      if (pokemon && !statuses.has(id)) {
        this.showStatus(pokemon);
      } else if (
        event.type !== BattleEventType.StatusRemoved &&
        "status" in event &&
        event.status !== undefined
      ) {
        // Cured or fallen since: the engine no longer holds this ailment.
        if (isMajorStatus(event.status)) {
          this.board.updateStatus(id, event.status);
        } else if (event.status === StatusType.Confused) {
          this.board.setConfusionWobble(id, true);
        }
      }
    }
  }

  private showStatus(pokemon: PokemonInstance): void {
    this.board.updateStatus(pokemon.id, pokemon.statusEffects[0]?.type ?? null);
    this.board.setConfusionWobble(
      pokemon.id,
      pokemon.volatileStatuses.some((volatile) => volatile.type === StatusType.Confused),
    );
  }

  /**
   * Re-sync every billboard with engine state (positions, facing, KO, semi-invulnerable). In the
   * middle of an action, what an `upcoming` event has yet to show is left as it stands.
   */
  private syncBoard(upcoming: readonly BattleEvent[] = []): void {
    const pending = pendingDisplay(upcoming);
    for (const pokemon of this.state.pokemon.values()) {
      if (this.isCaptured(pokemon.id)) {
        this.board.setRemoved(pokemon.id, true);
        continue;
      }
      const { id, currentHp } = pokemon;
      const isBehind = upcoming.length > 0;
      const hp = isBehind ? (this.shownHp.get(id) ?? currentHp) : currentHp;
      const maxHp = isBehind ? (this.shownMaxHp.get(id) ?? pokemon.maxHp) : pokemon.maxHp;
      this.shownHp.set(id, hp);
      this.shownMaxHp.set(id, maxHp);
      if (hp <= 0 && (this.faintsPlayed.has(id) || !pending.faints.has(id))) {
        this.board.setSemiInvulnerable(id, null);
        // Poison or a forfeit fells it behind its Clone, with no event for the doll.
        this.board.setSubstitute(id, false);
        this.board.setKnockedOut(id, true);
        continue;
      }
      // A living mon is never KO — clearing the pose unconditionally also brings back a mon revived by
      // Vœu Soin (healing-wish), which the KO branch above had collapsed.
      this.board.setKnockedOut(id, false);
      if (!pending.tiles.has(id)) {
        this.board.moveTo(id, pokemon.position);
      }
      if (!pending.poses.has(id)) {
        this.board.setSemiInvulnerable(id, semiInvulnerableDisplay(pokemon.semiInvulnerableState));
      }
      if (!pending.facings.has(id)) {
        this.board.setFacing(id, pokemon.orientation);
      }
      this.board.updateHp(id, hp, maxHp);
      if (!pending.statuses.has(id)) {
        this.showStatus(pokemon);
      }
      if (!(pending.megas.has(id) || pending.faints.has(id))) {
        this.showMegaSign(id, pokemon.definitionId);
      }
    }
    this.board.setActive(this.activePokemon()?.id ?? null);
    // A re-sync rebuilds every highlight layer, dropping the enemy-range fill too,
    // so forget the tracked enemy.
    this.hoveredEnemyRangePokemonId = null;
    this.refreshAuraVisuals();
    this.refreshAuraRings();
    this.refreshFieldTerrainVisuals();
    this.refreshDistortionVisuals();
    this.refreshGroundingPose();
    this.refreshEntryHazardVisuals();
  }

  /**
   * Build a per-tile callback that replays a mover's entry-hazard triggers (plan 131) as the sprite
   * steps onto each trapped tile: the floating text/log fires there, and damage drains the HP bar
   * tick by tick. Returns undefined
   * when this mover hit no hazards.
   */
  private entryHazardTickFor(
    pokemonId: string,
    upcoming: readonly BattleEvent[],
    told: Set<BattleEvent>,
  ): ((tile: Position) => void) | undefined {
    // Those of this very step: the AI may cross the same trap twice in one turn.
    const nextStep = upcoming.findIndex(
      (event) =>
        (event.type === BattleEventType.PokemonMoved ||
          event.type === BattleEventType.PokemonDashed) &&
        event.pokemonId === pokemonId,
    );
    const triggers = upcoming
      .slice(0, nextStep === -1 ? undefined : nextStep)
      .filter(
        (event) =>
          (event.type === BattleEventType.EntryHazardTriggered ||
            event.type === BattleEventType.EntryHazardAbsorbed) &&
          event.pokemonId === pokemonId,
      );
    if (triggers.length === 0) {
      return undefined;
    }
    const queueByTile = new Map<string, BattleEvent[]>();
    for (const event of triggers) {
      if (!("tile" in event)) {
        continue;
      }
      const key = `${event.tile.x},${event.tile.y}`;
      const list = queueByTile.get(key) ?? [];
      list.push(event);
      queueByTile.set(key, list);
    }
    return (tile: Position): void => {
      const list = queueByTile.get(`${tile.x},${tile.y}`);
      if (!list) {
        return;
      }
      // Drain EVERY trigger on this tile (a tile can hold several hazard kinds at once), so the log
      // and floating text show them all instead of just the first.
      while (list.length > 0) {
        const event = list.shift();
        if (!event) {
          break;
        }
        told.add(event);
        this.feedback.report(event);
        this.showTold(event, list);
        if (event.type === BattleEventType.EntryHazardTriggered && event.damage !== undefined) {
          this.flashDamage(event.pokemonId);
        }
      }
    };
  }

  /** Refresh the entry-hazard voxel props (plan 131): one stacked model set per trapped cell. */
  private refreshEntryHazardVisuals(): void {
    const specs = this.state.entryHazards.map((cell) => ({
      kind: cell.kind,
      tile: cell.tile,
      layers: cell.layers,
    }));
    this.board.setEntryHazards(specs);
  }

  /**
   * Repaint the active Distorsion (Trick Room) zones AND the field-global zones (Gravité / Zone
   * Étrange / Zone Magique) + their timer pills. Both share the same diamond+pill rendering channel
   * (`setDistortionZones`); only the identity colour differs per kind.
   */
  private refreshDistortionVisuals(): void {
    const distortionSpecs = this.state.distortionZones.map((zone) => {
      const caster = this.state.pokemon.get(zone.casterId);
      return {
        tiles: zone.tiles,
        anchor: zone.anchor,
        color: DISTORTION_ZONE_COLOR,
        teamColor: caster ? getTeamColorByPlayerId(caster.playerId) : DISTORTION_ZONE_COLOR,
        remainingTurns: zone.remainingTurns,
      };
    });
    const fieldGlobalSpecs = this.state.fieldGlobalZones.map((zone) => {
      const caster = this.state.pokemon.get(zone.casterId);
      const color = FIELD_GLOBAL_COLOR[zone.kind];
      return {
        tiles: zone.tiles,
        anchor: zone.anchor,
        color,
        teamColor: caster ? getTeamColorByPlayerId(caster.playerId) : color,
        remainingTurns: zone.remainingTurns,
      };
    });
    this.board.setDistortionZones([...distortionSpecs, ...fieldGlobalSpecs]);
  }

  /**
   * Land every mon that would float (Vol / Lévitation / Ballon) but is grounded on its tile — Gravité,
   * Anti-Air, or a Zone Magique suppressing its Ballon — and let the others float again. Keeps the
   * sprite pose in sync with the core grounding as zones are posted, expire, or mons move in and out.
   * A fainted one stays lying: its fall is the last pose it takes.
   */
  private refreshGroundingPose(): void {
    for (const { id, currentHp } of this.state.pokemon.values()) {
      if (currentHp <= 0 || !this.engine.isAirborneIgnoringZones(id)) {
        continue;
      }
      this.board.setGroundedByGravity(id, !this.engine.isAirborne(id));
    }
  }

  /** Repaint the active field-terrain ("Champs") zones + timer pills from engine state. */
  private refreshFieldTerrainVisuals(): void {
    const zones = this.state.fieldTerrains;
    // Core lets zones overlap (only a same-anchor cast replaces); mechanically the
    // most recently posted zone wins per tile (getFieldTerrainAt). Mirror that in the
    // paint so zones never stack visually: each tile is drawn by its latest owner
    // only, and a zone's perimeter is recomputed from the tiles it still owns.
    const ownerByTile = new Map<string, number>();
    zones.forEach((zone, index) => {
      for (const tile of zone.tiles) {
        ownerByTile.set(`${tile.x},${tile.y}`, index);
      }
    });
    const specs = zones
      .map((zone, index) => {
        const caster = this.state.pokemon.get(zone.casterId);
        return {
          tiles: zone.tiles.filter((tile) => ownerByTile.get(`${tile.x},${tile.y}`) === index),
          anchor: zone.anchor,
          color: FIELD_TERRAIN_COLOR[zone.kind],
          teamColor: caster
            ? getTeamColorByPlayerId(caster.playerId)
            : FIELD_TERRAIN_COLOR[zone.kind],
          remainingTurns: zone.remainingTurns,
        };
      })
      // A zone entirely covered by newer ones loses every tile — drop it (pill too).
      .filter((spec) => spec.tiles.length > 0);
    this.board.setFieldTerrains(specs);
  }

  /**
   * Refresh the icons left of each HP bar (port of GameController.refreshAuraVisuals
   * + setChargingIndicator): a ⚡ while a two-turn move charges, then the team auras —
   * the caster shows every aura it posted, and each living ally within the aura radius
   * shows a dimmed copy of each kind protecting it.
   */
  private refreshAuraVisuals(): void {
    const specsByPokemon = new Map<string, BoardAuraIndicator[]>();
    const pushSpec = (pokemonId: string, spec: BoardAuraIndicator): void => {
      const specs = specsByPokemon.get(pokemonId) ?? [];
      if (!specs.some((existing) => existing.id === spec.id)) {
        specs.push(spec);
        specsByPokemon.set(pokemonId, specs);
      }
    };
    // Two-turn charge: a ⚡ while the move winds up (closest to the bar).
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp > 0 && pokemon.chargingMove !== undefined) {
        pushSpec(pokemon.id, {
          id: CHARGING_INDICATOR_ID,
          symbol: CHARGING_INDICATOR_SYMBOL,
          alpha: 1,
        });
      }
      // Requiem (perish-song) death aura: a 🎵 badge on the caster while it counts down.
      if (pokemon.currentHp > 0 && pokemon.perishAura !== undefined) {
        pushSpec(pokemon.id, {
          id: "perish-aura",
          symbol: PERISH_AURA_INDICATOR_SYMBOL,
          alpha: 1,
        });
      }
      // Brouhaha (uproar): a 🔊 badge while the caster is locked in and projects its
      // no-sleep aura. Had no rendering at all before plan 182.
      if (pokemon.currentHp > 0 && isUproarLocked(pokemon)) {
        pushSpec(pokemon.id, {
          id: "uproar",
          symbol: UPROAR_AURA_INDICATOR_SYMBOL,
          alpha: 1,
        });
      }
      if (isShroudedInPlasma(pokemon)) {
        pushSpec(pokemon.id, {
          id: "ion-deluge",
          symbol: ION_DELUGE_INDICATOR_SYMBOL,
          alpha: 1,
        });
      }
    }
    // Order by remaining rounds (soonest-expiring closest to the bar) so the icon
    // row reads as a turns-left gauge.
    const orderedAuras = [...this.state.auras].sort(
      (a, b) => a.remainingRounds - b.remainingRounds,
    );
    for (const aura of orderedAuras) {
      const caster = this.state.pokemon.get(aura.casterPokemonId);
      if (!caster || caster.currentHp <= 0) {
        continue;
      }
      const symbol = AURA_INDICATOR_SYMBOL[aura.kind];
      pushSpec(caster.id, { id: aura.kind, symbol, alpha: 1 });
      for (const candidate of this.state.pokemon.values()) {
        if (
          candidate.currentHp <= 0 ||
          candidate.id === caster.id ||
          candidate.playerId !== caster.playerId
        ) {
          continue;
        }
        if (isWithinAuraRadius(caster.position, candidate.position)) {
          pushSpec(candidate.id, { id: aura.kind, symbol });
        }
      }
    }
    for (const pokemon of this.state.pokemon.values()) {
      this.board.setAuraIndicators(pokemon.id, specsByPokemon.get(pokemon.id) ?? []);
    }
  }

  /**
   * Repaint the permanent ground rings outlining every active aura zone (plan 182).
   * No hover involved: a ring is up for as long as its aura is. Unlike the emoji
   * markers it replaced, tiles occupied by a Pokémon are NOT skipped — the stroke runs
   * along tile edges, so nothing hides behind a sprite.
   */
  private refreshAuraRings(): void {
    const grid = this.engine.getGrid();
    this.board.setAuraRings(
      buildAuraRingSpecs(this.state, (center, radius) => grid.getTilesInRange(center, 0, radius)),
    );
  }

  /**
   * ARRÊTER la partie sans la conclure — ni vainqueur, ni perdant, ni match nul (2026-09-15).
   *
   * Le seul appelant est la divergence d'état en 1v1 (`online-battle.ts`). Distinct d'`applyForfeit`
   * et c'est tout l'objet du changement : le forfait passe par le MOTEUR, qui produit un `BattleEnded`
   * avec un vainqueur — donc, appliqué symétriquement des deux côtés, il faisait de CHAQUE pair un
   * vainqueur. Ici rien n'est demandé au moteur : l'état de jeu a cessé d'être digne de confiance,
   * c'est précisément ce qu'on vient de constater, et lui faire prononcer un résultat de plus
   * n'aurait aucun sens.
   *
   * Renvoie false si la partie est déjà finie — un forfait, un K.O. ou une divergence déjà
   * prononcée ont pu la conclure d'abord.
   */
  interruptBattle(): boolean {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return false;
    }
    this.enterBattleOver(null, BattleOutcomeKind.Interrupted);
    /*
     * APRÈS l'écran, comme le fait le chemin du moteur : `onBattleClosed` libère le salon, et le
     * dire avant couperait le canal dont l'annonce de divergence a encore besoin.
     */
    this.config.onBattleInterrupted?.();
    return true;
  }

  /**
   * Le joueur quitte un combat d'Aventure : `winnerId` l'emporte à l'écran, sans que le moteur prononce
   * rien, et plus rien ne se joue derrière. Renvoie false si la partie est déjà finie.
   */
  abandonBattle(winnerId: string): boolean {
    if (this.disposed || this.inputState.phase === "battle_over") {
      return false;
    }
    this.enterBattleOver(winnerId);
    this.dispose();
    return true;
  }

  private enterBattleOver(winnerId: string | null, kind?: BattleOutcomeKind): void {
    this.setInputState({ phase: "battle_over", winnerId });
    // Plus personne n'a de tour à jouer : le compteur doit disparaître, pas se figer sur un reste.
    this.stopTurnClock();
    /*
     * Et le bandeau réseau avec lui (correctif de revue).
     *
     * Le garde `isBattleOver` de `online-battle.ts` ne ferme que la moitié du trou : il fait taire
     * une publication qui SURVIENT après la fin, mais rien ne rappelait le bandeau déjà affiché. Un
     * adversaire qui perd sa connexion pendant MON tour publie « en attente de reconnexion » avec
     * son décompte ; si je gagne pendant ce temps, aucun événement réseau ne suit et le bandeau
     * restait posé sur l'écran de victoire.
     */
    this.chrome.updateConnectionNotice(null);
    this.board.clearHighlights();
    this.board.setActive(null);
    this.chrome.showVictory(
      winnerId,
      buildOutcomeSummary({
        state: this.state,
        winnerId,
        ...(kind === undefined ? {} : { kind }),
        ...(this.config.getElapsedMs === undefined
          ? {}
          : { elapsedMs: this.config.getElapsedMs() }),
      }),
    );
  }

  // --- legalActions helpers ---

  private moveActions(): Extract<Action, { kind: typeof ActionKind.Move }>[] {
    return this.legalActions.filter(
      (action): action is Extract<Action, { kind: typeof ActionKind.Move }> =>
        action.kind === ActionKind.Move,
    );
  }

  private useMoveActions(): Extract<Action, { kind: typeof ActionKind.UseMove }>[] {
    return this.legalActions.filter(
      (action): action is Extract<Action, { kind: typeof ActionKind.UseMove }> =>
        action.kind === ActionKind.UseMove,
    );
  }

  /**
   * Direction a click/tap confirms: the one actually aimed (hover on a mouse, tap on a finger), or
   * else the direction toward the clicked tile. The default shown when the phase opens does NOT
   * count as aimed — otherwise a click with no prior hover would fire along the caster's facing.
   */
  private aimedDirection(from: Position, tile: Position): Direction {
    return this.previewDirection !== null && !this.previewDirectionIsDefault
      ? this.previewDirection
      : directionFromTo(from, tile);
  }

  private targetActions(moveId: string): Extract<Action, { kind: typeof ActionKind.UseMove }>[] {
    return this.useMoveActions().filter((action) => action.moveId === moveId);
  }

  /**
   * The UseMove action a click confirms. Static patterns (Self/Cross/Zone) are
   * centred on the caster, so they confirm
   * on ANY click, not just on the caster's own tile. Other patterns require the
   * click to land on a legal target tile.
   */
  private resolveTargetAction(
    moveId: string,
    tile: Position,
  ): Extract<Action, { kind: typeof ActionKind.UseMove }> | undefined {
    const actions = this.targetActions(moveId);
    const move = this.effectiveMove(moveId);
    const active = this.activePokemon();
    // Charge turn of a two-turn move: the engine offers a single action centred on the
    // caster (the wind-up has no target yet), so it confirms on ANY click (the
    // charge-turn-1 case is handled first).
    if (move && active && this.engine.isWindingUp(active.id, moveId)) {
      return (
        actions.find((action) => positionEquals(action.targetPosition, active.position)) ??
        actions[0]
      );
    }
    if (move && active && this.isStaticPattern(move.targeting.kind)) {
      return (
        actions.find((action) => positionEquals(action.targetPosition, active.position)) ??
        actions[0]
      );
    }
    // Dash picks a DIRECTION; the engine then runs as far as it can (portée auto). The legal
    // actions enumerate every tile of each axis, so confirm on the FARTHEST tile in the hovered
    // direction — the engine still stops at the first wall/occupant within that reach.
    if (move && active && move.targeting.kind === TargetingKind.Dash) {
      const direction = this.aimedDirection(active.position, tile);
      let farthest: Extract<Action, { kind: typeof ActionKind.UseMove }> | undefined;
      for (const action of actions) {
        if (directionFromTo(active.position, action.targetPosition) !== direction) {
          continue;
        }
        if (
          farthest === undefined ||
          manhattanDistance(active.position, action.targetPosition) >
            manhattanDistance(active.position, farthest.targetPosition)
        ) {
          farthest = action;
        }
      }
      return farthest;
    }
    // Directional patterns (cone/line/slash) only pick an orientation — clicking
    // anywhere validates in the hovered direction (the current preview direction),
    // falling back to the direction toward the clicked tile.
    if (move && active && this.isDirectionalPattern(move.targeting.kind)) {
      const direction = this.aimedDirection(active.position, tile);
      const target = stepInDirection(active.position, direction, 1);
      return actions.find((action) => positionEquals(action.targetPosition, target));
    }
    return actions.find((action) => positionEquals(action.targetPosition, tile));
  }
}

/** "12" when min===max, else "8-12" (port of GameController.showDamageText range). */
export function formatDamageRange(min: number, max: number): string {
  return min === max ? `${min}` : `${min}-${max}`;
}

/** " (+25%)" / " (-25%)" facing modifier suffix, or "" when neutral. */
export function formatFacingSuffix(facingModifier: number): string {
  if (facingModifier > 1) {
    return ` (+${Math.round((facingModifier - 1) * 100)}%)`;
  }
  if (facingModifier < 1) {
    return ` (-${Math.round((1 - facingModifier) * 100)}%)`;
  }
  return "";
}

function isPosition(value: Position | undefined): value is Position {
  return value !== undefined;
}

function positionEquals(a: Position | undefined, b: Position): boolean {
  return a !== undefined && a.x === b.x && a.y === b.y;
}

/** A pacing wait between combat beats, on the combat clock (plan 233). */
function combatBeat(ms: number): Promise<void> {
  return combatClock.wait(ms);
}

/**
 * The blows of the move started at `startIndex`: its DamageDealt events (recoil excluded) up to the
 * next move or the turn's end, each paired with the CriticalHit the engine emits just before it.
 * Also tells whether the ATTACKER is carried to its target (dash) before the first blow.
 */
function collectStrikes(
  events: readonly BattleEvent[],
  startIndex: number,
  attackerId: string,
): { strikes: Map<DamageDealtEvent, Strike>; displacedBeforeHit: boolean } {
  const strikes = new Map<DamageDealtEvent, Strike>();
  const criticalTargets = new Set<string>();
  let displacedBeforeHit = false;
  for (let cursor = startIndex + 1; cursor < events.length; cursor++) {
    const event = events[cursor];
    if (!event) {
      break;
    }
    if (event.type === BattleEventType.MoveStarted || event.type === BattleEventType.TurnEnded) {
      break;
    }
    if (
      strikes.size === 0 &&
      DISPLACEMENT_EVENT_TYPES.has(event.type) &&
      "pokemonId" in event &&
      event.pokemonId === attackerId
    ) {
      displacedBeforeHit = true;
    }
    if (event.type === BattleEventType.CriticalHit) {
      criticalTargets.add(event.targetId);
    } else if (event.type === BattleEventType.DamageDealt && !event.recoil) {
      strikes.set(event, {
        targetId: event.targetId,
        effectiveness: event.effectiveness,
        critical: criticalTargets.delete(event.targetId),
      });
    }
  }
  return { strikes, displacedBeforeHit };
}
