import {
  type Action,
  ActionError,
  ActionKind,
  BallOutcome,
  type BattleEngine,
  type BattleEvent,
  BattleEventType,
  type BattleState,
  Category,
  Direction,
  EffectKind,
  EntryHazardKind,
  FieldGlobalKind,
  Grid,
  MegaBlockReason,
  MoveBlockReason,
  type MoveDefinition,
  Nature,
  type PokemonInstance,
  PokemonType,
  type Position,
  TargetingKind,
  Weather,
} from "@pokemon-tactic/core";
import { buildMoveTestEngine, MockPokemon } from "@pokemon-tactic/core/testing";
import { loadData } from "@pokemon-tactic/data";
import {
  type MegaPreviewView,
  MoveEffectForm,
  type PresentationCue,
  PresentationCueKind,
  SETTLED_BALL_THROW,
  SETTLED_MEGA_EVOLUTION,
  SETTLED_MOVE_EFFECT,
} from "@pokemon-tactic/render-ports";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ActionMenuView,
  type AttackSubmenuView,
  type BattleChrome,
  BattleOrchestrator,
  type BattleOrchestratorConfig,
  BattleOutcomeKind,
  type BattleOutcomeSummary,
  type BoardHighlight,
  type BoardView,
  type DirectionPickerCallbacks,
  formatDamageRange,
  formatFacingSuffix,
  type ItemSubmenuView,
  type RemoteActionRejection,
  type TurnClockView,
  type TurnInfoView,
} from "./battle-orchestrator.js";
import { CombatSpeed, hitStopMs, setCombatSpeed } from "./combat-pacing.js";

function createFakeTurnClock(durationMs: number) {
  let nowMs = 0;
  let pending: { callback: () => void; dueAt: number } | null = null;
  return {
    deps: {
      durationMs,
      now: () => nowMs,
      schedule: (callback: () => void, delayMs: number) => {
        pending = { callback, dueAt: nowMs + delayMs };
        return () => {
          pending = null;
        };
      },
    },
    advance(ms: number): void {
      const target = nowMs + ms;
      let due = pending;
      while (due !== null && due.dueAt <= target) {
        nowMs = due.dueAt;
        pending = null;
        due.callback();
        due = pending;
      }
      nowMs = target;
    },
    wakeLate(ms: number): void {
      nowMs += ms;
      const due = pending;
      pending = null;
      due?.callback();
    },
    isArmed(): boolean {
      return pending !== null;
    },
  };
}

const ACTIVE_ID = "p1-pikachu";
const ACTIVE_POSITION: Position = { x: 4, y: 4 };
/** Ce que le moteur simulé rend pour une portée de déplacement, quelle que soit la cible. */
const REACHABLE_TILES: readonly Position[] = [
  { x: 3, y: 4 },
  { x: 5, y: 4 },
];

function activePokemon(): PokemonInstance {
  return {
    id: ACTIVE_ID,
    definitionId: "pikachu",
    playerId: "player-1",
    level: 50,
    position: ACTIVE_POSITION,
    orientation: Direction.South,
    currentHp: 30,
    maxHp: 35,
    combatStats: { hp: 35, attack: 50, defense: 40, spAttack: 50, spDefense: 40, speed: 60 },
    nature: Nature.Hardy,
    moveIds: ["tackle"],
    statusEffects: [],
    statStages: {},
    volatileStatuses: [],
  } as unknown as PokemonInstance;
}

function fakeState(): BattleState {
  return {
    pokemon: new Map([[ACTIVE_ID, activePokemon()]]),
    activePokemonId: ACTIVE_ID,
    auras: [],
    fieldTerrains: [],
    distortionZones: [],
    fieldGlobalZones: [],
    entryHazards: [],
    pendingStrikes: [],
    weather: Weather.None,
    weatherTurnsRemaining: 0,
  } as unknown as BattleState;
}

interface Harness {
  orchestrator: BattleOrchestrator;
  submitted: Action[];
  highlights: { kind: BoardHighlight; tiles: readonly Position[] }[];
  outlines: (readonly Position[])[];
  previewFlash: string[][];
  damageEstimateCalls: number;
  pickerCallbacks: DirectionPickerCallbacks | null;
  lastActionMenu: () => ActionMenuView;
  lastSubmenu: () => AttackSubmenuView;
  lastItemSubmenu: () => ItemSubmenuView;
  localActions: { action: Action; actionIndex: number }[];
  rejections: RemoteActionRejection[];
  turnInfos: TurnInfoView[];
  reportedEvents: { type: string }[];
  forfeited: string[];
  actionMenuShownCount: number;
  state: BattleState;
  turnClockViews: (TurnClockView | null)[];
  /** Les verdicts passés à `showVictory`, dans l'ordre. */
  verdicts: { winnerId: string | null; kind: BattleOutcomeSummary["kind"] }[];
  /** Combien de fois la partie s'est refermée par le chemin de l'interruption. */
  interruptionClosures: () => number;
}

function setup(
  legalActions: Action[],
  move?: MoveDefinition,
  options?: {
    confirmAttack?: boolean;
    humanPlayerIds?: readonly string[];
    localPlayerIds?: readonly string[];
    /** Refus du moteur à la soumission, pour couvrir le 4e contrôle de `submitRemoteAction`. */
    engineRefuses?: boolean;
    /** Refus du moteur au forfait — camp déjà éliminé, ou combat déjà terminé. */
    forfeitRefused?: boolean;
    turnClock?: BattleOrchestratorConfig["turnClock"];
    submittedEvents?: readonly BattleEvent[];
    board?: Partial<BoardView>;
    chrome?: Partial<BattleChrome>;
    engineOverrides?: Record<string, unknown>;
    onPresentationCue?: BattleOrchestratorConfig["onPresentationCue"];
    presentationSettled?: BattleOrchestratorConfig["presentationSettled"];
    adventureItemIconUrl?: string;
  },
): Harness {
  const submitted: Action[] = [];
  const localActions: { action: Action; actionIndex: number }[] = [];
  const rejections: RemoteActionRejection[] = [];
  const turnInfos: TurnInfoView[] = [];
  const reportedEvents: { type: string }[] = [];
  const forfeited: string[] = [];
  const turnClockViews: (TurnClockView | null)[] = [];
  const verdicts: { winnerId: string | null; kind: BattleOutcomeSummary["kind"] }[] = [];
  const closures = { interrupted: 0 };
  const state = fakeState();
  let actionMenuShownCount = 0;
  const highlights: { kind: BoardHighlight; tiles: readonly Position[] }[] = [];
  const outlines: (readonly Position[])[] = [];
  const previewFlash: string[][] = [];
  let damageEstimateCalls = 0;
  let pickerCallbacks: DirectionPickerCallbacks | null = null;
  let actionMenu: ActionMenuView | null = null;
  let submenu: AttackSubmenuView | null = null;
  let itemSubmenu: ItemSubmenuView | null = null;

  const engine = {
    consumeStartupEvents: () => [],
    getLegalActions: () => legalActions,
    prepareReceivedAction: () => undefined,
    withCopiedMon: (action: Action) => action,
    isWindingUp: () => false,
    tilesHitBy: (_pokemonId: string, _moveId: string, tile: Position) => [tile],
    submitAction: (_playerId: string, action: Action) => {
      if (options?.engineRefuses === true) {
        return { success: false, events: [], error: ActionError.InvalidAction };
      }
      submitted.push(action);
      return { success: true, events: options?.submittedEvents ?? [] };
    },
    get actionLogLength() {
      return submitted.length;
    },
    exportReplay: () => ({ actions: [...submitted] }),
    forfeit: (playerId: string) => {
      if (options?.forfeitRefused === true) {
        return { success: false, events: [] };
      }
      forfeited.push(playerId);
      return { success: true, events: [{ type: "battle_ended", winnerId: "player-2" }] };
    },
    getEffectiveMove: () => move ?? null,
    getGrid: () => Grid.createFlat(9, 9),
    getReachableTilesForPokemon: () => REACHABLE_TILES,
    previewMove: () => null,
    getDisplaySpeed: () => 100,
    previewDash: () => null,
    retreatTilesOf: () => [{ x: ACTIVE_POSITION.x - 1, y: ACTIVE_POSITION.y }],
    withMonsAs: (_mons: readonly PokemonInstance[], read: () => unknown) => read(),
    getPokemonTypes: () => [],
    isAirborneIgnoringZones: () => false,
    isAirborne: () => false,
    megaOfferOf: () => null,
    predictCtTimeline: () => [],
    previewMoveCtCost: () => ({ base: 600, pressureBonus: 0, total: 600 }),
    previewCasterMoveContext: () => null,
    moveBlockReason: () => null,
    previewUserHpLoss: () => null,
    previewRaisedMon: () => null,
    ...options?.engineOverrides,
  } as unknown as BattleEngine;

  const board: BoardView = {
    setHighlights: (kind, tiles) => highlights.push({ kind, tiles }),
    setOutline: (tiles) => outlines.push(tiles),
    clearHighlights: () => undefined,
    showPreview: () => undefined,
    clearPreview: () => undefined,
    moveTo: () => undefined,
    moveAlongPath: () => Promise.resolve(),
    playAttack: () => SETTLED_MOVE_EFFECT,
    playMoveEffect: () => SETTLED_MOVE_EFFECT,
    setAfterImages: () => undefined,
    holdFrame: () => undefined,
    flashWhite: () => undefined,
    impactGlide: () => Promise.resolve(),
    impactShake: () => Promise.resolve(),
    setFacing: () => undefined,
    setActive: () => undefined,
    flashDamage: () => undefined,
    setPreviewFlash: (ids) => previewFlash.push([...ids]),
    setConfusionWobble: () => undefined,
    setDamageEstimates: () => {
      damageEstimateCalls += 1;
    },
    updateHp: () => undefined,
    updateStatus: () => undefined,
    setMegaSign: () => undefined,
    setKnockedOut: () => undefined,
    setRemoved: () => undefined,
    throwBall: () => SETTLED_BALL_THROW,
    setSemiInvulnerable: () => undefined,
    setSubstitute: () => undefined,
    setSpecies: () => undefined,
    playMegaEvolution: () => SETTLED_MEGA_EVOLUTION,
    setHudVisible: () => undefined,
    koAnimationDurationMs: () => 0,
    hurtAnimationDurationMs: () => 0,
    setFieldTerrains: () => undefined,
    setDistortionZones: () => undefined,
    setEntryHazards: () => undefined,
    setAuraIndicators: () => undefined,
    setAuraRings: () => undefined,
    panCameraTo: () => undefined,
    setGroundedByGravity: () => undefined,
    showDirectionPicker: (_center, _initial, callbacks) => {
      pickerCallbacks = callbacks;
      return { dispose: () => undefined };
    },
    ...options?.board,
  };

  const chrome: BattleChrome = {
    showActionMenu: (view) => {
      actionMenu = view;
      actionMenuShownCount += 1;
    },
    showMegaPreview: () => undefined,
    showAttackSubmenu: (view) => {
      submenu = view;
    },
    showSelectedMove: () => undefined,
    showItemSubmenu: (view) => {
      itemSubmenu = view;
    },
    showSelectedItem: () => undefined,
    updateInstruction: () => undefined,
    showCancellableInstruction: () => undefined,
    hideMenus: () => undefined,
    updateTurnInfo: (info) => turnInfos.push(info),
    updateTurnClock: (view) => turnClockViews.push(view),
    updateConnectionNotice: () => undefined,
    updateInfoPanel: () => undefined,
    updateTileInfo: () => undefined,
    updateCursorPanel: () => undefined,
    updateWeather: () => undefined,
    updateTailwind: () => undefined,
    updateTimeline: () => undefined,
    updateCameraAzimuth: () => undefined,
    focusMenuStep: () => false,
    isMenuFocused: () => false,
    activateFocusedMenuItem: () => false,
    scrollTimeline: () => undefined,
    showVictory: (winnerId: string | null, summary: BattleOutcomeSummary) => {
      verdicts.push({ winnerId, kind: summary.kind });
    },
    showEliminated: () => undefined,
    ...options?.chrome,
  };

  const orchestrator = new BattleOrchestrator(
    engine,
    state,
    new Map<string, MoveDefinition>(move ? [[move.id, move]] : []),
    board,
    chrome,
    { report: (event) => reportedEvents.push(event as { type: string }) },
    {
      confirmAttack: options?.confirmAttack ?? false,
      getElapsedMs: () => 0,
      ...(options?.humanPlayerIds === undefined ? {} : { humanPlayerIds: options.humanPlayerIds }),
      ...(options?.localPlayerIds === undefined ? {} : { localPlayerIds: options.localPlayerIds }),
      onLocalAction: (action, actionIndex) => localActions.push({ action, actionIndex }),
      onRemoteActionRejected: (rejection) => rejections.push(rejection),
      onBattleInterrupted: () => {
        closures.interrupted += 1;
      },
      ...(options?.turnClock === undefined ? {} : { turnClock: options.turnClock }),
      ...(options?.onPresentationCue === undefined
        ? {}
        : { onPresentationCue: options.onPresentationCue }),
      ...(options?.presentationSettled === undefined
        ? {}
        : { presentationSettled: options.presentationSettled }),
    },
    {
      translate: (key) => key,
      getLanguage: () => "en",
      getPortraitUrl: () => "",
      getStatusLabelUrl: () => "",
      getItemIconUrl: () => "",
      getItemName: () => null,
      getAbilityName: () => null,
      getItemDescription: () => undefined,
      getAbilityDescription: () => undefined,
      getPokemonTypes: () => [],
      getTypeIconUrl: () => "",
      getStatusIconUrl: () => "",
      isDamagePreviewEnabled: () => true,
      isEnemyInfoHidden: () => false,
      ...(options?.adventureItemIconUrl === undefined
        ? {}
        : { getAdventureItemIconUrl: () => options.adventureItemIconUrl ?? null }),
    },
  );

  return {
    orchestrator,
    submitted,
    highlights,
    outlines,
    previewFlash,
    localActions,
    rejections,
    turnInfos,
    reportedEvents,
    forfeited,
    state,
    turnClockViews,
    verdicts,
    interruptionClosures: () => closures.interrupted,
    get actionMenuShownCount() {
      return actionMenuShownCount;
    },
    get damageEstimateCalls() {
      return damageEstimateCalls;
    },
    get pickerCallbacks() {
      return pickerCallbacks;
    },
    lastActionMenu: () => {
      if (!actionMenu) {
        throw new Error("action menu not shown");
      }
      return actionMenu;
    },
    lastSubmenu: () => {
      if (!submenu) {
        throw new Error("attack submenu not shown");
      }
      return submenu;
    },
    lastItemSubmenu: () => {
      if (!itemSubmenu) {
        throw new Error("item submenu not shown");
      }
      return itemSubmenu;
    },
  } as Harness;
}

