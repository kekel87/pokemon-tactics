import type {
  Action,
  ActionError,
  AdventureItemEffect,
  BattleEvent,
  Direction,
  MegaBlockReason,
  MoveBlockReason,
  MoveDefinition,
  Position,
  SemiInvulnerableDisplay,
  StatusType,
} from "@pokemon-tactic/core";
import { AuraKind } from "@pokemon-tactic/core";
import type {
  AttackOptions,
  AttackPlayback,
  BallThrowPlayback,
  MegaEvolutionPlayback,
} from "./combat-scene.js";
import type { MoveEffectForm, MoveEffectPlayback, MoveEffectSpec } from "./move-effect.js";
import type {
  BattleOutcomeSummary,
  ConnectionNoticeView,
  InfoPanelData,
  InfoPanelType,
  TailwindView,
  TileInfoChip,
  TileInfoData,
  TimelineView,
  WeatherView,
} from "./view-models.js";

/**
 * Ce que l'éliminé a choisi de faire (plan 212, Lot C) : rester spectateur, ou quitter.
 *
 * Le mode spectateur est une fonctionnalité entière livrée « sans une ligne de code » au plan 210.
 * Si personne ne reste, c'est une information de conception, pas un bug — encore faut-il la
 * mesurer, et ces deux valeurs sont ce qui la rend mesurable.
 */
export const EliminatedChoice = {
  KeptWatching: "kept-watching",
  Left: "left",
} as const;
export type EliminatedChoice = (typeof EliminatedChoice)[keyof typeof EliminatedChoice];

/**
 * Render-backend ports (plan 125). The presentation layer (orchestrator) drives
 * these imperatively; each backend (Babylon, …) implements them as a humble
 * object that only renders. No backend imports the orchestrator — only this
 * contract.
 */

/** What a presentation cue announces (plan 233). */
export const PresentationCueKind = {
  AttackStart: "attack-start",
  Impact: "impact",
  Hit: "hit",
  SpriteEffect: "sprite-effect",
  Movement: "movement",
  HitStop: "hit-stop",
  AttackEnd: "attack-end",
  Faint: "faint",
  MegaCry: "mega-cry",
  Effect: "effect",
  TurnStart: "turn-start",
  Ball: "ball",
} as const;
export type PresentationCueKind = (typeof PresentationCueKind)[keyof typeof PresentationCueKind];

/** A moment of a thrown ball (Aventure, plan 259), each with its sound. */
export const BallCue = {
  Throw: "throw",
  Bounce: "bounce",
  Shake: "shake",
  Lock: "lock",
  Release: "release",
  Catch: "catch",
} as const;
export type BallCue = (typeof BallCue)[keyof typeof BallCue];

/** A timed sprite effect: the darkening damage blink, or a white flash (Instantanée: who struck). */
export const SpriteEffect = {
  WhiteFlash: "white-flash",
  DamageFlash: "damage-flash",
} as const;
export type SpriteEffect = (typeof SpriteEffect)[keyof typeof SpriteEffect];

export const MovementPhase = {
  Start: "start",
  End: "end",
} as const;
export type MovementPhase = (typeof MovementPhase)[keyof typeof MovementPhase];

/**
 * Presentation cues (plan 233): the beats a combat emits as it plays. A cue carries no time — it
 * fires at its beat. `Impact` is the attack's hit frame; `Hit` each blow landing on a target.
 */
export type PresentationCue =
  | { kind: typeof PresentationCueKind.AttackStart; attackerId: string; moveId: string }
  | { kind: typeof PresentationCueKind.Impact; attackerId: string; moveId: string }
  | {
      kind: typeof PresentationCueKind.Hit;
      targetId: string;
      effectiveness: number;
      critical: boolean;
      /** Rank among the blows landing on this same beat (an area attack's targets), from 0. */
      rankOnBeat: number;
    }
  /** A sprite effect starts on a Pokémon. */
  | {
      kind: typeof PresentationCueKind.SpriteEffect;
      pokemonId: string;
      effect: SpriteEffect;
      durationMs: number;
    }
  /** A Pokémon starts / stops gliding across tiles (a walk, a dash, a knockback). */
  | { kind: typeof PresentationCueKind.Movement; pokemonId: string; phase: MovementPhase }
  /** The attacker and its targets hold their frame for `durationMs` of combat time (hit-stop). */
  | { kind: typeof PresentationCueKind.HitStop; durationMs: number }
  | { kind: typeof PresentationCueKind.AttackEnd; attackerId: string; moveId: string }
  /** `megaId`: the Mega it falls as, which the engine has already turned back. */
  | { kind: typeof PresentationCueKind.Faint; pokemonId: string; megaId?: string }
  /** A Pokémon has just come out of its Mega Evolution. */
  | { kind: typeof PresentationCueKind.MegaCry; megaId: string }
  /** A move effect starts (plan 234): it reaches its target `impactMs` in, and lasts `durationMs`. */
  | {
      kind: typeof PresentationCueKind.Effect;
      form: MoveEffectForm;
      durationMs: number;
      impactMs: number;
      /** The status a `Status` effect shows. */
      status?: StatusType;
    }
  /**
   * A Pokémon's turn begins (plan 238), the camera on it — not the battle's first turn, which is its
   * opening. `local`: a seat played at this screen controls it.
   */
  | { kind: typeof PresentationCueKind.TurnStart; pokemonId: string; local: boolean }
  /** A thrown ball reaches a moment of its flight or its shakes (plan 259). */
  | { kind: typeof PresentationCueKind.Ball; moment: BallCue };