const moveAction = (end: Position): Action => ({
  kind: ActionKind.Move,
  pokemonId: ACTIVE_ID,
  path: [ACTIVE_POSITION, end],
});

const useMoveAction = (moveId: string, target: Position): Action => ({
  kind: ActionKind.UseMove,
  pokemonId: ACTIVE_ID,
  moveId,
  targetPosition: target,
});

describe("BattleOrchestrator", () => {
  it("opens the action menu with capabilities derived from legal actions", () => {
    const harness = setup([moveAction({ x: 5, y: 4 }), useMoveAction("tackle", { x: 4, y: 3 })]);
    harness.orchestrator.start();
    const menu = harness.lastActionMenu();
    expect(menu.canMove).toBe(true);
    expect(menu.canAct).toBe(true);
    expect(menu.canUndoMove).toBe(false);
  });

  describe("Mega Evolution", () => {
    const offer = { definitionId: "charizard-mega-y", blockedBy: null, isFatal: false };
    const withStone = (state: BattleState): void => {
      const mon = state.pokemon.get(ACTIVE_ID);
      if (mon) {
        const { baseStats, combatStats } = mon;
        const { definitionId } = offer;
        mon.battleForms = [
          { definitionId, baseStats, combatStats, weight: 1, abilityId: "drought" },
        ];
      }
    };

    it("is not on the menu of a mon without its stone", () => {
      const harness = setup([moveAction({ x: 5, y: 4 })]);
      harness.orchestrator.start();
      expect(harness.lastActionMenu().mega).toBeNull();
    });

    it("hands the menu what bars it", () => {
      const harness = setup([moveAction({ x: 5, y: 4 })], undefined, {
        engineOverrides: {
          megaOfferOf: () => ({ ...offer, blockedBy: MegaBlockReason.TeamSpent }),
        },
      });
      harness.orchestrator.start();
      expect(harness.lastActionMenu().mega?.blockedBy).toBe(MegaBlockReason.TeamSpent);
    });

    it("plays only once its preview is confirmed; cancelling goes back to the menu", () => {
      const previews: MegaPreviewView[] = [];
      const harness = setup([moveAction({ x: 5, y: 4 })], undefined, {
        engineOverrides: { megaOfferOf: () => offer },
        chrome: { showMegaPreview: (view) => previews.push(view) },
      });
      withStone(harness.state);
      harness.orchestrator.start();

      harness.lastActionMenu().mega?.onSelect();
      expect(harness.submitted).toEqual([]);
      const shownBefore = harness.actionMenuShownCount;
      previews.at(-1)?.onCancel();
      expect(harness.actionMenuShownCount).toBe(shownBefore + 1);
      expect(harness.submitted).toEqual([]);

      harness.lastActionMenu().mega?.onSelect();
      previews.at(-1)?.onConfirm();
      expect(harness.submitted).toEqual([{ kind: ActionKind.MegaEvolve, pokemonId: ACTIVE_ID }]);
    });

    it.each([
      ["charizard", false],
      [offer.definitionId, true],
    ])("shows the sign beside the HP bar of a Mega only: %s", (definitionId, expected) => {
      const signs: [string, boolean][] = [];
      const harness = setup([moveAction({ x: 5, y: 4 })], undefined, {
        board: { setMegaSign: (id, shown) => signs.push([id, shown]) },
      });
      const mon = harness.state.pokemon.get(ACTIVE_ID);
      if (mon) {
        mon.definitionId = definitionId;
      }
      harness.orchestrator.start();
      expect(signs.at(-1)).toEqual([ACTIVE_ID, expected]);
    });

    it("flashes the mon under its preview, until it is confirmed or cancelled", () => {
      const previews: MegaPreviewView[] = [];
      const harness = setup([moveAction({ x: 5, y: 4 })], undefined, {
        engineOverrides: { megaOfferOf: () => offer },
        chrome: { showMegaPreview: (view) => previews.push(view) },
      });
      withStone(harness.state);
      harness.orchestrator.start();

      harness.lastActionMenu().mega?.onSelect();
      expect(harness.previewFlash.at(-1)).toEqual([ACTIVE_ID]);
      previews.at(-1)?.onCancel();
      expect(harness.previewFlash.at(-1)).toEqual([]);

      harness.lastActionMenu().mega?.onSelect();
      expect(harness.previewFlash.at(-1)).toEqual([ACTIVE_ID]);
      previews.at(-1)?.onConfirm();
      expect(harness.previewFlash.at(-1)).toEqual([]);
    });
  });

  it("opens the attack list on a lone move barred this turn, to say why", () => {
    const bloodMoon = {
      id: "tackle",
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition;
    let blockReason: MoveBlockReason | null = null;
    const harness = setup([moveAction({ x: 5, y: 4 })], bloodMoon, {
      engineOverrides: { moveBlockReason: () => blockReason },
    });
    harness.orchestrator.start();
    expect(harness.lastActionMenu().canAct).toBe(false);

    blockReason = MoveBlockReason.Repeat;
    harness.orchestrator.start();
    expect(harness.lastActionMenu().canAct).toBe(true);
    harness.lastActionMenu().onAttack();
    expect(harness.lastSubmenu().moves).toMatchObject([
      { hasTargets: false, blockReason: "repeat" },
    ]);
  });

  it("tells that a move finds no target, and why the others are greyed", () => {
    const harness = setup([useMoveAction("other", { x: 4, y: 3 })], {
      id: "tackle",
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition);
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();

    expect(harness.lastSubmenu().moves).toMatchObject([
      { hasTargets: false, blockReason: MoveBlockReason.NoTarget },
    ]);
  });

  it("highlights move destinations and submits the matching Move action", () => {
    const destination = { x: 5, y: 4 };
    const harness = setup([moveAction(destination)]);
    harness.orchestrator.start();
    harness.lastActionMenu().onMove();
    expect(harness.highlights.at(-1)).toEqual({ kind: "move", tiles: [destination] });
    harness.orchestrator.onTileClick(destination);
    expect(harness.submitted).toHaveLength(1);
    expect(harness.submitted[0]?.kind).toBe(ActionKind.Move);
  });

  it("runs the attack flow: submenu → target highlight → submit UseMove", () => {
    const target = { x: 4, y: 3 };
    const tackle = {
      id: "tackle",
      pp: 35,
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", target)], tackle);
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    expect(harness.lastSubmenu().moves.map((m) => m.definition.id)).toEqual(["tackle"]);
    harness.lastSubmenu().onSelect("tackle");
    expect(harness.outlines.at(-1)).toEqual([target]);
    expect(harness.highlights.some((h) => h.kind === "attack")).toBe(false);
    harness.orchestrator.onTileClick(target);
    expect(harness.submitted).toEqual([useMoveAction("tackle", target)]);
  });

  it("previews a dash as the engine will play it, past the allies", () => {
    const landing = { x: ACTIVE_POSITION.x + 3, y: ACTIVE_POSITION.y };
    const gridWithAlly = Grid.createFlat(9, 9);
    gridWithAlly.setOccupant({ x: ACTIVE_POSITION.x + 1, y: ACTIVE_POSITION.y }, "p1-ally");
    const previews: { kind: string; tiles: readonly Position[] }[] = [];
    const wildCharge = {
      id: "tackle",
      pp: 15,
      targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", landing)], wildCharge, {
      engineOverrides: {
        tilesHitBy: (_pokemonId: string, _moveId: string, aim: Position) => [aim],
        getGrid: () => gridWithAlly,
      },
      board: { showPreview: (kind, tiles) => previews.push({ kind, tiles }) },
    });

    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileHover({ x: ACTIVE_POSITION.x + 1, y: ACTIVE_POSITION.y });

    expect(previews.at(-1)?.tiles.at(-1)).toEqual(landing);
  });

  it.each([
    { label: "an ally run past stays yellow", struck: null },
    {
      label: "the mon it strikes turns red",
      struck: { x: ACTIVE_POSITION.x + 3, y: ACTIVE_POSITION.y },
    },
  ])("paints a dash as it plays: $label", ({ struck }) => {
    const landing = { x: ACTIVE_POSITION.x + 3, y: ACTIVE_POSITION.y };
    const previews: { kind: string; tiles: readonly Position[] }[] = [];
    const wildCharge = {
      id: "tackle",
      pp: 15,
      targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", landing)], wildCharge, {
      engineOverrides: {
        tilesHitBy: () => [landing],
        previewDash: () => ({ struck, isFatal: false }),
      },
      board: { showPreview: (kind, tiles) => previews.push({ kind, tiles }) },
    });

    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    previews.length = 0;
    harness.orchestrator.onTileHover({ x: ACTIVE_POSITION.x, y: ACTIVE_POSITION.y + 1 });
    harness.orchestrator.onTileHover({ x: ACTIVE_POSITION.x + 1, y: ACTIVE_POSITION.y });

    const run = previews.filter(({ kind }) => kind === "dash").at(-1)?.tiles;
    const red = previews.filter(({ kind }) => kind !== "dash").flatMap(({ tiles }) => tiles);
    expect(run).toHaveLength(struck ? 2 : 3);
    expect(red.at(-1)).toEqual(struck ?? undefined);
  });

  it("warns that a dash will end on a deadly tile, before and at the confirmation", () => {
    const landing = { x: ACTIVE_POSITION.x + 1, y: ACTIVE_POSITION.y };
    const instructions: string[] = [];
    const estimates: string[] = [];
    const wildCharge = {
      id: "tackle",
      pp: 15,
      targeting: { kind: TargetingKind.Dash, maxDistance: 1 },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", landing)], wildCharge, {
      confirmAttack: true,
      engineOverrides: { previewDash: () => ({ struck: null, isFatal: true }) },
      board: {
        setDamageEstimates: (shown) => estimates.push(...shown.map(({ pokemonId }) => pokemonId)),
      },
      chrome: { updateInstruction: (instruction) => instructions.push(instruction) },
    });

    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileHover(landing);
    expect(instructions.at(-1)).toBe("aimFatalDash");
    harness.orchestrator.onTileHover(null);
    expect(instructions.at(-1)).toBe("aimDirection");
    harness.orchestrator.onTileHover(landing);
    harness.orchestrator.onTileClick(landing);
    expect(instructions.at(-1)).toBe("confirmFatalDash");
    expect(estimates).toHaveLength(1);
  });

  it("names the Clone above its holder, whose bar does not move", () => {
    const aim = { x: ACTIVE_POSITION.x + 1, y: ACTIVE_POSITION.y };
    const shown: { min: number; max: number; label: string }[] = [];
    const pastClone = { min: 0, max: 0, likely: 0 };
    const damage = { min: 40, max: 47, likely: 47, pastClone, effectiveness: 1, facingModifier: 1 };
    const tackle = {
      id: "tackle",
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", aim)], tackle, {
      confirmAttack: true,
      engineOverrides: {
        previewMove: () => ({ damage }),
        previewMoveCtCost: () => ({ total: 500, pressureBonus: 0 }),
        previewUserHpLoss: () => null,
        previewRaisedMon: () => null,
        isStatusMoveIdleOn: () => false,
      },
      board: { setDamageEstimates: (estimates) => shown.push(...estimates) },
    });
    harness.state.pokemon.set("foe", {
      ...activePokemon(),
      id: "foe",
      playerId: "player-2",
      position: aim,
    });

    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileHover(aim);
    harness.orchestrator.onTileClick(aim);

    expect(shown[0]).toMatchObject({ min: 0, max: 0 });
    expect(shown[0]?.label).toContain("infoPanel.volatile.substituteHidden 40");
  });

  it("aims at nobody when a dash is thrown back on the spot", () => {
    const aim = { x: ACTIVE_POSITION.x + 1, y: ACTIVE_POSITION.y };
    const previews: { kind: string; tiles: readonly Position[] }[] = [];
    const wildCharge = {
      id: "tackle",
      pp: 15,
      targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", aim)], wildCharge, {
      confirmAttack: true,
      engineOverrides: { tilesHitBy: () => [ACTIVE_POSITION] },
      board: { showPreview: (kind, tiles) => previews.push({ kind, tiles }) },
    });

    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileHover(aim);
    harness.orchestrator.onTileClick(aim);

    expect(previews.at(-1)).toEqual({ kind: "dash", tiles: [ACTIVE_POSITION] });
    expect(harness.previewFlash.at(-1)).toEqual([]);
  });

  it("confirmAttack locks the target on first click and submits on the second", () => {
    const target = { x: 4, y: 3 };
    const tackle = {
      id: "tackle",
      pp: 35,
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", target)], tackle, { confirmAttack: true });
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileClick(target);
    expect(harness.submitted).toHaveLength(0);
    expect(harness.previewFlash.length).toBeGreaterThan(0);
    expect(harness.damageEstimateCalls).toBeGreaterThan(0);
    harness.orchestrator.onTileClick(target);
    expect(harness.submitted).toEqual([useMoveAction("tackle", target)]);
  });

  it("Escape from the confirm step clears the preview flash and returns to target selection", () => {
    const target = { x: 4, y: 3 };
    const tackle = {
      id: "tackle",
      pp: 35,
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", target)], tackle, { confirmAttack: true });
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileClick(target);
    harness.orchestrator.onEscape();
    expect(harness.previewFlash.at(-1)).toEqual([]);
    expect(harness.submitted).toHaveLength(0);
  });

  it("Escape from target selection returns to the attack submenu", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })]);
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onEscape();
    harness.orchestrator.onTileClick({ x: 4, y: 3 });
    expect(harness.submitted).toHaveLength(0);
  });

  it("Wait opens the direction picker and submits EndTurn on confirm", () => {
    const harness = setup([]);
    harness.orchestrator.start();
    harness.orchestrator.onConfirmKey();
    expect(harness.pickerCallbacks).not.toBeNull();
    harness.pickerCallbacks?.onConfirm(Direction.North);
    expect(harness.submitted).toHaveLength(1);
    expect(harness.submitted[0]).toMatchObject({
      kind: ActionKind.EndTurn,
      direction: Direction.North,
    });
  });

  it("Hit&Run routes a target click to the retreat picker, then submits with retreatPosition", () => {
    const target = { x: 4, y: 3 };
    const hitAndRun = {
      id: "quickattack",
      pp: 15,
      targeting: {
        kind: TargetingKind.HitAndRun,
        hitRange: { min: 1, max: 1 },
        retreatRange: { min: 1, max: 2 },
      },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("quickattack", target)], hitAndRun);
    harness.state.pokemon.set("foe", { ...activePokemon(), id: "foe", position: target });
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("quickattack");
    harness.orchestrator.onTileClick(target);
    expect(harness.submitted).toHaveLength(0);
    const retreat = harness.highlights.at(-1);
    expect(retreat?.kind).toBe("retreat");
    const retreatTile = retreat?.tiles[0];
    expect(retreatTile).toBeDefined();
    if (retreatTile) {
      harness.orchestrator.onTileClick(retreatTile);
    }
    expect(harness.submitted).toHaveLength(1);
    expect(harness.submitted[0]).toMatchObject({
      kind: ActionKind.UseMove,
      retreatPosition: retreatTile,
    });
  });

  it("Hit&Run asks for no retreat when the forecast announces no effect", () => {
    const target = { x: 4, y: 3 };
    const voltSwitch = {
      id: "volt-switch",
      pp: 15,
      category: Category.Special,
      power: 70,
      targeting: {
        kind: TargetingKind.HitAndRun,
        hitRange: { min: 1, max: 2 },
        retreatRange: { min: 1, max: 4 },
      },
      effects: [{ kind: EffectKind.Damage }],
    } as unknown as MoveDefinition;
    const damage = { min: 0, max: 0, likely: 0, effectiveness: 0 };
    const harness = setup([useMoveAction("volt-switch", target)], voltSwitch, {
      engineOverrides: {
        previewMove: () => ({
          damage,
          isStoppedByAbility: false,
          isStoppedByDefense: false,
          survivalGuard: null,
        }),
        isStatusMoveIdleOn: () => false,
      },
    });
    harness.state.pokemon.set("foe", { ...activePokemon(), id: "foe", position: target });
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("volt-switch");
    harness.orchestrator.onTileClick(target);
    expect(harness.submitted).toHaveLength(1);
  });

  it("Escape from the retreat picker returns to target selection (Hit&Run)", () => {
    const target = { x: 4, y: 3 };
    const hitAndRun = {
      id: "quickattack",
      pp: 15,
      targeting: {
        kind: TargetingKind.HitAndRun,
        hitRange: { min: 1, max: 1 },
        retreatRange: { min: 1, max: 2 },
      },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("quickattack", target)], hitAndRun);
    harness.state.pokemon.set("foe", { ...activePokemon(), id: "foe", position: target });
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("quickattack");
    harness.orchestrator.onTileClick(target);
    harness.orchestrator.onEscape();
    harness.orchestrator.onTileClick(target);
    expect(harness.submitted).toHaveLength(0);
    expect(harness.highlights.at(-1)?.kind).toBe("retreat");
  });
});

/*
 * `onEscape` doit dire s'il a VRAIMENT annulé quelque chose (plan 187) : c'est ce booléen qui permet
 * à l'app de distinguer « j'ai reculé d'un cran » de « il n'y avait nulle part où reculer », le
 * second cas étant celui où `Échap` ouvre le menu de combat.
 *
 * Le risque que ces tests couvrent : `Échap` est la sortie de TOUT le flux d'attaque, et un `false`
 * rendu par erreur depuis une phase profonde ouvrirait le menu au lieu de reculer.
 */
describe("BattleOrchestrator.onEscape — a-t-il annulé quelque chose ?", () => {
  it("renvoie false au menu d'actions racine : il n'y a rien à annuler", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })]);
    harness.orchestrator.start();
    expect(harness.orchestrator.onEscape()).toBe(false);
  });

  it("renvoie true depuis la liste d'attaques, et redescend au menu d'actions", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })]);
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    expect(harness.orchestrator.onEscape()).toBe(true);
    // Revenu à la racine, la fois suivante n'a donc plus rien à annuler.
    expect(harness.orchestrator.onEscape()).toBe(false);
  });

  it("renvoie true depuis le choix de cible", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })]);
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    expect(harness.orchestrator.onEscape()).toBe(true);
  });

  it("renvoie true depuis la confirmation d'attaque", () => {
    const target: Position = { x: 4, y: 3 };
    const tackle = {
      id: "tackle",
      pp: 35,
      targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
      effects: [],
    } as unknown as MoveDefinition;
    const harness = setup([useMoveAction("tackle", target)], tackle, { confirmAttack: true });
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    harness.orchestrator.onTileClick(target);
    expect(harness.orchestrator.onEscape()).toBe(true);
  });

  it("renvoie true depuis le choix de destination de déplacement", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })]);
    harness.orchestrator.start();
    harness.lastActionMenu().onMove();
    expect(harness.orchestrator.onEscape()).toBe(true);
  });

  /*
   * La phase la plus à risque des six, et celle que la revue de code a eu raison de réclamer : c'est
   * la seule où DEUX annulations s'empilent côté app (`combat.cancelDirectionPicker()` d'abord, puis
   * `onEscape()`). Si l'orchestrateur y renvoyait `false`, le sélecteur d'orientation se refermerait
   * et le menu de combat s'ouvrirait par-dessus.
   */
  it("renvoie true depuis le sélecteur d'orientation ouvert par Attendre", () => {
    const harness = setup([]);
    harness.orchestrator.start();
    harness.orchestrator.onConfirmKey();
    expect(harness.pickerCallbacks).not.toBeNull();
    expect(harness.orchestrator.onEscape()).toBe(true);
    // Et on est bien redescendu au menu d'actions : le suivant n'a plus rien à annuler.
    expect(harness.orchestrator.onEscape()).toBe(false);
  });
});

describe("damage preview formatters", () => {
  it("collapses an equal range and joins a spread", () => {
    expect(formatDamageRange(12, 12)).toBe("12");
    expect(formatDamageRange(8, 12)).toBe("8-12");
  });

  it("formats the facing modifier suffix", () => {
    expect(formatFacingSuffix(1.25)).toBe(" (+25%)");
    expect(formatFacingSuffix(0.75)).toBe(" (-25%)");
    expect(formatFacingSuffix(1)).toBe("");
  });
});

describe("inputContext (plan 184)", () => {
  const tackle = {
    id: "tackle",
    pp: 35,
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [],
  } as unknown as MoveDefinition;

  it("is locked before the first turn is handed over", () => {
    const harness = setup([], undefined, { humanPlayerIds: ["player-1"] });
    expect(harness.orchestrator.inputContext()).toBe("locked");
  });

  it("is animating until the first turn is handed over", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })], tackle);
    expect(harness.orchestrator.isAnimating()).toBe(true);

    harness.orchestrator.start();

    expect(harness.orchestrator.isAnimating()).toBe(false);
  });

  it("is spectating when no seat is played at this screen", () => {
    const harness = setup([], undefined, { humanPlayerIds: [] });
    expect(harness.orchestrator.inputContext()).toBe("spectating");
  });

  it("is menu on the action menu and on the attack submenu", () => {
    const harness = setup([useMoveAction("tackle", { x: 4, y: 3 })], tackle);
    harness.orchestrator.start();
    expect(harness.orchestrator.inputContext()).toBe("menu");

    harness.lastActionMenu().onAttack();
    expect(harness.orchestrator.inputContext()).toBe("menu");
  });

  it("is board on every phase that designates a tile", () => {
    const target = { x: 4, y: 3 };
    const harness = setup([moveAction({ x: 5, y: 4 }), useMoveAction("tackle", target)], tackle);
    harness.orchestrator.start();

    harness.lastActionMenu().onMove();
    expect(harness.orchestrator.inputContext()).toBe("board");

    harness.orchestrator.onEscape();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");
    expect(harness.orchestrator.inputContext()).toBe("board");
  });

  it("is board while choosing the end-of-turn facing", () => {
    const harness = setup([]);
    harness.orchestrator.start();
    harness.orchestrator.onConfirmKey();
    expect(harness.orchestrator.inputContext()).toBe("board");
  });

  it("notifies only when the context actually changes, not on every phase change", () => {
    const target = { x: 4, y: 3 };
    const harness = setup([useMoveAction("tackle", target)], tackle, {
      humanPlayerIds: ["player-1"],
    });
    const seen: string[] = [];
    harness.orchestrator.onInputContextChanged = (context) => seen.push(context);

    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    harness.lastSubmenu().onSelect("tackle");

    expect(seen).toEqual(["menu", "board"]);
  });

  it("notifies spectating at the start of a battle with no local player, without any phase change", async () => {
    const harness = setup([], undefined, { humanPlayerIds: [] });
    const seen: string[] = [];
    harness.orchestrator.onInputContextChanged = (context) => seen.push(context);
    let calls = 0;
    harness.orchestrator.onTurnReady = () => {
      calls += 1;
      return calls <= 2 ? [] : "pending";
    };

    harness.orchestrator.start();
    await vi.waitFor(() => expect(calls).toBe(3));

    expect(seen[0]).toBe("spectating");
  });

  it("switches from locked to spectating when the last local Pokemon falls", async () => {
    const harness = setup([], undefined, { humanPlayerIds: ["player-1"] });
    const seen: string[] = [];
    const duringTurns: string[] = [];
    harness.orchestrator.onInputContextChanged = (context) => seen.push(context);
    let calls = 0;
    harness.orchestrator.onTurnReady = () => {
      calls += 1;
      duringTurns.push(harness.orchestrator.inputContext());
      if (calls === 2) {
        const local = harness.state.pokemon.get(ACTIVE_ID);
        if (local) {
          local.currentHp = 0;
        }
      }
      return calls <= 2 ? [] : "pending";
    };

    harness.orchestrator.start();
    await vi.waitFor(() => expect(calls).toBe(3));

    expect(duringTurns.slice(0, 2)).toEqual(["locked", "locked"]);
    expect(seen).toContain("spectating");
    expect(seen).not.toContain("locked");
  });

  it("stays locked while animating when a local Pokemon is still standing", async () => {
    const harness = setup([], undefined, { humanPlayerIds: ["player-1"] });
    const seen: string[] = [];
    harness.orchestrator.onInputContextChanged = (context) => seen.push(context);
    let calls = 0;
    harness.orchestrator.onTurnReady = () => {
      calls += 1;
      return calls <= 2 ? [] : "pending";
    };

    harness.orchestrator.start();
    await vi.waitFor(() => expect(calls).toBe(3));

    expect(seen).not.toContain("spectating");
  });

  it("is spectating while waiting for a remote seat once no local Pokemon is in play", () => {
    const harness = setup([], undefined, { humanPlayerIds: [], localPlayerIds: ["player-2"] });
    harness.orchestrator.onTurnReady = () => "pending";

    harness.orchestrator.start();

    expect(harness.orchestrator.inputContext()).toBe("spectating");
  });
});

const REMOTE = { seat: 2, playerId: "player-1" };
const LOCAL_POKEMON_ID = "p2-local";

function endTurnAction(direction: Direction = Direction.South): Action {
  return { kind: ActionKind.EndTurn, pokemonId: ACTIVE_ID, direction };
}

function remoteHarness(options?: {
  engineRefuses?: boolean;
  forfeitRefused?: boolean;
  /** Ce que le moteur juge encore légal pour l'acteur courant — le distant, ici. */
  legalActions?: Action[];
  engineOverrides?: Record<string, unknown>;
}): Harness {
  const harness = setup(options?.legalActions ?? [endTurnAction()], undefined, {
    humanPlayerIds: ["player-1"],
    localPlayerIds: ["player-2"],
    ...(options?.engineRefuses === undefined ? {} : { engineRefuses: options.engineRefuses }),
    ...(options?.forfeitRefused === undefined ? {} : { forfeitRefused: options.forfeitRefused }),
    ...(options?.engineOverrides === undefined ? {} : { engineOverrides: options.engineOverrides }),
  });
  harness.state.pokemon.set(LOCAL_POKEMON_ID, {
    ...activePokemon(),
    id: LOCAL_POKEMON_ID,
    playerId: "player-2",
    position: { x: 0, y: 0 },
  });
  harness.orchestrator.onTurnReady = () => "pending";
  harness.orchestrator.start();
  return harness;
}