/** Which highlight layer the board should paint (mapped to the renderer's HighlightKind by the adapter). */
export type BoardHighlight = "move" | "attack" | "retreat" | "enemy";

/** Attack-target preview layer: buff (blue), attack (red), heal (green), dash trail (yellow), or blast intercept (orange). */
export type AttackPreviewKind = "buff" | "attack" | "heal" | "dash" | "blast";

/** Semi-invulnerable display lives in core; re-exported so port consumers keep importing it here. */
export type { SemiInvulnerableDisplay };

/** Callbacks for the in-engine direction picker (reuses the placement voxel arrows, décision #487). */
export interface DirectionPickerCallbacks {
  onPreview: (direction: Direction) => void;
  onConfirm: (direction: Direction) => void;
  onCancel: () => void;
}

/** Handle to an open direction picker; `dispose` tears it down without firing callbacks. */
export interface DirectionPickerHandle {
  dispose(): void;
}

/** A predicted-damage overlay for one target during the confirm phase. */
export interface BoardDamageEstimate {
  readonly pokemonId: string;
  /** Minimum predicted damage (guaranteed loss). */
  readonly min: number;
  /** Maximum predicted damage (possible loss). */
  readonly max: number;
  /** Pre-formatted text (range + facing suffix, or "no effect"); empty = no label. */
  readonly label: string;
  /** No-effect (immunity): greys the label, no band. */
  readonly immune: boolean;
}

/** One painted field-terrain ("Champs") zone for the board (tiles + timer pill). */
export interface BoardFieldTerrain {
  readonly tiles: readonly Position[];
  readonly anchor: Position;
  /** Zone identity colour (which Champ) — fill + perimeter. */
  readonly color: number;
  /** Owning team colour — pill background. */
  readonly teamColor: number;
  readonly remainingTurns: number;
}

/** An entry-hazard voxel prop on a tile (plan 131): one stacked model set per kind + layer count. */
export interface BoardEntryHazard {
  readonly kind: string;
  readonly tile: Position;
  /** Stacked layers (drives how many cumulative voxel models to show). */
  readonly layers: number;
}

/**
 * Which aura a ground ring draws. Wider than `AuraKind`: Requiem lives on
 * `pokemon.perishAura` and Brouhaha on a lock-in move id, so neither has an
 * `AuraKind` to key off.
 *
 * Const-object plutôt qu'union nue (convention du projet, dette levée le 2026-08-27) : les deux
 * littéraux supplémentaires étaient répétés à la main dans `view-core/constants.ts` (clés de
 * `AURA_RING_COLOR_BY_KIND`) et `view-core/aura-ring-view.ts` (valeurs poussées) — trois fichiers,
 * aucune source unique. Signalé non bloquant par `code-reviewer` le 2026-08-19, avec le bon
 * pronostic : « à revoir si un 7ᵉ kind apparaît ».
 */
export const AuraRingKind = {
  ...AuraKind,
  PerishAura: "perish-aura",
  Uproar: "uproar",
  IonDeluge: "ion-deluge",
} as const;

export type AuraRingKind = (typeof AuraRingKind)[keyof typeof AuraRingKind];

/** One aura zone drawn as a stair-stepped voxel outline on the ground (plan 182). */
export interface AuraRingSpec {
  /** Stable across frames — `${kind}:${casterPokemonId}`. */
  readonly id: string;
  readonly kind: AuraRingKind;
  readonly casterPokemonId: string;
  /** Every tile inside the zone (Manhattan diamond, already clipped to the grid). */
  readonly tiles: readonly Position[];
  /** Aura identity colour — continues the emoji shown on the HP bar. */
  readonly color: number;
  /** 0-based height in the stack of rings sharing this caster (lift = (index + 1) × pitch). */
  readonly stackIndex: number;
}

/** A team-aura icon shown left of a Pokémon's HP bar (caster + protected allies). */
export interface BoardAuraIndicator {
  readonly id: string;
  readonly symbol: string;
  /** Dimmed for a protected ally that is not the caster. */
  readonly alpha?: number;
}

/** World-anchored rendering port (impl: Babylon combat scene). */
export interface BoardView {
  setHighlights(kind: BoardHighlight, tiles: readonly Position[]): void;
  /** Replace the range outline; `beneficial` paints it blue (ally/self moves) instead of red. */
  setOutline(tiles: readonly Position[], beneficial?: boolean): void;
  clearHighlights(): void;
  /** Paint an attack-target preview layer (affected tiles for the hovered/locked target). */
  showPreview(kind: AttackPreviewKind, tiles: readonly Position[]): void;
  /** Clear all attack-target preview layers (leaves the range highlights intact). */
  clearPreview(): void;
  /** Snap a Pokémon's billboard to a tile (re-sync / non-walk relocations). */
  moveTo(pokemonId: string, tile: Position): void;
  /** Glide a Pokémon along a path of tiles (per-step Walk/Hop + flyer glide), resolving once it lands. */
  moveAlongPath(
    pokemonId: string,
    path: readonly Position[],
    options: {
      isFlying: boolean;
      isGhost: boolean;
      /** Fired as the sprite arrives on each path tile — used to tick entry hazards per tile. */
      onTileReached?: (tile: Position) => void;
      /** Keep the pose already playing (a dash runs on its attack swing) instead of Walk / Hop. */
      keepPose?: boolean;
    },
  ): Promise<void>;
  setFacing(pokemonId: string, direction: Direction): void;
  /**
   * Face a direction and play a one-shot attack animation. `impact` resolves when the blow lands
   * (the sprite's hit frame), `done` when the animation ends.
   */
  playAttack(
    pokemonId: string,
    direction: Direction,
    animationName: string,
    options?: AttackOptions,
  ): AttackPlayback;
  /** Trail after-images of a Pokémon while it rushes (plan 234), or stop. */
  setAfterImages(pokemonId: string, active: boolean): void;
  /**
   * Play a move's visual effect from a Pokémon's tile as it stands now (plan 234): the caster's, or
   * the struck one's for a blow's spark. `impact` resolves when the effect reaches its target — a
   * projectile's arrival — so the blow lands then.
   */
  playMoveEffect(pokemonId: string, spec: MoveEffectSpec): MoveEffectPlayback;
  /** Hit-stop: hold the current sprite frame for `durationMs` of combat time. */
  holdFrame(pokemonId: string, durationMs: number): void;
  /** White flash on a sprite for `durationMs` of combat time (Instantanée: who struck). */
  flashWhite(pokemonId: string, durationMs: number): void;