describe("BattleOrchestrator — tour distant", () => {
  it("n'ouvre pas le menu d'actions au tour d'un joueur distant", () => {
    const harness = remoteHarness();

    expect(harness.actionMenuShownCount).toBe(0);
    expect(harness.orchestrator.inputContext()).toBe("watching");
  });

  it("laisse regarder pendant le tour distant, au lieu de tout verrouiller", () => {
    const harness = remoteHarness();

    expect(harness.orchestrator.inputContext()).not.toBe("locked");
  });

  it("ouvre le menu quand le joueur actif est local", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-1"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();

    expect(harness.actionMenuShownCount).toBeGreaterThan(0);
  });

  it("applique une action distante légale", () => {
    const harness = remoteHarness();

    const applied = harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });

    expect(applied).toBe("applied");
    expect(harness.submitted).toEqual([endTurnAction()]);
    expect(harness.rejections).toEqual([]);
  });

  it("prépare la capacité appelée (Métronome) avant de juger la case visée", () => {
    const metronome: Action = {
      kind: ActionKind.UseMove,
      pokemonId: ACTIVE_ID,
      moveId: "metronome",
      targetPosition: { x: 6, y: 4 },
    };
    const legalActions: Action[] = [endTurnAction()];
    const harness = remoteHarness({
      legalActions,
      engineOverrides: {
        prepareReceivedAction: (action: Action) => legalActions.push(action),
      },
    });

    const applied = harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: metronome,
    });

    expect(applied).toBe("applied");
    expect(harness.submitted).toEqual([metronome]);
  });

  /*
   * Né de la première partie en ligne réelle, le 2026-09-16 : le pair distant ne voyait rien de la
   * portée de déplacement de celui qui joue. Rien ne réplique les surbrillances, et la phase
   * `waiting_remote` était en plus exclue des phases où le survol peint une portée — le pair ne
   * pouvait donc même pas aller la chercher. Corrigé localement, sans toucher au protocole.
   */
  it("peint la portée du Pokemon distant quand on le survole pendant son tour", () => {
    // Pour celui qui JOUE, les cases viennent des actions encore légales, pas de la prévision : on
    // montre « où peut-il aller MAINTENANT », déplacement déjà consommé compris.
    const destination: Position = { x: 5, y: 4 };
    const harness = remoteHarness({ legalActions: [endTurnAction(), moveAction(destination)] });

    harness.orchestrator.onTileHover(ACTIVE_POSITION);

    expect(harness.highlights.at(-1)).toEqual({ kind: "enemy", tiles: [destination] });
  });

  it("ne peint rien au Pokemon distant qui a déjà consommé son déplacement", () => {
    // Le moteur ne lui laisse plus d'action Move : lui peindre une portée serait annoncer à
    // l'adversaire un déplacement qui ne peut plus arriver.
    const harness = remoteHarness({ legalActions: [endTurnAction()] });

    harness.orchestrator.onTileHover(ACTIVE_POSITION);

    expect(harness.highlights.at(-1)).toEqual({ kind: "enemy", tiles: [] });
  });

  it("éteint la portée survolée dès que l'action distante s'anime", () => {
    const harness = remoteHarness();
    harness.orchestrator.onTileHover(ACTIVE_POSITION);

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });

    // Sans ça les cases resteraient peintes par-dessus l'animation du déplacement : aucun événement
    // de survol ne vient les éteindre, c'est une transition de phase.
    expect(harness.highlights.at(-1)).toEqual({ kind: "enemy", tiles: [] });
  });

  /*
   * Le garde-fou du hot-seat, demandé en revue. La garde a changé de SENS — elle portait sur celui
   * qui AGIT, elle porte maintenant sur celui qui REGARDE. En hot-seat les deux coïncident, donc
   * rien ne doit bouger ; mais si `viewerPlayerId()` dérive un jour pour une autre raison, c'est ici
   * que ça se verra, et pas en partie réelle.
   */
  it("peint toujours la portée du camp d'en face en hot-seat", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1", "player-2"],
      localPlayerIds: ["player-1", "player-2"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();
    // L'état simulé ne porte que l'actif : on ajoute l'adversaire à survoler, sur une case libre.
    const opponentPosition: Position = { x: 6, y: 6 };
    harness.state.pokemon.set("p2-bulbasaur", {
      ...activePokemon(),
      id: "p2-bulbasaur",
      playerId: "player-2",
      position: opponentPosition,
    });

    harness.orchestrator.onTileHover(opponentPosition);

    expect(harness.highlights.at(-1)).toEqual({ kind: "enemy", tiles: REACHABLE_TILES });
  });

  it("peint la portée d'un adversaire survolé pendant l'aperçu d'une Méga-Évolution", () => {
    const offer = { definitionId: "charizard-mega-y", blockedBy: null, isFatal: false };
    const harness = setup([endTurnAction()], undefined, {
      engineOverrides: { megaOfferOf: () => offer },
    });
    const active = harness.state.pokemon.get(ACTIVE_ID);
    if (!active) {
      throw new Error("no active mon");
    }
    const { baseStats, combatStats } = active;
    active.battleForms = [
      { definitionId: offer.definitionId, baseStats, combatStats, weight: 1, abilityId: "drought" },
    ];
    const opponentPosition: Position = { x: 6, y: 6 };
    harness.state.pokemon.set("p2-bulbasaur", {
      ...activePokemon(),
      id: "p2-bulbasaur",
      playerId: "player-2",
      position: opponentPosition,
    });
    harness.orchestrator.start();
    harness.lastActionMenu().mega?.onSelect();

    harness.orchestrator.onTileHover(opponentPosition);

    expect(harness.highlights.at(-1)).toEqual({ kind: "enemy", tiles: REACHABLE_TILES });
  });

  it("ne peint jamais la portée de son PROPRE Pokemon actif", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-1"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();

    harness.orchestrator.onTileHover(ACTIVE_POSITION);

    // Ses cases sont déjà l'affaire de `setHighlights("move", …)` — les repeindre en « ennemi »
    // dirait au joueur que son propre Pokemon le menace.
    expect(harness.highlights.some((h) => h.kind === "enemy" && h.tiles.length > 0)).toBe(false);
  });

  it("ne rediffuse jamais une action distante", () => {
    const harness = remoteHarness();

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });

    expect(harness.localActions).toEqual([]);
  });

  it("garde un index en avance au lieu de le refuser (plan 209)", () => {
    const harness = remoteHarness();

    const applied = harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 7,
      action: endTurnAction(),
    });

    // Pas encore appliquée — il manque les actions 0 à 6 — mais AUCUN refus : l'émetteur est
    // honnête, c'est le maillage qui n'ordonne pas entre ses canaux. Et le verdict le DIT.
    expect(applied).toBe("kept");
    expect(harness.submitted).toEqual([]);
    expect(harness.rejections).toEqual([]);
  });

  it("refuse un index en retard, en disant lequel", async () => {
    const harness = remoteHarness();
    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });
    // L'animation doit retomber, sinon la suivante serait gardée « hors de notre attente » et
    // jamais jugée — c'est l'autre porte du tampon.
    for (let hop = 0; hop < 20; hop += 1) {
      await Promise.resolve();
    }

    // Le journal est maintenant à 1 : une AUTRE action 0 est un vrai décalage.
    const applied = harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(Direction.West),
    });

    expect(applied).toBe("rejected");
    expect(harness.rejections[0]?.cause).toEqual({
      kind: "desynced_index",
      expected: 1,
      received: 0,
    });
  });

  it("refuse une action pour un camp qui n'est pas celui qui joue", () => {
    const harness = remoteHarness();

    harness.orchestrator.submitRemoteAction({
      seat: 3,
      playerId: "player-9",
      actionIndex: 0,
      action: endTurnAction(),
    });

    expect(harness.rejections[0]?.cause).toEqual({ kind: "not_this_seat" });
  });

  it("refuse une action absente des actions légales", () => {
    const harness = remoteHarness();

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: { kind: ActionKind.UndoMove, pokemonId: ACTIVE_ID },
    });

    expect(harness.rejections[0]?.cause).toEqual({ kind: "not_legal" });
  });

  it("refuse une action que le moteur rejette malgré tout, avec sa cause", () => {
    const harness = remoteHarness({ engineRefuses: true });

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });

    expect(harness.rejections[0]?.cause).toEqual({
      kind: "engine_refused",
      error: ActionError.InvalidAction,
    });
  });

  it("compte les refus par place, jusqu'au troisième qui élimine", () => {
    const harness = remoteHarness();

    // Refus par `not_this_seat`, et plus par un index décalé : depuis le plan 209, un index EN
    // AVANCE est gardé au lieu d'être refusé, donc il ne fait plus monter le barème.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      harness.orchestrator.submitRemoteAction({
        ...REMOTE,
        playerId: "player-2",
        actionIndex: 0,
        action: endTurnAction(),
      });
    }

    expect(harness.rejections.map((rejection) => rejection.strike)).toEqual([1, 2, 3]);
    expect(harness.rejections.map((rejection) => rejection.limit)).toEqual([3, 3, 3]);
    expect(harness.rejections.map((rejection) => rejection.seat)).toEqual([2, 2, 2]);
  });

  it("compte séparément les refus de deux camps distincts", () => {
    const harness = remoteHarness();

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      playerId: "player-2",
      actionIndex: 0,
      action: endTurnAction(),
    });
    harness.orchestrator.submitRemoteAction({
      seat: 3,
      playerId: "player-2",
      actionIndex: 0,
      action: endTurnAction(),
    });

    expect(harness.rejections.map((rejection) => rejection.strike)).toEqual([1, 1]);
  });

  it("remet le compteur à zéro dès qu'une action passe", async () => {
    const harness = remoteHarness();
    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      playerId: "player-2",
      actionIndex: 0,
      action: endTurnAction(),
    });

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });
    for (let hop = 0; hop < 20; hop += 1) {
      await Promise.resolve();
    }
    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      playerId: "player-2",
      actionIndex: 1,
      action: endTurnAction(),
    });

    expect(harness.rejections.map((rejection) => rejection.strike)).toEqual([1, 1]);
  });
});

describe("BattleOrchestrator — diffusion des actions locales", () => {
  it("annonce l'action du joueur local avec son index", () => {
    const destination = { x: 5, y: 4 };
    const harness = setup([moveAction(destination)], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-1"],
    });
    harness.orchestrator.start();
    harness.lastActionMenu().onMove();

    harness.orchestrator.onTileClick(destination);

    expect(harness.localActions.map((entry) => entry.actionIndex)).toEqual([0]);
    expect(harness.localActions[0]?.action.kind).toBe(ActionKind.Move);
  });

  it("dit aux pairs quel Pokémon Mimique a copié", () => {
    const destination = { x: 5, y: 4 };
    const harness = setup([moveAction(destination)], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-1"],
      engineOverrides: {
        withCopiedMon: (action: Action) => ({ ...action, copiedMonId: "foe" }),
      },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().onMove();

    harness.orchestrator.onTileClick(destination);

    expect(harness.localActions[0]?.action).toMatchObject({ copiedMonId: "foe" });
    expect(harness.submitted[0]).toMatchObject({ copiedMonId: "foe" });
  });

  it("n'annonce rien quand l'IA a joué elle-même", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: [],
      localPlayerIds: [],
    });
    let aiTurns = 0;
    harness.orchestrator.onTurnReady = () => {
      aiTurns += 1;
      return aiTurns === 1 ? [] : false;
    };
    harness.orchestrator.start();

    expect(aiTurns).toBeGreaterThan(0);
    expect(harness.localActions).toEqual([]);
  });
});

describe("BattleOrchestrator — à qui est le tour", () => {
  it("dit « à vous » quand une seule place est locale", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-1"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();

    expect(harness.turnInfos.at(-1)?.owner).toBe("you");
  });

  it("nomme le camp en hot-seat, où les deux places sont locales", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1", "player-2"],
      localPlayerIds: ["player-1", "player-2"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();

    expect(harness.turnInfos.at(-1)?.owner).toBe("player");
  });

  it("nomme le camp distant en ligne", () => {
    const harness = remoteHarness();

    expect(harness.turnInfos.at(-1)?.owner).toBe("player");
  });

  it("dit « IA » pour une place tenue par l'ordinateur", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-2"],
      localPlayerIds: ["player-2"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();

    expect(harness.turnInfos.at(-1)?.owner).toBe("ai");
  });
});

describe("BattleOrchestrator — le forfait passe par la file d'animation", () => {
  it("joue les événements du forfait, au lieu de les perdre", () => {
    const harness = remoteHarness();

    const applied = harness.orchestrator.applyForfeit("player-1");

    expect(applied).toBe(true);
    expect(harness.forfeited).toEqual(["player-1"]);
    expect(harness.reportedEvents.some((event) => event.type === "battle_ended")).toBe(true);
  });

  it("reste sans effet quand le moteur refuse", () => {
    const harness = remoteHarness({ forfeitRefused: true });

    expect(harness.orchestrator.applyForfeit("player-1")).toBe(false);
    expect(harness.reportedEvents).toEqual([]);
  });
});

describe("BattleOrchestrator — la partie ARRÊTÉE sans conclure (2026-09-15)", () => {
  it("annonce un verdict d'interruption, sans vainqueur et sans match nul", () => {
    const harness = remoteHarness();

    expect(harness.orchestrator.interruptBattle()).toBe(true);

    expect(harness.verdicts).toEqual([{ winnerId: null, kind: BattleOutcomeKind.Interrupted }]);
    expect(harness.orchestrator.isBattleOver()).toBe(true);
  });

  it("ne demande RIEN au moteur — c'est justement lui qu'on ne croit plus", () => {
    const harness = remoteHarness();

    harness.orchestrator.interruptBattle();

    // Ni forfait, ni `battle_ended` : l'état de jeu a cessé d'être digne de confiance, lui faire
    // prononcer un résultat de plus n'aurait aucun sens.
    expect(harness.forfeited).toEqual([]);
    expect(harness.reportedEvents.some((event) => event.type === "battle_ended")).toBe(false);
  });

  /*
   * 🔴 Défaut trouvé en relisant le chemin de fermeture, avant tout test : TOUT ce qui referme une
   * partie était accroché à l'événement `BattleEnded` du moteur — fin de télémétrie, effacement de
   * la sauvegarde de reprise, libération du salon en ligne. L'interruption ne passant pas par le
   * moteur, elle affichait son verdict et ne refermait rien.
   */
  it("referme bien la partie, alors qu'elle ne passe pas par le moteur", () => {
    const harness = remoteHarness();

    harness.orchestrator.interruptBattle();

    expect(harness.interruptionClosures()).toBe(1);
  });

  it("ne prononce rien sur une partie déjà finie, et ne la referme pas deux fois", () => {
    const harness = remoteHarness();
    harness.orchestrator.interruptBattle();

    expect(harness.orchestrator.interruptBattle()).toBe(false);
    expect(harness.verdicts).toHaveLength(1);
    expect(harness.interruptionClosures()).toBe(1);
  });
});

describe("BattleOrchestrator — un combat abandonné", () => {
  it("donne la victoire à l'adversaire une seule fois, sans rien demander au moteur", () => {
    const harness = remoteHarness();

    expect(harness.orchestrator.abandonBattle("player-2")).toBe(true);
    expect(harness.orchestrator.abandonBattle("player-2")).toBe(false);

    expect(harness.verdicts).toEqual([{ winnerId: "player-2", kind: BattleOutcomeKind.Decided }]);
    expect(harness.forfeited).toEqual([]);
    expect(harness.interruptionClosures()).toBe(0);
  });

  it("ne prononce pas un second verdict quand le dernier K.O. finissait de se jouer", async () => {
    vi.useFakeTimers();
    const staging = stageEvents([
      moveStarted(),
      damageDealt(TARGET_ID),
      { type: BattleEventType.BattleEnded, winnerId: "player-1" },
    ]);
    staging.harness.orchestrator.abandonBattle("player-2");
    staging.impact.resolve();
    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();

    expect(staging.harness.verdicts).toEqual([
      { winnerId: "player-2", kind: BattleOutcomeKind.Decided },
    ]);
  });

  it("ne lance plus ni effet ni repère de son une fois quitté en plein élan", async () => {
    vi.useFakeTimers();
    const playMoveEffect = vi.fn(() => SETTLED_MOVE_EFFECT);
    const staging = stageEvents([moveStarted("flamethrower"), damageDealt(TARGET_ID)], {
      move: gameMove("flamethrower"),
      board: { playMoveEffect },
    });
    staging.harness.orchestrator.abandonBattle("player-2");
    const cuesBefore = staging.cues.length;
    staging.impact.resolve();
    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();

    expect(playMoveEffect).not.toHaveBeenCalled();
    expect(staging.cues).toHaveLength(cuesBefore);
  });
});

describe("BattleOrchestrator — une action distante hors de notre attente est gardée", () => {
  it("ne la refuse pas, et ne compte aucun refus", () => {
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-1"],
    });
    harness.orchestrator.onTurnReady = () => false;
    harness.orchestrator.start();

    const applied = harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });

    expect(applied).toBe("kept");
    expect(harness.rejections).toEqual([]);
    expect(harness.submitted).toEqual([]);
  });

  it("la joue dès que l'attente commence", () => {
    let remote = false;
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1"],
      localPlayerIds: ["player-2"],
    });
    harness.orchestrator.onTurnReady = () => (remote ? "pending" : false);
    harness.orchestrator.start();

    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 0,
      action: endTurnAction(),
    });
    expect(harness.submitted).toEqual([]);

    remote = true;
    harness.orchestrator.onBoardConfirm(ACTIVE_POSITION);

    expect(harness.rejections).toEqual([]);
  });
});

describe("BattleOrchestrator — le désordre de livraison n'accuse personne (plan 209, Lot C1)", () => {
  /** Laisse la file d'animation retomber entre deux actions appliquées. */
  async function settle(): Promise<void> {
    for (let hop = 0; hop < 80; hop += 1) {
      await Promise.resolve();
    }
  }

  it("applique 0, 1, 2 quand elles arrivent 2, 0, 1 — sans un seul refus", async () => {
    const harness = remoteHarness();

    // L'ordre d'arrivée d'un maillage à trois camps : rien n'ordonne entre deux canaux.
    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 2, action: endTurnAction() });
    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 0, action: endTurnAction() });
    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 1, action: endTurnAction() });
    await settle();

    expect(harness.submitted).toHaveLength(3);
    expect(harness.rejections).toEqual([]);
  });

  it("garde l'action en avance tant que celle qui manque n'est pas arrivée", async () => {
    const harness = remoteHarness();

    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 1, action: endTurnAction() });
    await settle();

    // Elle attend son tour : ni appliquée, ni refusée.
    expect(harness.submitted).toEqual([]);
    expect(harness.rejections).toEqual([]);

    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 0, action: endTurnAction() });
    await settle();

    expect(harness.submitted).toHaveLength(2);
    expect(harness.rejections).toEqual([]);
  });

  it("ne garde pas pour toujours une action que le journal a dépassée", async () => {
    const harness = remoteHarness();

    // Une action très en avance, que personne ne réclamera jamais.
    harness.orchestrator.submitRemoteAction({
      ...REMOTE,
      actionIndex: 900,
      action: endTurnAction(),
    });
    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 0, action: endTurnAction() });
    await settle();

    // La 900 n'a pas bloqué la 0, et n'a toujours accusé personne.
    expect(harness.submitted).toHaveLength(1);
    expect(harness.rejections).toEqual([]);
  });

  it("tient un flot d'actions en avance sans accuser personne", async () => {
    const harness = remoteHarness();

    for (let index = 200; index > 0; index -= 1) {
      harness.orchestrator.submitRemoteAction({
        ...REMOTE,
        actionIndex: index,
        action: endTurnAction(),
      });
    }
    await settle();

    expect(harness.rejections).toEqual([]);

    // Le plafond a jeté des actions lointaines, mais celle qu'on attend passe toujours.
    harness.orchestrator.submitRemoteAction({ ...REMOTE, actionIndex: 0, action: endTurnAction() });
    await settle();

    expect(harness.submitted.length).toBeGreaterThan(0);
    expect(harness.rejections).toEqual([]);
  });
});

describe("BattleOrchestrator — chronomètre de tour (plan 202)", () => {
  const TURN_MS = 60_000;

  function clockHarness(options?: { localPlayerIds?: readonly string[] }) {
    const clock = createFakeTurnClock(TURN_MS);
    const harness = setup([endTurnAction()], undefined, {
      humanPlayerIds: ["player-1"],
      ...(options?.localPlayerIds === undefined ? {} : { localPlayerIds: options.localPlayerIds }),
      turnClock: clock.deps,
    });
    harness.orchestrator.start();
    return { clock, harness };
  }

  it("n'arme aucun minuteur quand le chrono est absent", () => {
    const harness = setup([endTurnAction()], undefined, { humanPlayerIds: ["player-1"] });
    harness.orchestrator.start();

    expect(harness.turnClockViews).toEqual([]);
  });

  it("publie le temps restant qui décroît pendant le tour", () => {
    const { clock, harness } = clockHarness();

    clock.advance(1_000);

    const last = harness.turnClockViews.at(-1);
    expect(last).not.toBeNull();
    expect(last?.durationMs).toBe(TURN_MS);
    expect(last?.remainingMs).toBe(TURN_MS - 1_000);
    expect(last?.owner).toBe("you");
  });

  it("soumet EndTurn avec l'orientation courante à l'expiration", () => {
    const { clock, harness } = clockHarness();

    clock.advance(TURN_MS);

    expect(harness.submitted).toEqual([
      { kind: ActionKind.EndTurn, pokemonId: ACTIVE_ID, direction: Direction.South },
    ]);
  });

  it("soumet aussi pendant qu'une case se choisit : le joueur est là, il ne doit pas passer pour parti", () => {
    const clock = createFakeTurnClock(TURN_MS);
    const harness = setup([endTurnAction(), moveAction({ x: 3, y: 4 })], undefined, {
      humanPlayerIds: ["player-1"],
      turnClock: clock.deps,
    });
    harness.orchestrator.start();
    harness.lastActionMenu().onMove();

    clock.advance(TURN_MS);

    expect(harness.submitted).toEqual([endTurnAction()]);
  });

  it("diffuse le dépassement comme une action locale ordinaire", () => {
    const { clock, harness } = clockHarness();

    clock.advance(TURN_MS);

    expect(harness.localActions).toEqual([
      {
        action: { kind: ActionKind.EndTurn, pokemonId: ACTIVE_ID, direction: Direction.South },
        actionIndex: 0,
      },
    ]);
  });

  it("soumet immédiatement quand le minuteur se réveille après l'échéance", () => {
    const { clock, harness } = clockHarness();

    clock.wakeLate(TURN_MS + 30_000);

    expect(harness.submitted).toHaveLength(1);
  });

  it("ne soumet jamais le dépassement d'une place distante", () => {
    const { clock, harness } = clockHarness({ localPlayerIds: ["player-2"] });

    clock.advance(TURN_MS + 10_000);

    expect(harness.submitted).toEqual([]);
    expect(harness.turnClockViews.at(-1)).toBeNull();
  });

  async function playWaitAction(harness: Harness): Promise<void> {
    harness.lastActionMenu().onWait();
    harness.pickerCallbacks?.onConfirm(Direction.South);
    for (let hop = 0; hop < 20; hop += 1) {
      await Promise.resolve();
    }
  }

  it("ne rejoue pas la fenêtre tant que le tour n'a pas changé", async () => {
    const { clock, harness } = clockHarness();
    clock.advance(20_000);

    await playWaitAction(harness);
    clock.advance(1_000);

    expect(harness.turnClockViews.at(-1)?.remainingMs).toBeLessThanOrEqual(TURN_MS - 20_000);
  });

  it("ouvre une fenêtre neuve quand le tour change", async () => {
    const { clock, harness } = clockHarness();
    clock.advance(30_000);

    harness.state.actionCounter = (harness.state.actionCounter ?? 0) + 1;
    await playWaitAction(harness);

    expect(harness.turnClockViews.at(-1)?.remainingMs).toBe(TURN_MS);
  });

  it("fige le compte à rebours pendant qu'une action se résout", async () => {
    const { clock, harness } = clockHarness();
    clock.advance(10_000);

    harness.lastActionMenu().onWait();
    harness.pickerCallbacks?.onConfirm(Direction.South);
    clock.advance(5_000);

    expect(harness.turnClockViews.at(-1)?.remainingMs).toBe(TURN_MS - 10_000);
  });

  it("éteint le compteur à la fin du combat", async () => {
    const { clock, harness } = clockHarness();
    clock.advance(1_000);

    harness.orchestrator.applyForfeit("player-1");
    for (let hop = 0; hop < 20; hop += 1) {
      await Promise.resolve();
    }

    expect(harness.turnClockViews.at(-1)).toBeNull();
  });

  it("éteint le compteur au démontage", () => {
    const { clock, harness } = clockHarness();
    clock.advance(1_000);

    harness.orchestrator.dispose();

    expect(harness.turnClockViews.at(-1)).toBeNull();
    expect(clock.isArmed()).toBe(false);
  });
});

const TARGET_ID = "p2-bulbizarre";
const SECOND_TARGET_ID = "p2-carapuce";

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
}