  /** Glide a Pokémon to a tile without changing facing (knockback / ice-slide). */
  impactGlide(pokemonId: string, tile: Position, options?: { hurt?: boolean }): Promise<void>;
  /** Hurt pose + brief shake (knockback blocked), resolving when it ends. */
  impactShake(pokemonId: string): Promise<void>;
  /** Mark the current actor (breathing pulse); null clears it. */
  setActive(pokemonId: string | null): void;
  /** Gravité: land a flyer (grounded) or restore its float (Vol/Lévitation). */
  setGroundedByGravity(pokemonId: string, grounded: boolean): void;
  flashDamage(pokemonId: string): void;
  /** Replace the set of Pokémon flashing as locked attack targets (empty clears). */
  setPreviewFlash(pokemonIds: readonly string[]): void;
  /** Replace the predicted-damage overlays shown during the confirm phase (empty clears). */
  setDamageEstimates(estimates: readonly BoardDamageEstimate[]): void;
  /** Update a Pokémon's world HP bar fill. */
  updateHp(pokemonId: string, currentHp: number, maxHp: number): void;
  /** Show a Pokémon's major status icon over its sprite, or clear it when null. */
  updateStatus(pokemonId: string, statusType: string | null): void;
  /** Show the Mega sign beside a Pokémon's HP bar while it is Mega Evolved. */
  setMegaSign(pokemonId: string, shown: boolean): void;
  /** Roll a Pokémon's sprite while it is confused (volatile), upright when cleared. */
  setConfusionWobble(pokemonId: string, active: boolean): void;
  setKnockedOut(pokemonId: string, knockedOut: boolean): void;
  /** Un Pokémon capturé (Aventure, plan 255) quitte la grille : ni sprite, ni ombre, ni barre de PV. */
  setRemoved(pokemonId: string, removed: boolean): void;
  /** Le dresseur lance une ball (Aventure, plans 258 et 259) de là où il se tient vers une case. */
  throwBall(throwerId: string, target: Position, url: string): BallThrowPlayback;
  setSemiInvulnerable(pokemonId: string, state: SemiInvulnerableDisplay): void;
  /** Clonage (substitute): show the dummy doll while the volatile is up, real sprite when broken. */
  setSubstitute(pokemonId: string, active: boolean): void;
  /** Morphing / Imposteur (plan 157): swap a Pokémon's sprite to another species. */
  setSpecies(pokemonId: string, definitionId: string): void;
  /** Mega Evolution: whitens the sprite, swaps it inside the light (`impact`), then lets it out. */
  playMegaEvolution(pokemonId: string, definitionId: string): MegaEvolutionPlayback;
  /** Show/hide a Pokémon's world HUD (HP bar + status), e.g. hidden during direction selection. */
  setHudVisible(pokemonId: string, visible: boolean): void;
  /** Real ms of a Pokémon's Faint animation, to pace the KO beat on its full length. */
  koAnimationDurationMs(pokemonId: string): number;
  /** Real ms of a Pokémon's Hurt reaction pose, to let it finish before a lethal Faint. */
  hurtAnimationDurationMs(pokemonId: string): number;
  /** Replace the painted field-terrain ("Champs") zones (empty clears). */
  setFieldTerrains(zones: readonly BoardFieldTerrain[]): void;
  /** Replace the painted Distorsion (Trick Room) zones (empty clears). */
  setDistortionZones(zones: readonly BoardFieldTerrain[]): void;
  /** Replace the entry-hazard voxel props (empty clears). */
  setEntryHazards(hazards: readonly BoardEntryHazard[]): void;
  /** Replace a Pokémon's team-aura icons (left of its HP bar; empty clears). */
  setAuraIndicators(pokemonId: string, indicators: readonly BoardAuraIndicator[]): void;
  /** Replace the permanent ground rings outlining every active aura zone (empty clears). */
  setAuraRings(rings: readonly AuraRingSpec[]): void;
  panCameraTo(tile: Position): void;
  showDirectionPicker(
    center: Position,
    initial: Direction,
    callbacks: DirectionPickerCallbacks,
  ): DirectionPickerHandle;
}