function deferred(): Deferred {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

const moveStarted = (moveId = "tackle"): BattleEvent => ({
  type: BattleEventType.MoveStarted,
  attackerId: ACTIVE_ID,
  moveId,
  direction: Direction.North,
  targetPosition: { x: 0, y: 0 },
  affectedTiles: [],
});

const damageDealt = (
  targetId: string,
  effectiveness = 1,
  extra: { recoil?: boolean; drainedBy?: string } = {},
): BattleEvent => ({
  type: BattleEventType.DamageDealt,
  targetId,
  amount: 5,
  effectiveness,
  ...extra,
});

interface StagingHarness {
  log: string[];
  cues: PresentationCue[];
  holds: { pokemonId: string; durationMs: number }[];
  impact: Deferred;
  done: Deferred;
  playAttack: ReturnType<typeof vi.fn>;
  harness: Harness;
}

function stageEvents(
  events: readonly BattleEvent[],
  options: {
    move?: MoveDefinition;
    board?: Partial<BoardView>;
    engineOverrides?: Record<string, unknown>;
    humanPlayerIds?: readonly string[];
    localPlayerIds?: readonly string[];
    presentationSettled?: BattleOrchestratorConfig["presentationSettled"];
  } = {},
): StagingHarness {
  const log: string[] = [];
  const cues: PresentationCue[] = [];
  const holds: { pokemonId: string; durationMs: number }[] = [];
  const impact = deferred();
  const done = deferred();
  const playAttack = vi.fn(() => ({ impact: impact.promise, done: done.promise }));
  void impact.promise.then(() => log.push("impact"));
  void done.promise.then(() => log.push("done"));
  const destination = { x: 5, y: 4 };
  const { move, board, ...passthrough } = options;
  const harness = setup([moveAction(destination)], move, {
    submittedEvents: events,
    onPresentationCue: (cue) => cues.push(cue),
    ...passthrough,
    board: {
      playAttack,
      flashDamage: (id) => log.push(`flashDamage:${id}`),
      updateHp: (id) => log.push(`updateHp:${id}`),
      impactGlide: (id) => {
        log.push(`impactGlide:${id}`);
        return Promise.resolve();
      },
      moveAlongPath: (id, _path, options) => {
        log.push(options?.keepPose ? `moveAlongPath:${id}:keepPose` : `moveAlongPath:${id}`);
        return Promise.resolve();
      },
      holdFrame: (pokemonId, durationMs) => holds.push({ pokemonId, durationMs }),
      flashWhite: (id) => log.push(`flashWhite:${id}`),
      ...board,
    },
  });
  for (const [id, position] of [
    [TARGET_ID, { x: 4, y: 3 }],
    [SECOND_TARGET_ID, { x: 3, y: 3 }],
  ] as const) {
    harness.state.pokemon.set(id, {
      ...activePokemon(),
      id,
      playerId: "player-2",
      position,
    } as PokemonInstance);
  }
  harness.orchestrator.start();
  harness.lastActionMenu().onMove();
  log.length = 0;
  harness.orchestrator.onTileClick(destination);
  return { log, cues, holds, impact, done, playAttack, harness };
}

async function playWholeAttack(events: readonly BattleEvent[]): Promise<StagingHarness> {
  const staging = stageEvents(events);
  staging.impact.resolve();
  staging.done.resolve();
  await vi.advanceTimersByTimeAsync(5000);
  return staging;
}

const STAGING_CUE_KINDS: ReadonlySet<string> = new Set([
  PresentationCueKind.AttackStart,
  PresentationCueKind.Impact,
  PresentationCueKind.Hit,
  PresentationCueKind.HitStop,
  PresentationCueKind.AttackEnd,
]);

function stagingCues(cues: readonly PresentationCue[]): PresentationCue[] {
  return cues.filter((cue) => STAGING_CUE_KINDS.has(cue.kind));
}

function cuesOfKind(
  cues: readonly PresentationCue[],
  kind: PresentationCueKind,
): PresentationCue[] {
  return cues.filter((cue) => cue.kind === kind);
}

const KNOCKBACK: BattleEvent = {
  type: BattleEventType.KnockbackApplied,
  pokemonId: TARGET_ID,
  from: { x: 4, y: 3 },
  to: { x: 4, y: 2 },
};

const WALK: BattleEvent = {
  type: BattleEventType.PokemonMoved,
  pokemonId: TARGET_ID,
  path: [{ x: 4, y: 3 }],
};

describe("BattleOrchestrator — le coup tombe au bon moment (plan 233)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    setCombatSpeed(CombatSpeed.Normal);
    vi.useRealTimers();
  });

  it("springs a trap crossed twice in one turn once per crossing", async () => {
    const trapped = { x: 4, y: 3 };
    const step: BattleEvent = {
      type: BattleEventType.PokemonMoved,
      pokemonId: TARGET_ID,
      path: [trapped],
    };
    const trap = (damage: number): BattleEvent => ({
      type: BattleEventType.EntryHazardTriggered,
      pokemonId: TARGET_ID,
      kind: EntryHazardKind.Spikes,
      tile: trapped,
      damage,
    });
    const flashes: string[] = [];
    stageEvents([step, trap(1), step, trap(2)], {
      board: {
        moveAlongPath: (_id, path, options) => {
          flashes.push("step");
          for (const tile of path) {
            options.onTileReached?.(tile);
          }
          return Promise.resolve();
        },
        flashDamage: () => flashes.push("trap"),
      },
    });
    await vi.advanceTimersByTimeAsync(3000);

    expect(flashes).toEqual(["step", "trap", "step", "trap"]);
  });

  it("shows a trap sprung without a step", async () => {
    const { log } = stageEvents([
      {
        type: BattleEventType.EntryHazardTriggered,
        pokemonId: TARGET_ID,
        kind: EntryHazardKind.Spikes,
        tile: { x: 4, y: 3 },
        damage: 1,
      },
    ]);
    await vi.advanceTimersByTimeAsync(1000);

    expect(log.slice(0, 2)).toEqual([`updateHp:${TARGET_ID}`, `flashDamage:${TARGET_ID}`]);
  });

  it("lands a single blow's damage after the impact and before the swing ends", async () => {
    const staging = stageEvents([moveStarted(), damageDealt(TARGET_ID)]);
    await vi.advanceTimersByTimeAsync(0);
    expect(staging.log).toEqual([]);

    staging.impact.resolve();
    await vi.advanceTimersByTimeAsync(0);
    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(0);

    expect(staging.log.slice(0, 4)).toEqual([
      "impact",
      `updateHp:${TARGET_ID}`,
      `flashDamage:${TARGET_ID}`,
      "done",
    ]);
  });

  it.each([
    ["a knockback", KNOCKBACK, `impactGlide:${TARGET_ID}`],
    ["a walk", WALK, `moveAlongPath:${TARGET_ID}`],
    [
      "the recoil on the attacker",
      damageDealt(ACTIVE_ID, 1, { recoil: true }),
      `flashDamage:${ACTIVE_ID}`,
    ],
  ])("waits for the swing to end before %s", async (_label, followUp, marker) => {
    const staging = stageEvents([moveStarted(), damageDealt(TARGET_ID), followUp]);
    staging.impact.resolve();
    await vi.advanceTimersByTimeAsync(1000);
    expect(staging.log).not.toContain(marker);

    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(1000);
    expect(staging.log.indexOf(marker)).toBeGreaterThan(staging.log.indexOf("done"));
  });

  it("sets a dash off at the impact, running on the swing, and lands its blow on arrival", async () => {
    const staging = stageEvents([
      moveStarted("take-down"),
      {
        type: BattleEventType.PokemonMoved,
        pokemonId: ACTIVE_ID,
        path: [ACTIVE_POSITION, { x: 4, y: 3 }],
      },
      damageDealt(TARGET_ID, 2),
    ]);
    staging.impact.resolve();
    await vi.advanceTimersByTimeAsync(1000);

    expect(staging.log.filter((entry) => !entry.startsWith("updateHp:"))).toEqual([
      "impact",
      `moveAlongPath:${ACTIVE_ID}:keepPose`,
      `flashDamage:${TARGET_ID}`,
    ]);
    const pauseMs = hitStopMs(2, false);
    expect(staging.holds).toEqual([
      { pokemonId: ACTIVE_ID, durationMs: pauseMs },
      { pokemonId: TARGET_ID, durationMs: pauseMs },
    ]);
    staging.done.resolve();
  });

  it("emits the presentation cues in order, the hit-stop graded by effectiveness", async () => {
    const staging = await playWholeAttack([moveStarted(), damageDealt(TARGET_ID, 2)]);
    const pauseMs = hitStopMs(2, false);

    expect(stagingCues(staging.cues)).toEqual([
      { kind: PresentationCueKind.AttackStart, attackerId: ACTIVE_ID, moveId: "tackle" },
      { kind: PresentationCueKind.Impact, attackerId: ACTIVE_ID, moveId: "tackle" },
      {
        kind: PresentationCueKind.Hit,
        targetId: TARGET_ID,
        effectiveness: 2,
        critical: false,
        rankOnBeat: 0,
      },
      { kind: PresentationCueKind.HitStop, durationMs: pauseMs },
      { kind: PresentationCueKind.AttackEnd, attackerId: ACTIVE_ID, moveId: "tackle" },
    ]);
    expect(staging.holds).toEqual([
      { pokemonId: ACTIVE_ID, durationMs: pauseMs },
      { pokemonId: TARGET_ID, durationMs: pauseMs },
    ]);
  });

  it("pairs a critical hit with its blow and grades the hit-stop as a critical", async () => {
    const staging = await playWholeAttack([
      moveStarted(),
      { type: BattleEventType.CriticalHit, targetId: TARGET_ID },
      damageDealt(TARGET_ID, 0.5),
    ]);

    expect(stagingCues(staging.cues)).toContainEqual({
      kind: PresentationCueKind.Hit,
      targetId: TARGET_ID,
      effectiveness: 0.5,
      critical: true,
      rankOnBeat: 0,
    });
    expect(cuesOfKind(staging.cues, PresentationCueKind.HitStop)).toEqual([
      { kind: PresentationCueKind.HitStop, durationMs: hitStopMs(0.5, true) },
    ]);
  });

  it("holds an area attack once, on its strongest blow, attacker and every target together", async () => {
    const staging = await playWholeAttack([
      moveStarted(),
      damageDealt(TARGET_ID, 1),
      damageDealt(SECOND_TARGET_ID, 4),
    ]);
    const pauseMs = hitStopMs(4, false);

    expect(cuesOfKind(staging.cues, PresentationCueKind.HitStop)).toEqual([
      { kind: PresentationCueKind.HitStop, durationMs: pauseMs },
    ]);
    expect(staging.holds).toEqual([
      { pokemonId: ACTIVE_ID, durationMs: pauseMs },
      { pokemonId: TARGET_ID, durationMs: pauseMs },
      { pokemonId: SECOND_TARGET_ID, durationMs: pauseMs },
    ]);
  });

  it("holds nothing on an immune target", async () => {
    const staging = await playWholeAttack([moveStarted(), damageDealt(TARGET_ID, 0)]);

    expect(cuesOfKind(staging.cues, PresentationCueKind.HitStop)).toEqual([]);
    expect(staging.holds).toEqual([]);
  });

  it("holds a multi-hit move on its last blow only", async () => {
    const staging = await playWholeAttack([
      moveStarted(),
      damageDealt(TARGET_ID),
      damageDealt(TARGET_ID),
      damageDealt(TARGET_ID),
    ]);
    const pauseMs = hitStopMs(1, false);

    expect(stagingCues(staging.cues).map((cue) => cue.kind)).toEqual([
      PresentationCueKind.AttackStart,
      PresentationCueKind.Impact,
      PresentationCueKind.Hit,
      PresentationCueKind.Hit,
      PresentationCueKind.Hit,
      PresentationCueKind.HitStop,
      PresentationCueKind.AttackEnd,
    ]);
    expect(staging.holds).toEqual([
      { pokemonId: ACTIVE_ID, durationMs: pauseMs },
      { pokemonId: TARGET_ID, durationMs: pauseMs },
    ]);
  });

  it("caps the action's total hit-stop at 250 ms", async () => {
    const staging = await playWholeAttack([
      moveStarted(),
      damageDealt(TARGET_ID, 4),
      damageDealt(SECOND_TARGET_ID, 4),
      damageDealt(TARGET_ID, 4),
      damageDealt(SECOND_TARGET_ID, 4),
    ]);
    const firstPauseMs = hitStopMs(4, false);

    expect(cuesOfKind(staging.cues, PresentationCueKind.HitStop)).toEqual([
      { kind: PresentationCueKind.HitStop, durationMs: firstPauseMs },
      { kind: PresentationCueKind.HitStop, durationMs: 250 - firstPauseMs },
    ]);
  });

  it("skips the swing in Instant speed and flashes the attacker white", async () => {
    setCombatSpeed(CombatSpeed.Instant);
    const staging = stageEvents([moveStarted(), damageDealt(TARGET_ID, 4)]);
    await vi.advanceTimersByTimeAsync(1000);

    expect(staging.playAttack).not.toHaveBeenCalled();
    expect(staging.log).toContain(`flashWhite:${ACTIVE_ID}`);
    expect(staging.log).toContain(`flashDamage:${TARGET_ID}`);
    expect(staging.holds).toEqual([]);
    expect(stagingCues(staging.cues).at(-1)?.kind).toBe(PresentationCueKind.AttackEnd);
  });
});

const TIMED_EFFECT = {
  impact: Promise.resolve(),
  done: Promise.resolve(),
  durationMs: 300,
  impactMs: 120,
};

function gameMove(id: string): MoveDefinition {
  const move = loadData().moves.find((candidate) => candidate.id === id);
  if (!move) {
    throw new Error(`unknown move ${id}`);
  }
  return move;
}

function effectForms(cues: readonly PresentationCue[]): MoveEffectForm[] {
  return cues.flatMap((cue) => (cue.kind === PresentationCueKind.Effect ? [cue.form] : []));
}

async function playMoveWithEffects(
  moveId: string,
  board: Partial<BoardView> = { playMoveEffect: () => TIMED_EFFECT },
): Promise<StagingHarness> {
  const staging = stageEvents([moveStarted(moveId), damageDealt(TARGET_ID)], {
    move: gameMove(moveId),
    board,
  });
  staging.impact.resolve();
  staging.done.resolve();
  await vi.advanceTimersByTimeAsync(5000);
  return staging;
}

describe("BattleOrchestrator — les effets des attaques (plan 234)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    setCombatSpeed(CombatSpeed.Normal);
    vi.useRealTimers();
  });

  it("cues a projectile's effect with its timings, then the blow's spark", async () => {
    const staging = await playMoveWithEffects("ember");

    expect(staging.cues).toContainEqual({
      kind: PresentationCueKind.Effect,
      form: MoveEffectForm.Projectile,
      durationMs: 300,
      impactMs: 120,
    });
    expect(effectForms(staging.cues)).toEqual([MoveEffectForm.Projectile, MoveEffectForm.Impact]);
  });

  it("marks a bite on its target in place of the generic spark", async () => {
    const staging = await playMoveWithEffects("bite");

    expect(effectForms(staging.cues)).toEqual([MoveEffectForm.Bite]);
  });

  it("names the move and its elapsed time, for the moves with a look of their own (plan 319)", async () => {
    const playMoveEffect = vi.fn(() => TIMED_EFFECT);
    await playMoveWithEffects("ember", { playMoveEffect });

    expect(playMoveEffect).toHaveBeenNthCalledWith(
      1,
      ACTIVE_ID,
      expect.objectContaining({ moveId: "ember", sinceAttackStartMs: expect.any(Number) }),
    );
    expect(playMoveEffect).toHaveBeenNthCalledWith(
      2,
      TARGET_ID,
      expect.objectContaining({ form: MoveEffectForm.Impact, moveId: "ember" }),
    );
  });

  it("cues nothing for an effect the scene has nothing to play", async () => {
    const staging = await playMoveWithEffects("ember", {});

    expect(effectForms(staging.cues)).toEqual([]);
  });

  it("plays no effect at all in Instant speed", async () => {
    setCombatSpeed(CombatSpeed.Instant);
    const playMoveEffect = vi.fn(() => TIMED_EFFECT);
    const staging = await playMoveWithEffects("ember", { playMoveEffect });

    expect(playMoveEffect).not.toHaveBeenCalled();
    expect(effectForms(staging.cues)).toEqual([]);
  });
});

const TURN_STARTED: BattleEvent = { type: BattleEventType.TurnStarted, pokemonId: ACTIVE_ID };

const KO: BattleEvent = {
  type: BattleEventType.PokemonKo,
  pokemonId: TARGET_ID,
  countdownStart: 3,
};

const ELIMINATED: BattleEvent = { type: BattleEventType.PokemonEliminated, pokemonId: TARGET_ID };

const REVIVED: BattleEvent = {
  type: BattleEventType.PokemonRevived,
  pokemonId: TARGET_ID,
  hp: 10,
  casterId: ACTIVE_ID,
  revived: true,
};

async function playSeedTick(
  extra: { drainedBy?: string } = {},
): Promise<{ playMoveEffect: ReturnType<typeof vi.fn>; forms: MoveEffectForm[] }> {
  const playMoveEffect = vi.fn(() => TIMED_EFFECT);
  const staging = stageEvents([damageDealt(TARGET_ID, 1, extra)], { board: { playMoveEffect } });
  await vi.advanceTimersByTimeAsync(5000);
  return { playMoveEffect, forms: effectForms(staging.cues) };
}

describe("BattleOrchestrator — les K.O. d'une attaque de zone", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports the damage of every target before the first one falls", async () => {
    const damageReportedAtFalls: number[] = [];
    let staging: StagingHarness | undefined;
    staging = stageEvents(
      [
        moveStarted("earthquake"),
        damageDealt(TARGET_ID),
        KO,
        { type: BattleEventType.CriticalHit, targetId: SECOND_TARGET_ID },
        damageDealt(SECOND_TARGET_ID),
        { type: BattleEventType.PokemonKo, pokemonId: SECOND_TARGET_ID, countdownStart: 3 },
      ],
      {
        presentationSettled: async () => {
          damageReportedAtFalls.push(
            staging?.harness.reportedEvents.filter(
              (event) => event.type === BattleEventType.DamageDealt,
            ).length ?? 0,
          );
        },
      },
    );
    staging.impact.resolve();
    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(10000);

    expect(new Set(damageReportedAtFalls)).toEqual(new Set([2]));
  });
});

describe("BattleOrchestrator — les repères du son (plan 238)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    setCombatSpeed(CombatSpeed.Normal);
    vi.useRealTimers();
  });

  it("cues no turn start on the battle's first turn", () => {
    const cues: PresentationCue[] = [];
    const harness = setup([moveAction({ x: 5, y: 4 })], undefined, {
      humanPlayerIds: ["player-1"],
      onPresentationCue: (cue) => cues.push(cue),
    });

    harness.orchestrator.start();

    expect(cuesOfKind(cues, PresentationCueKind.TurnStart)).toEqual([]);
  });

  it("cues a turn start once the turn that began is handed over", async () => {
    const staging = stageEvents([TURN_STARTED], { humanPlayerIds: ["player-1"] });
    expect(cuesOfKind(staging.cues, PresentationCueKind.TurnStart)).toEqual([]);

    await vi.advanceTimersByTimeAsync(5000);

    expect(cuesOfKind(staging.cues, PresentationCueKind.TurnStart)).toEqual([
      { kind: PresentationCueKind.TurnStart, pokemonId: ACTIVE_ID, local: true },
    ]);
  });

  it("cues nothing when no turn started in the action played", async () => {
    const staging = stageEvents([WALK], { humanPlayerIds: ["player-1"] });
    await vi.advanceTimersByTimeAsync(5000);

    expect(cuesOfKind(staging.cues, PresentationCueKind.TurnStart)).toEqual([]);
  });

  it.each([
    ["no seat is declared", {}],
    [
      "the seat is played at another screen",
      {
        humanPlayerIds: ["player-1"],
        localPlayerIds: ["player-2"],
      },
    ],
  ])("marks the turn start as not local when %s", async (_label, seats) => {
    const staging = stageEvents([TURN_STARTED], seats);
    await vi.advanceTimersByTimeAsync(5000);

    expect(cuesOfKind(staging.cues, PresentationCueKind.TurnStart)).toEqual([
      { kind: PresentationCueKind.TurnStart, pokemonId: ACTIVE_ID, local: false },
    ]);
  });

  it("holds the turn until what its cue started has settled", async () => {
    const settled = deferred();
    const staging = stageEvents([TURN_STARTED], {
      humanPlayerIds: ["player-1"],
      presentationSettled: () => settled.promise,
    });
    const menusBefore = staging.harness.actionMenuShownCount;
    await vi.advanceTimersByTimeAsync(5000);
    expect(cuesOfKind(staging.cues, PresentationCueKind.TurnStart)).toHaveLength(1);
    expect(staging.harness.actionMenuShownCount).toBe(menusBefore);

    settled.resolve();
    await vi.advanceTimersByTimeAsync(5000);

    expect(staging.harness.actionMenuShownCount).toBe(menusBefore + 1);
    expect(cuesOfKind(staging.cues, PresentationCueKind.TurnStart)).toHaveLength(1);
  });

  it("cues one faint for a K.O. followed by its elimination", async () => {
    const staging = stageEvents([KO, ELIMINATED]);
    await vi.advanceTimersByTimeAsync(10000);

    expect(cuesOfKind(staging.cues, PresentationCueKind.Faint)).toEqual([
      { kind: PresentationCueKind.Faint, pokemonId: TARGET_ID },
    ]);
  });

  it("cues the cry of a Mega as its sign lights up, and waits for it", async () => {
    const sign = deferred();
    const done = deferred();
    const settled = deferred();
    const megaId = "charizard-mega-y";
    const staging = stageEvents(
      [{ type: BattleEventType.MegaEvolved, pokemonId: TARGET_ID, definitionId: megaId }],
      {
        board: {
          playMegaEvolution: () => ({
            impact: Promise.resolve(),
            sign: sign.promise,
            done: done.promise,
          }),
        },
        presentationSettled: () => settled.promise,
      },
    );
    const menusBefore = staging.harness.actionMenuShownCount;
    await vi.advanceTimersByTimeAsync(5000);
    expect(cuesOfKind(staging.cues, PresentationCueKind.MegaCry)).toEqual([]);

    sign.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    expect(cuesOfKind(staging.cues, PresentationCueKind.MegaCry)).toEqual([
      { kind: PresentationCueKind.MegaCry, megaId },
    ]);
    expect(staging.harness.actionMenuShownCount).toBe(menusBefore);

    settled.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    expect(staging.harness.actionMenuShownCount).toBe(menusBefore);

    done.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    expect(staging.harness.actionMenuShownCount).toBe(menusBefore + 1);
  });

  it("cues the faint of a Mega as the Mega it was", async () => {
    const megaId = "charizard-mega-y";
    const staging = stageEvents([
      { type: BattleEventType.MegaEvolved, pokemonId: TARGET_ID, definitionId: megaId },
      KO,
    ]);
    await vi.advanceTimersByTimeAsync(20000);

    expect(cuesOfKind(staging.cues, PresentationCueKind.Faint)).toEqual([
      { kind: PresentationCueKind.Faint, pokemonId: TARGET_ID, megaId },
    ]);
  });

  it("cues a faint again for a Pokémon knocked out after a revival", async () => {
    const staging = stageEvents([KO, ELIMINATED, REVIVED, KO]);
    await vi.advanceTimersByTimeAsync(20000);

    expect(cuesOfKind(staging.cues, PresentationCueKind.Faint)).toHaveLength(2);
  });

  it("waits for the K.O. cry to settle before the fall", async () => {
    const settled = deferred();
    const setKnockedOut = vi.fn();
    const staging = stageEvents([KO], {
      presentationSettled: () => settled.promise,
      board: { setKnockedOut },
    });
    staging.harness.state.pokemon.set(TARGET_ID, {
      ...activePokemon(),
      id: TARGET_ID,
      playerId: "player-2",
      currentHp: 0,
    });
    await vi.advanceTimersByTimeAsync(5000);
    expect(cuesOfKind(staging.cues, PresentationCueKind.Faint)).toHaveLength(1);
    expect(setKnockedOut).not.toHaveBeenCalledWith(TARGET_ID, true);

    settled.resolve();
    await vi.advanceTimersByTimeAsync(5000);

    expect(setKnockedOut).toHaveBeenCalledWith(TARGET_ID, true);
  });

  it("takes the Clone doll off a Pokémon that faints behind it", async () => {
    const setSubstitute = vi.fn();
    const staging = stageEvents([KO], { board: { setSubstitute } });
    staging.harness.state.pokemon.set(TARGET_ID, {
      ...activePokemon(),
      id: TARGET_ID,
      playerId: "player-2",
      currentHp: 0,
    });
    await vi.advanceTimersByTimeAsync(5000);

    expect(setSubstitute).toHaveBeenCalledWith(TARGET_ID, false);
  });

  it("ranks the blows of an area attack landing on the same beat", async () => {
    const staging = await playWholeAttack([
      moveStarted(),
      damageDealt(TARGET_ID, 1),
      damageDealt(SECOND_TARGET_ID, 2),
    ]);

    expect(cuesOfKind(staging.cues, PresentationCueKind.Hit)).toEqual([
      {
        kind: PresentationCueKind.Hit,
        targetId: TARGET_ID,
        effectiveness: 1,
        critical: false,
        rankOnBeat: 0,
      },
      {
        kind: PresentationCueKind.Hit,
        targetId: SECOND_TARGET_ID,
        effectiveness: 2,
        critical: false,
        rankOnBeat: 1,
      },
    ]);
  });

  it("waits for the attack's sounds to settle before handing the turn back", async () => {
    const settled = deferred();
    const staging = stageEvents([moveStarted(), damageDealt(TARGET_ID)], {
      presentationSettled: () => settled.promise,
    });
    const menusBefore = staging.harness.actionMenuShownCount;
    staging.impact.resolve();
    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    expect(stagingCues(staging.cues).at(-1)?.kind).toBe(PresentationCueKind.AttackEnd);
    expect(staging.harness.actionMenuShownCount).toBe(menusBefore);

    settled.resolve();
    await vi.advanceTimersByTimeAsync(5000);

    expect(staging.harness.actionMenuShownCount).toBe(menusBefore + 1);
  });

  it("flies a Vampigraine tick's HP back to the sower", async () => {
    const tick = await playSeedTick({ drainedBy: ACTIVE_ID });

    expect(tick.playMoveEffect).toHaveBeenCalledWith(
      ACTIVE_ID,
      expect.objectContaining({ form: MoveEffectForm.Drain, targetPokemonId: TARGET_ID }),
    );
    expect(tick.forms).toEqual([MoveEffectForm.Drain]);
  });

  it("shows no drain for a tick whose sower is gone", async () => {
    const tick = await playSeedTick();

    expect(tick.playMoveEffect).not.toHaveBeenCalled();
    expect(tick.forms).toEqual([]);
  });

  it("shows no Vampigraine drain in Instant speed", async () => {
    setCombatSpeed(CombatSpeed.Instant);

    const tick = await playSeedTick({ drainedBy: ACTIVE_ID });

    expect(tick.playMoveEffect).not.toHaveBeenCalled();
    expect(tick.forms).toEqual([]);
  });
});

describe("BattleOrchestrator — pose au sol sous Zone Magique (plan 249)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const magicRoomPosted: BattleEvent = {
    type: BattleEventType.FieldGlobalPosted,
    casterId: ACTIVE_ID,
    kind: FieldGlobalKind.MagicRoom,
    anchor: ACTIVE_POSITION,
    tiles: [ACTIVE_POSITION],
    durationTurns: 5,
  };

  async function playGrounding(overrides: {
    floats: boolean;
    airborneAfterPost: boolean;
    fainted?: boolean;
  }) {
    let zonePosted = false;
    const grounded: [string, boolean][] = [];
    const staging = stageEvents([magicRoomPosted], {
      board: { setGroundedByGravity: (id, value) => grounded.push([id, value]) },
      engineOverrides: {
        isAirborneIgnoringZones: () => overrides.floats,
        isAirborne: () => !zonePosted || overrides.airborneAfterPost,
        submitAction: () => {
          zonePosted = true;
          return { success: true, events: [magicRoomPosted] };
        },
      },
    });
    if (overrides.fainted === true) {
      staging.harness.state.pokemon.set(TARGET_ID, {
        ...activePokemon(),
        id: TARGET_ID,
        currentHp: 0,
      });
      grounded.length = 0;
    }
    staging.impact.resolve();
    staging.done.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    return grounded;
  }

  it("lands a Ballon holder when a Zone Magique is posted on it", async () => {
    const grounded = await playGrounding({ floats: true, airborneAfterPost: false });

    const own = grounded.filter(([id]) => id === ACTIVE_ID).map(([, value]) => value);
    expect(own[0]).toBe(false);
    expect(own.at(-1)).toBe(true);
  });

  it("keeps a floating mon in the air when the zone does not cover it", async () => {
    const grounded = await playGrounding({ floats: true, airborneAfterPost: true });

    expect(grounded.length).toBeGreaterThan(0);
    expect(grounded.every(([, value]) => value === false)).toBe(true);
  });

  it("leaves a fainted flyer lying on the ground", async () => {
    const grounded = await playGrounding({ floats: true, airborneAfterPost: true, fainted: true });

    expect(grounded.map(([id]) => id)).not.toContain(TARGET_ID);
  });

  it("leaves the pose alone for a mon that never floats", async () => {
    const grounded = await playGrounding({ floats: false, airborneAfterPost: false });

    expect(grounded).toEqual([]);
  });
});