export interface ActionMenuView {
  canMove: boolean;
  /** The attack list opens: a move can be used, or all are barred and the list says why. */
  canAct: boolean;
  canUndoMove: boolean;
  /** Offered to the holder of its own Mega Stone; barred, it says why instead of opening its preview. */
  mega: { blockedBy: MegaBlockReason | null; onSelect: () => void } | null;
  onMove: () => void;
  onAttack: () => void;
  onWait: () => void;
  onUndoMove: () => void;
  /**
   * Le dresseur de l'Aventure (plan 255) : « Objet » et « Poké Ball » prennent la place
   * d'« Attaque ». Absent pour un Pokémon.
   */
  trainer?: TrainerActionMenuView;
}

export interface TrainerActionMenuView {
  canUseItem: boolean;
  canThrowBall: boolean;
  onItem: () => void;
  onBall: () => void;
}

/** Les deux familles d'objets du sac : soins (sur un allié) et balls (sur un sauvage). */
export type TrainerItemFamily = "item" | "ball";

/** Une ligne du sac : l'objet, sa quantité, et s'il peut servir maintenant (pas d'objet endormi). */

export interface ItemSubmenuEntryView {
  itemId: string;
  count: number;
  /** Ce que fait l'objet, affiché sous son nom (« Rend 20 PV », « Capture ×1,5 »). */
  effect: AdventureItemEffect;
  usable: boolean;
}

export interface ItemSubmenuView {
  family: TrainerItemFamily;
  items: readonly ItemSubmenuEntryView[];
  onSelect: (itemId: string) => void;
  onCancel: () => void;
}

/** L'objet choisi, affiché pendant le ciblage et la confirmation (comme `SelectedMoveView`). */
export interface SelectedItemView {
  itemId: string;
  onCancel: () => void;
}