describe("BattleOrchestrator — le menu montre le type que la capacité prendra", () => {
  it("shows Taurogne as Fire for the Blaze Breed", () => {
    const ragingBull = {
      id: "raging-bull",
      type: PokemonType.Normal,
      pp: 10,
      targeting: { kind: TargetingKind.Dash, maxDistance: 3 },
      effects: [],
    } as unknown as MoveDefinition;
    const { engine: realEngine } = buildMoveTestEngine([
      {
        ...MockPokemon.base,
        id: ACTIVE_ID,
        definitionId: "tauros-paldea-blaze",
        moveIds: ["raging-bull"],
      },
    ]);
    const harness = setup([], ragingBull, {
      engineOverrides: { getEffectiveMove: realEngine.getEffectiveMove.bind(realEngine) },
    });
    const active = harness.state.pokemon.get(ACTIVE_ID);
    if (active) {
      active.moveIds = ["raging-bull"];
    }
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();

    expect(harness.lastSubmenu().moves[0]?.definition.type).toBe(PokemonType.Fire);
  });
});

describe("BattleOrchestrator — les points de tempo du menu suivent le coût réel (plan 256)", () => {
  const thunderWave = {
    id: "thunder-wave",
    pp: 20,
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 4 } },
    effects: [],
  } as unknown as MoveDefinition;

  function tempoPipsOfThunderWave(abilityId?: string): number {
    const { engine: realEngine } = buildMoveTestEngine([
      {
        ...MockPokemon.base,
        id: ACTIVE_ID,
        moveIds: ["thunder-wave"],
        ...(abilityId === undefined ? {} : { abilityId }),
      },
    ]);
    const harness = setup([], thunderWave, {
      engineOverrides: { previewMoveCtCost: realEngine.previewMoveCtCost.bind(realEngine) },
    });
    const active = harness.state.pokemon.get(ACTIVE_ID);
    if (active) {
      active.moveIds = ["thunder-wave"];
    }
    harness.orchestrator.start();
    harness.lastActionMenu().onAttack();
    const entry = harness.lastSubmenu().moves[0];
    if (!entry) {
      throw new Error("thunder-wave missing from the attack submenu");
    }
    return entry.costTempo;
  }

  it("shows fewer tempo pips for a 700 CT status move when the caster has Farceur", () => {
    expect(tempoPipsOfThunderWave()).toBe(3);
    expect(tempoPipsOfThunderWave("prankster")).toBe(2);
  });
});

describe("BattleOrchestrator — le dresseur de l'Aventure (plan 255)", () => {
  const WILD_ID = "p2-rattata";
  const WILD_POSITION: Position = { x: 4, y: 2 };
  const throwBall = (itemId: string): Action => ({
    kind: ActionKind.ThrowBall,
    pokemonId: ACTIVE_ID,
    itemId,
    targetPosition: WILD_POSITION,
  });

  function trainerSetup(legalActions: Action[], options?: Parameters<typeof setup>[2]): Harness {
    const harness = setup(legalActions, undefined, options);
    const trainer = harness.state.pokemon.get(ACTIVE_ID);
    if (trainer) {
      trainer.isTrainer = true;
      trainer.definitionId = "trainer-red";
      trainer.moveIds = [];
    }
    harness.state.pokemon.set(WILD_ID, {
      ...activePokemon(),
      id: WILD_ID,
      playerId: "player-2",
      definitionId: "rattata",
      position: WILD_POSITION,
    });
    harness.state.adventure = {
      bags: { "player-1": { "poke-ball": 3, "great-ball": 0, potion: 2 } },
      wildPlayerIds: ["player-2"],
      trainerKoCountdown: {},
      capturedIds: [],
      healedIds: [],
    };
    return harness;
  }

  it("replaces Attack with Item and Poké Ball, greyed by their legal actions", () => {
    const harness = trainerSetup([throwBall("poke-ball")]);
    harness.orchestrator.start();
    const menu = harness.lastActionMenu();
    expect(menu.trainer?.canThrowBall).toBe(true);
    expect(menu.trainer?.canUseItem).toBe(true);
  });

  it("lists a potion with what it does, never a reason it would be greyed", () => {
    const harness = trainerSetup([
      {
        kind: ActionKind.UseItem,
        pokemonId: ACTIVE_ID,
        itemId: "potion",
        targetPosition: { x: 0, y: 1 },
      },
    ]);
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onItem();
    expect(harness.lastItemSubmenu().items).toEqual([
      { itemId: "potion", count: 2, effect: { kind: "heal", hp: 20 }, usable: true },
    ]);
  });

  it("greys Item when the bag holds no healing item", () => {
    const harness = trainerSetup([]);
    if (harness.state.adventure) {
      harness.state.adventure.bags["player-1"] = { "poke-ball": 3 };
    }
    harness.orchestrator.start();
    expect(harness.lastActionMenu().trainer?.canUseItem).toBe(false);
  });

  it("lists the bag's balls with their count, then submits the throw on the target's tile", () => {
    const harness = trainerSetup([throwBall("poke-ball")]);
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    expect(harness.orchestrator.inputContext()).toBe("menu");
    expect(harness.lastItemSubmenu().items).toEqual([
      { itemId: "poke-ball", count: 3, effect: { kind: "ball", ballBonus: 1 }, usable: true },
    ]);
    harness.lastItemSubmenu().onSelect("poke-ball");
    expect(harness.outlines.at(-1)).toEqual([WILD_POSITION]);
    expect(harness.orchestrator.inputContext()).toBe("board");
    harness.orchestrator.onTileClick({ x: 0, y: 0 });
    expect(harness.submitted).toEqual([]);
    harness.orchestrator.onTileClick(WILD_POSITION);
    expect(harness.submitted).toEqual([throwBall("poke-ball")]);
  });

  it("asks for a confirmation when the setting is on, and Escape steps back to the target", () => {
    const harness = trainerSetup([throwBall("poke-ball")], { confirmAttack: true });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick(WILD_POSITION);
    expect(harness.submitted).toEqual([]);
    expect(harness.orchestrator.onEscape()).toBe(true);
    harness.orchestrator.onTileClick(WILD_POSITION);
    expect(harness.orchestrator.onBoardConfirm(null)).toBe(true);
    expect(harness.submitted).toEqual([throwBall("poke-ball")]);
  });

  it("wipes the capture chance when Escape goes back to the bag", () => {
    const shown: number[] = [];
    const harness = trainerSetup([throwBall("poke-ball")], {
      board: { setDamageEstimates: (estimates) => shown.push(estimates.length) },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileHover(WILD_POSITION);
    expect(shown.at(-1)).toBe(1);
    harness.orchestrator.onEscape();
    expect(shown.at(-1)).toBe(0);
  });

  it("plays the trainer's throw toward the wild Pokémon before the ball shakes", async () => {
    vi.useFakeTimers();
    const gestures: string[] = [];
    const harness = trainerSetup([throwBall("poke-ball")], {
      submittedEvents: [
        {
          type: BattleEventType.BallThrown,
          throwerId: ACTIVE_ID,
          targetId: WILD_ID,
          targetPosition: WILD_POSITION,
          itemId: "poke-ball",
          outcome: BallOutcome.BrokeFree,
          shakes: 1,
        },
      ],
      board: {
        playAttack: (id, _direction, animation) => {
          gestures.push(`${id}:${animation}`);
          return SETTLED_MOVE_EFFECT;
        },
      },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick(WILD_POSITION);
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    expect(gestures).toEqual([`${ACTIVE_ID}:Throw`]);
  });

  it("throws a real ball that opens on the wild Pokémon, shakes, then breaks open to let it out", async () => {
    vi.useFakeTimers();
    const log: string[] = [];
    let reportedBeforeLanding: string[] = [];
    const harness = trainerSetup([throwBall("poke-ball")], {
      adventureItemIconUrl: "poke-ball.png",
      submittedEvents: [
        {
          type: BattleEventType.BallThrown,
          throwerId: ACTIVE_ID,
          targetId: WILD_ID,
          targetPosition: WILD_POSITION,
          itemId: "poke-ball",
          outcome: BallOutcome.BrokeFree,
          shakes: 2,
        },
      ],
      board: {
        throwBall: (throwerId, target, url) => {
          log.push(`throw:${throwerId}:${target.x},${target.y}:${url}`);
          return {
            landed: Promise.resolve(),
            open: () => {
              log.push("open");
              return Promise.resolve();
            },
            shake: () => {
              log.push("shake");
              return Promise.resolve();
            },
            capture: () => {
              log.push("capture");
              return Promise.resolve();
            },
            breakOut: () => {
              log.push("break-out");
              return Promise.resolve();
            },
            dispose: () => {
              log.push("dispose");
              reportedBeforeLanding = harness.reportedEvents.map((event) => event.type);
            },
          };
        },
        setRemoved: (id, isRemoved) => log.push(`removed:${id}:${isRemoved}`),
      },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick(WILD_POSITION);
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    expect(log.filter((entry) => !entry.startsWith("removed:p1"))).toEqual([
      `throw:${ACTIVE_ID}:${WILD_POSITION.x},${WILD_POSITION.y}:poke-ball.png`,
      `removed:${WILD_ID}:true`,
      "open",
      "shake",
      "shake",
      `removed:${WILD_ID}:false`,
      "break-out",
      "dispose",
    ]);
    expect(reportedBeforeLanding).not.toContain(BattleEventType.BallThrown);
    expect(harness.reportedEvents.map((event) => event.type)).toContain(BattleEventType.BallThrown);
  });

  it("throws at an empty tile: the ball opens on nothing and is lost", async () => {
    vi.useFakeTimers();
    const emptyTile: Position = { x: 2, y: 2 };
    const log: string[] = [];
    const harness = trainerSetup(
      [
        {
          kind: ActionKind.ThrowBall,
          pokemonId: ACTIVE_ID,
          itemId: "poke-ball",
          targetPosition: emptyTile,
        },
      ],
      {
        adventureItemIconUrl: "poke-ball.png",
        submittedEvents: [
          {
            type: BattleEventType.BallThrown,
            throwerId: ACTIVE_ID,
            targetPosition: emptyTile,
            itemId: "poke-ball",
            outcome: BallOutcome.Missed,
            shakes: 0,
          },
        ],
        board: {
          throwBall: (_throwerId, target) => {
            log.push(`throw:${target.x},${target.y}`);
            return {
              landed: Promise.resolve(),
              open: () => {
                log.push("open");
                return Promise.resolve();
              },
              shake: () => Promise.resolve(),
              capture: () => Promise.resolve(),
              breakOut: () => Promise.resolve(),
              dispose: () => log.push("dispose"),
            };
          },
          setRemoved: (id) => log.push(`removed:${id}`),
        },
      },
    );
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick(emptyTile);
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    expect(log.filter((entry) => !entry.startsWith("removed:p1"))).toEqual([
      "throw:2,2",
      "open",
      "dispose",
    ]);
  });

  it("answers with Prof. Oak's line when the ball is aimed at an ally, and throws nothing", () => {
    const instructions: string[] = [];
    const harness = trainerSetup([throwBall("poke-ball")], {
      chrome: { updateInstruction: (instruction) => instructions.push(instruction) },
    });
    harness.state.pokemon.set("ally", {
      ...activePokemon(),
      id: "ally",
      playerId: "player-1",
      position: { x: 3, y: 3 },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick({ x: 3, y: 3 });
    expect(instructions).toEqual(["ballNotNow"]);
    expect(harness.submitted).toEqual([]);
  });

  it("shows the chance to catch the wild Pokémon while aiming the ball", () => {
    const labels: string[] = [];
    const harness = trainerSetup([throwBall("poke-ball")], {
      confirmAttack: true,
      board: {
        setDamageEstimates: (estimates) => {
          labels.push(...estimates.map((estimate) => `${estimate.pokemonId}:${estimate.label}`));
        },
      },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick(WILD_POSITION);
    expect(labels).toContain(`${WILD_ID}:battle.captureChance`);
  });

  it("removes a caught Pokémon from the board instead of leaving it fainted", async () => {
    vi.useFakeTimers();
    const removed: string[] = [];
    const knockedOut: string[] = [];
    const captured: BattleEvent[] = [
      {
        type: BattleEventType.BallThrown,
        throwerId: ACTIVE_ID,
        targetId: WILD_ID,
        targetPosition: WILD_POSITION,
        itemId: "poke-ball",
        outcome: BallOutcome.Captured,
        shakes: 3,
      },
      { type: BattleEventType.PokemonEliminated, pokemonId: WILD_ID },
    ];
    const harness = trainerSetup([throwBall("poke-ball")], {
      submittedEvents: captured,
      board: {
        setRemoved: (id, isRemoved) => {
          if (isRemoved) {
            removed.push(id);
          }
        },
        setKnockedOut: (id, isKnockedOut) => {
          if (isKnockedOut) {
            knockedOut.push(id);
          }
        },
      },
    });
    harness.orchestrator.start();
    harness.lastActionMenu().trainer?.onBall();
    harness.lastItemSubmenu().onSelect("poke-ball");
    harness.orchestrator.onTileClick(WILD_POSITION);
    // Ce que le moteur a déjà fait au moment où les événements se jouent.
    const wild = harness.state.pokemon.get(WILD_ID);
    if (wild) {
      wild.currentHp = 0;
    }
    harness.state.adventure?.capturedIds.push(WILD_ID);
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    expect(removed).toContain(WILD_ID);
    expect(knockedOut).not.toContain(WILD_ID);
    expect(harness.reportedEvents.map((event) => event.type)).toContain(BattleEventType.BallThrown);
  });
});