/** What the active Pokémon turns into, shown before it is confirmed: a Mega Evolution can't be undone. */
export interface MegaPreviewView {
  name: string;
  types: readonly InfoPanelType[];
  ability: string;
  abilityDescription?: string;
  /** Its battle stats before and after, HP left out: a Mega keeps them. */
  stats: readonly { label: string; before: number; after: number }[];
  /** The Mega can't stand on the tile it is on: confirming knocks it out. */
  isFatal: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** One move row in the attack submenu (all of the actor's moves, greyed when unusable). */
export interface AttackSubmenuMoveView {
  definition: MoveDefinition;
  hasTargets: boolean;
  /** Charge Time "tempo" rating 1..CT_TEMPO_MAX (heavier = the user waits longer before acting again). */
  costTempo: number;
  /**
   * Charge Time cost in raw CT (plan 178): the exact figure the 5-step `costTempo` gauge compresses,
   * so two moves sharing a tempo rating stay comparable. Base cost only — the Pression surcharge is
   * per-target (`computePressureBonus`) and no target is picked yet at submenu time.
   */
  ctCost: number;
  /**
   * Secondary-effect chip (plan 178) — built by the shared `buildSecondaryEffectChip`, the same
   * builder the confirm-phase forecast uses, so the tooltip cannot drift from it. Null when the move
   * carries no chance-based side effect. Passed as a view-model fragment rather than rebuilt in the
   * chrome, which has no status-icon resolver of its own.
   */
  effectChip: TileInfoChip | null;
  /**
   * Valeurs corrigées par le contexte du LANCEUR (plan 192) — météo, champ sous ses pieds, Chargeur,
   * Coup d'Main, brûlure. Null quand rien ne s'applique, pour que l'infobulle n'affiche une ligne
   * « effectif » que lorsqu'elle apporte une information.
   *
   * Volontairement indépendant de la cible : cette vue est construite au survol, avant tout choix de
   * cible. Ce qui dépend de la cible (efficacité de type, esquive, murs, défense adverse, hauteur,
   * orientation) reste dans la prévision de la phase de confirmation.
   */
  contextual: MoveContextualView | null;
  /** Why the move can't be picked, set exactly when `hasTargets` is false: the chrome words it. */
  blockReason?: MoveBlockReason;
}

/** Une valeur de fiche corrigée par le contexte, avec de quoi nommer la cause. */
export interface ContextualStat {
  /** Valeur de la fiche du move. */
  readonly base: number;
  /** Valeur effective ici et maintenant. */
  readonly effective: number;
  /**
   * Ce qui la corrige, en libellés déjà traduits (« Plein soleil », « Coup d'Main »), affichés à côté
   * de la valeur : nommés sur la grandeur qu'ils changent, pas dans une note commune (plan 227).
   */
  readonly causes: readonly string[];
}

export interface MoveContextualView {
  /** Présent seulement si la puissance effective diffère de celle de la fiche. */
  readonly power: ContextualStat | null;
  /** Présent seulement si la météo impose une précision différente. */
  readonly accuracy: ContextualStat | null;
  /** Type que prend la capacité entre les mains du lanceur (Normalise, Électrisation), sinon null. */
  readonly type: string | null;
  /**
   * La brûlure divise les dégâts physiques par deux. Elle n'est PAS pliée dans `power` : elle réduit
   * la statistique d'Attaque du lanceur, pas la puissance du move — annoncer « Puis 100 → 50 »
   * mentirait sur la grandeur concernée. Affichée comme une mention à part.
   */
  readonly burnHalvesDamage: boolean;
}

export interface AttackSubmenuView {
  moves: readonly AttackSubmenuMoveView[];
  onSelect: (moveId: string) => void;
  onCancel: () => void;
}

/** The locked-in move shown while picking a target/retreat tile. */
export interface SelectedMoveView {
  definition: MoveDefinition;
  /**
   * Move-copy (plan 144): hide the move's identity (Métronome / Blabla Dodo rolled a random move).
   * The chrome shows "???" and no type icon — only the board pattern is revealed.
   */
  masked?: boolean;
  /**
   * Back out of this phase (plan 183). Same handler Escape drives; the chrome renders it as the
   * Cancel button the attack submenu already had, which is the only way back on a touch screen.
   */
  onCancel: () => void;
}

export interface TurnInfoView {
  activePokemonId: string;
  playerId: string;
  /**
   * À qui est ce tour, du point de vue de la personne devant l'écran (plan 201, retour de recette).
   *
   * 🔴 Le bandeau ne montrait que le **nom du Pokemon**. Suffisant en solo — c'est votre tour ou
   * celui de l'ordinateur, et le second est verrouillé — mais aveugle en ligne, où deux camps
   * humains alternent et où rien ne disait lequel jouait.
   *
   * - `you` : votre tour. **Uniquement quand une seule place est locale** : en hot-seat les deux
   *   camps le sont, et « À vous » ne dirait alors à personne de qui c'est le tour.
   * - `player` : un autre camp humain — distant en ligne, ou l'autre moitié d'un hot-seat. Le
   *   numéro se lit dans `playerId`.
   * - `ai` : une place tenue par l'ordinateur.
   */
  owner: TurnOwner;
}

export type TurnOwner = "you" | "player" | "ai";

/**
 * Compte à rebours du tour en cours (plan 202, Lot B3). `null` côté chrome = pas de compteur du
 * tout, ce qui est le cas de **toute** partie hors ligne : le chrono n'existe qu'en réseau
 * (décision #946), et son absence en solo n'est pas un bug.
 *
 * Le compteur du tour **distant** s'affiche aussi, et c'est délibéré. Pokémon Showdown cache le
 * temps de l'adversaire parce qu'il est à choix simultané — le temps de réflexion y trahit
 * l'incertitude. Ici le tour est séquentiel et le plateau visible : on est plus près d'une pendule
 * d'échecs, dont les deux cadrans se voient toujours. Sans lui, l'attente d'un tour distant n'a
 * aucune fin visible.
 */
export interface TurnClockView {
  /** Temps restant, borné à 0. Jamais négatif : l'affichage n'a pas à connaître le dépassement. */
  remainingMs: number;
  /** Durée totale de la fenêtre, pour un rendu proportionnel (barre, arc). */
  durationMs: number;
  /** À qui ce tour appartient — le compteur ne se lit pas pareil selon qu'il te menace ou non. */
  owner: TurnOwner;
}

/**
 * Semantic instruction the chrome localises (keeps the FSM free of i18n key strings).
 *
 * `selectMoveDestination` / `selectDirection` joined at plan 183: those two phases used to blank the
 * chrome entirely, which left a touch player with no visible way back (Escape does not exist on a
 * finger). They now show an instruction plus a Cancel button like every other phase.
 */
export type BattleInstruction =
  | "selectTarget"
  /** Cône/ligne/fauche/charge : on vise une DIRECTION, pas une case — dire « cible » induisait en erreur. */
  | "aimDirection"
  | "confirm"
  /** A dash that ends in lava or deep water: its user will faint there. */
  | "aimFatalDash"
  | "confirmFatalDash"
  | "selectRetreat"
  | "selectMoveDestination"
  | "selectDirection"
  /** Aventure (plan 255) : l'allié à soigner, le sauvage visé par la ball. */
  | "selectItemTarget"
  | "selectBallTarget"
  /** Une ball visée sur un allié (plan 259) : la réplique du Prof. Chen, rien n'est dépensé. */
  | "ballNotNow";

/** Screen-anchored chrome port (impl: minimal DOM 4a; final panels 4b). */
export interface BattleChrome {
  showActionMenu(view: ActionMenuView): void;
  showMegaPreview(view: MegaPreviewView): void;
  showAttackSubmenu(view: AttackSubmenuView): void;
  showSelectedMove(move: SelectedMoveView, instruction: BattleInstruction): void;
  /** Le sac du dresseur, filtré par famille (plan 255). */
  showItemSubmenu(view: ItemSubmenuView): void;
  /** L'objet choisi et Annuler, pendant le ciblage et la confirmation (plan 255). */
  showSelectedItem(item: SelectedItemView, instruction: BattleInstruction): void;
  updateInstruction(instruction: BattleInstruction): void;
  /**
   * Instruction line + Cancel button for a phase with no move to show (plan 183): picking a movement
   * destination, or a facing. These two used to call `hideMenus`, leaving nothing on screen at all.
   */
  showCancellableInstruction(instruction: BattleInstruction, onCancel: () => void): void;
  hideMenus(): void;
  updateTurnInfo(info: TurnInfoView): void;
  /** Compte à rebours du tour (plan 202). `null` masque le compteur — voir `TurnClockView`. */
  updateTurnClock(view: TurnClockView | null): void;
  /** Bandeau d'état du réseau (plan 202). `null` l'efface — voir `ConnectionNoticeView`. */
  updateConnectionNotice(view: ConnectionNoticeView | null): void;
  /**
   * Left panel: the ACTIVE Pokémon, and only it (human 2026-07-25 — hovering another mon no longer
   * hijacks this card; that readout moved to the cursor card).
   */
  updateInfoPanel(view: InfoPanelData | null): void;
  /**
   * Cursor card (plan 175): the Pokémon under the cursor, and during a confirm the focused target
   * with its forecast (`InfoPanelData.preview`). Same component as the left panel by design.
   */
  updateCursorPanel(view: InfoPanelData | null): void;
  /** Set the tile-info panel to the hovered/active tile's terrain + modifiers (null clears it). */
  updateTileInfo(view: TileInfoData | null): void;
  /** Set the weather HUD (null hides it). */
  updateWeather(view: WeatherView | null): void;
  /** Set the Vent Arrière (tailwind) HUD (null hides it). */
  updateTailwind(view: TailwindView | null): void;
  /** Push the live camera azimuth (radians) so direction indicators rotate with the iso view. */
  updateCameraAzimuth(azimuth: number): void;
  /** Refresh the turn timeline (active + predicted order). */
  updateTimeline(view: TimelineView): void;
  /**
   * Walk the focus through the buttons of the menu currently on screen (plan 184): the keyboard and
   * gamepad equivalent of moving the mouse over them. Skips disabled entries.
   */
  focusMenuStep(delta: 1 | -1): void;
  /**
   * Does the menu currently hold the focus? Lets the input layer leave Space / Enter to the
   * browser's own activation of a focused button instead of claiming the key.
   */
  isMenuFocused(): boolean;
  /**
   * Activate the focused menu entry, reporting whether there was one — for a GAMEPAD, where no
   * native activation follows: a pad press is not a keyboard event, so nothing would happen at all
   * (retour humain 2026-08-21, manette Switch Pro).
   */
  activateFocusedMenuItem(): boolean;
  /** Step the timeline's predicted-order list (it only scrolled by wheel before plan 184). */
  scrollTimeline(delta: 1 | -1): void;
  /**
   * Fin de partie. `winnerId` porte le verdict (null = match nul) ; `summary` porte le
   * récapitulatif affiché sous lui (plan 197) — effectif du vainqueur, tours, durée.
   */
  showVictory(winnerId: string | null, summary: BattleOutcomeSummary): void;
  /**
   * Le camp de CE joueur vient de tomber, et la partie continue sans lui (plan 210, lot D2).
   *
   * Deux issues, et aucune troisième : « Continuer à regarder » ferme le dialogue — le combat se
   * poursuit derrière, et le joueur n'a plus aucun Pokemon à qui l'ordonnanceur rendrait la main —
   * ou « Retour au menu ». Ne se ferme ni par Échap ni par un clic à côté : l'une des deux issues
   * quitte la partie, ça ne se choisit pas par accident.
   *
   * N'est appelé qu'EN LIGNE. En hot-seat l'écran est partagé, et offrir « Retour au menu » à
   * l'éliminé lui donnerait le pouvoir d'emporter la partie des autres (décision #1046).
   *
   * `onClosed` est appelé une fois, quand le dialogue se ferme, QUEL QUE SOIT ce qui l'a fermé — un
   * de ses deux boutons, ou la victoire qui le referme en arrivant. L'écran s'en sert pour
   * rafraîchir le bouton du menu de combat, qu'un changement de contexte a grisé pendant que la
   * modale était ouverte (revue du plan 210, Major 2).
   *
   * Il reçoit **l'issue choisie**, ou `null` quand personne n'a choisi — c'est la victoire qui a
   * refermé le dialogue (plan 212, Lot C). Sans cette distinction, la télémétrie compterait comme
   * « a continué à regarder » un joueur qui n'a rien fait du tout, ce qui est précisément la
   * question à laquelle le compteur doit répondre.
   */
  showEliminated(onClosed?: (choice: EliminatedChoice | null) => void): void;
}

/** Feedback port. 7b: no-op + console.debug; engine billboards (text) + DOM log land at 4c. */
export interface BattleFeedback {
  report(event: BattleEvent): void;
}

export interface BattleOrchestratorConfig {
  /** Insert a confirm step between target selection and execution (parity default). */
  confirmAttack: boolean;
  /**
   * Player ids a human drives (plan 176). The fog needs the identity of the VIEWER, not of the actor:
   * the panels follow the acting player while they are human (hotseat), and stay on the human's side
   * during an AI turn — otherwise every enemy turn would render the enemy as an "ally" and print in
   * clear exactly what the fog withholds. Empty/omitted → the actor is the viewer (legacy behaviour).
   */
  humanPlayerIds?: readonly string[];
  /**
   * Places que **cette machine** pilote (plan 201, Lot B2). Défaut : `humanPlayerIds`, donc le
   * hot-seat local est inchangé au bit près.
   *
   * 🔴 Pourquoi ce champ existe : en ligne, `StartSeat.controller` ne connaît que `human` et `ai`, et
   * une place distante est **rabattue sur `human`** à la composition du setup. `humanPlayerIds`
   * contient donc l'adversaire, et sans distinction supplémentaire `refreshUI` ouvre le menu
   * d'actions chez moi au tour de mon adversaire — je jouerais son tour. Rien dans le setup ne disait
   * qui est *moi*.
   *
   * Un acteur humain **hors** de cette liste est un tour distant : l'orchestrateur attend un message
   * au lieu de rendre la main au joueur.
   */
  localPlayerIds?: readonly string[];
  /**
   * Fired whenever the engine's action log has grown — after a human action is accepted, and after the
   * AI hook returns (the AI submits its own actions). The host uses it to persist the battle so a
   * reload can resume it (plan 181); the orchestrator itself knows nothing of storage.
   */
  onActionCommitted?: () => void;
  /**
   * Fired at each beat of a combat's presentation (plan 233): the hook effects (lot 2) and sound
   * (lot 3) attach to, instead of hard-coded delays. The move workshop draws its sequence from them.
   */
  onPresentationCue?: (cue: PresentationCue) => void;
  /**
   * Resolves once what the cues started has played out — the attack's sounds, a K.O. cry (plan
   * 238). The combat waits on it at an attack's end and before a K.O. fall, so a sound is never cut
   * by the next beat. Absent: nothing to wait for.
   */
  presentationSettled?: () => Promise<void>;
  /**
   * Une action que le jouever **local** vient de soumettre, à diffuser aux pairs (plan 201).
   * `actionIndex` est le nombre d'actions enregistrées avant celle-ci.
   *
   * 🔴 Appelé depuis `executeAction` **seulement**, jamais depuis la branche IA de `refreshUI` :
   * l'IA est déterministe et tourne des deux côtés (décision #901), diffuser ses actions les ferait
   * jouer deux fois.
   */
  onLocalAction?: (action: Action, actionIndex: number, timedOut?: true) => void;
  /**
   * Une action distante refusée, avec son rang dans le barème (1, 2, 3…) et la cause exacte du
   * refus (plan 201, décision D1).
   *
   * L'hôte décide quoi en faire : journal au premier, avertissement « 2/3 » au deuxième, constat de
   * divergence au troisième. La cause précise voyage pour la recette — sans elle, un bug de
   * déterminisme et une vraie divergence donnent le même symptôme opaque.
   */
  onRemoteActionRejected?: (rejection: RemoteActionRejection) => void;
  /**
   * On entre ou on sort de l'attente d'un tour distant (plan 202, Lot B3, décision #951).
   *
   * `playerId` à l'entrée, `null` à la sortie. L'orchestrateur **signale seulement** : le chien de
   * garde du silence appartient à l'hôte, parce que c'est lui qui tient aussi le salon et sait
   * traduire une place en joueur.
   *
   * 🔴 C'est ce signal, et pas la date du dernier message reçu, qui borne le silence coupable :
   * pendant notre propre tour l'adversaire n'a **rien** à envoyer, donc mesurer depuis le dernier
   * message éliminerait un joueur attentif pendant qu'on réfléchit.
   */
  onWaitingRemote?: (playerId: string | null) => void;
  /**
   * Une action distante est arrivée **en avance** : il en manque une avant elle (plan 209, Lot C1).
   *
   * `expectedIndex` est l'index que notre journal attend. L'orchestrateur **signale seulement** — il
   * a déjà fait sa part en gardant l'action au lieu de l'accuser ; c'est au réseau de décider si
   * l'absente chemine encore ou si elle est perdue pour de bon, parce que lui seul sait demander un
   * rattrapage.
   *
   * 🔴 Le trou est le cas NORMAL d'un maillage à trois camps et plus : `Room.broadcast` écrit sur un
   * canal par pair et rien n'ordonne entre eux. Ce signal ne dit jamais « quelqu'un triche », il dit
   * « il manque une pièce ». Réagir trop vite ferait un aller-retour réseau à chaque désordre
   * ordinaire, que le tampon résout tout seul.
   */
  onRemoteActionGap?: (expectedIndex: number) => void;
  /**
   * Temps de jeu cumulé depuis le début de la partie, pour la durée du récapitulatif de victoire
   * (plan 197).
   *
   * Une **fonction** et non un horodatage : l'hôte seul sait recoller les tranches de jeu d'une
   * partie reprise, et un horodatage absolu ferait compter le temps passé la partie fermée (« 843
   * min » au lendemain d'une reprise).
   *
   * Absente quand le combat n'est pas joué en temps réel — un replay (plan 242) : le récapitulatif
   * n'a alors pas de durée.
   */
  getElapsedMs?: () => number;
  /**
   * Chronomètre de tour (plan 202, Lot B3, décisions #946 et #947).
   *
   * 🔴 **Son absence EST le « pas de chrono hors ligne ».** Le solo, le hot-seat et le studio ne le
   * passent pas, donc ils n'ont rien à désactiver et aucun `if` ne traîne dans l'orchestrateur. La
   * seule raison d'être du chrono est de ne pas faire attendre un pair distant ; en solo la
   * contrainte n'existe pas, et en hot-seat l'autre joueur est physiquement là.
   *
   * `now` et `schedule` sont injectés pour la même raison que `RoomTimers` l'est dans le salon : un
   * test ne doit pas attendre 60 secondes pour vérifier une expiration.
   */
  turnClock?: TurnClockDeps;
  /**
   * Somme de contrôle d'état (plan 203, Lot B4). **Son absence est le « pas de somme de contrôle
   * hors ligne »** — même patron que `turnClock` : un combat solo n'a personne avec qui comparer.
   */
  stateChecksum?: StateChecksumDeps;
  /**
   * Le calcul de l'empreinte a échoué (plan 203, Lot B4). Sans ce rappel, le jet remonterait dans la
   * file d'animation et **figerait le combat sans un mot** — voir `publishStateChecksum`.
   */
  onStateChecksumFailed?: (error: unknown) => void;
  /**
   * La partie s'est ARRÊTÉE sans conclure (2026-09-15) — `interruptBattle`, aujourd'hui la seule
   * divergence d'état en duel.
   *
   * 🔴 Ce rappel existe parce que l'interruption ne passe PAS par le moteur, et que tout ce qui
   * ferme une partie était accroché à son événement `BattleEnded` : la fin de télémétrie, l'effacement
   * de la sauvegarde de reprise et la libération du salon en ligne. Sans lui, une partie interrompue
   * affichait bien son verdict mais ne se refermait jamais — salon retenu, sauvegarde laissée, partie
   * jamais comptée close. Défaut trouvé en relisant le chemin de fermeture, pas par un test.
   *
   * Facultatif au même titre que les autres : seul le vrai combat en ligne le passe.
   */
  onBattleInterrupted?: () => void;
}

/**
 * Ce qu'il faut à l'orchestrateur pour émettre une empreinte d'état (plan 203, Lot B4).
 *
 * L'orchestrateur **calcule et annonce**, il ne compare pas : la comparaison a besoin des empreintes
 * des autres pairs, donc du salon, que la vue ne connaît pas. Même partage que le chronomètre, dont
 * le dépassement produit une action et pas un message réseau.
 */
export interface StateChecksumDeps {
  /**
   * Cadence, en actions. 1 = chaque action (le réglage retenu).
   *
   * Le motif de la cadence courte n'est PAS l'anti-triche — rien ne lie une empreinte à l'état
   * réellement détenu, donc aucune cadence ne gêne un client modifié. C'est qu'une divergence qui
   * laisse toutes les actions **légales** n'est attrapée par rien d'autre : chaque action laissée
   * passer est une action de plus construite sur un état déjà faux.
   */
  everyNActions: number;
  /** Notre empreinte, à son point d'ancrage. L'appelant la diffuse et la compare. */
  report: (actionIndex: number, digest: string) => void;
}

export interface TurnClockDeps {
  /** Longueur de la fenêtre. En ligne : `ONLINE_TURN_DURATION_MS`. */
  durationMs: number;
  /**
   * Horloge **murale**, et c'est tout le point (décision #947).
   *
   * L'orchestrateur retient une échéance et la compare à cette horloge à chaque battement, au lieu
   * de faire confiance à un `setTimeout(60000)` unique. Motif : un onglet en arrière-plan voit ses
   * minuteurs ralentis (Chrome ~1/s, puis ~1/min après cinq minutes d'inactivité), donc un minuteur
   * unique se déclencherait très en retard — et le joueur serait éliminé par le chien de garde de
   * son adversaire avant que son propre chrono ne parle. Avec une échéance, le réveil ralenti
   * constate le dépassement et agit tout de suite.
   */
  now: () => number;
  /** Arme un battement. Rend de quoi l'annuler. */
  schedule: (callback: () => void, delayMs: number) => () => void;
}

/**
 * Le refus d'une action distante, tel que l'hôte doit l'entendre (plan 201, décision D1).
 *
 * Le barème est **par place** : trois refus d'un même camp l'éliminent, et les refus d'un autre camp
 * comptent séparément. En 1v1 la distinction est académique, à trois elle ne l'est plus.
 */
/**
 * Une action de combat reçue d'un pair, telle que la vue la reçoit (plan 201).
 *
 * `playerId` est ce dont l'orchestrateur se sert ; `seat` ne voyage que pour que l'hôte sache de qui
 * il parle en signalant un refus — la vue ne fait rien d'autre avec.
 */
export interface RemoteActionEnvelope {
  seat: number;
  playerId: string;
  /** Nombre d'actions enregistrées chez l'émetteur avant celle-ci (décision D3). */
  actionIndex: number;
  action: Action;
}

/**
 * Ce que `submitRemoteAction` a fait de l'enveloppe (plan 209, Lot C1).
 *
 * 🔴 **Un booléen ne suffit plus, et s'en contenter a coûté un bug.** Avant le plan 209, « pas
 * appliquée » voulait forcément dire « refusée ». Depuis, une action peut aussi être **gardée** —
 * arrivée trop tôt, elle attend son tour sans que personne ne soit accusé. Les deux cas demandent
 * des réactions opposées : on s'arrête sur un refus (les journaux divergent), on continue sur une
 * mise en attente (tout va bien, ça vient). Le rattrapage confondait les deux et jetait la queue de
 * son propre lot.
 */
export type RemoteActionOutcome = "applied" | "kept" | "rejected";

export interface RemoteActionRejection {
  /** La place dont l'action est refusée. */
  seat: number;
  /** Rang dans le barème pour CETTE place : 1, 2, puis 3 qui élimine. */
  strike: number;
  /** Nombre de refus au bout duquel la place est éliminée, pour composer le « 2/3 » de l'avertissement. */
  limit: number;
  /**
   * Pourquoi. `desynced_index` et `not_this_seat` sont propres au réseau ; les autres viennent du
   * moteur, et les journaliser est ce qui distingue en recette un bug de déterminisme d'une vraie
   * divergence.
   */
  cause: RemoteActionRejectionCause;
}

export type RemoteActionRejectionCause =
  /** L'index d'action de l'émetteur ne correspond pas au nôtre (décision D3). */
  | { kind: "desynced_index"; expected: number; received: number }
  /** L'acteur courant n'appartient pas à la place émettrice. */
  | { kind: "not_this_seat" }
  /** L'action n'est pas dans `getLegalActions()` de notre moteur. */
  | { kind: "not_legal" }
  /** Le moteur l'a refusée à la soumission, avec sa propre cause. */
  | { kind: "engine_refused"; error: ActionError | undefined };
