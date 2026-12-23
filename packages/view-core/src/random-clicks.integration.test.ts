import {
  type Action,
  ActionKind,
  type BattleEvent,
  BattleEventType,
  createPrng,
  Direction,
  HARD_PROFILE,
  PlayerId,
  type Position,
  TargetingKind,
} from "@pokemon-tactic/core";
import { buildRandomBattle } from "@pokemon-tactic/core/testing";
import { type PresentationContext, SETTLED_MOVE_EFFECT } from "@pokemon-tactic/render-ports";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiTeamController } from "./AiTeamController.js";
import {
  type ActionMenuView,
  type AttackSubmenuView,
  type BattleChrome,
  BattleOrchestrator,
  type BoardView,
  type DirectionPickerCallbacks,
} from "./battle-orchestrator.js";

/** Whole battles played by a hand that clicks at random on the real screen logic and the real engine. */
const SEEDS = Array.from({ length: 12 }, (_, index) => index + 1);
/** Moves whose events are the hardest to show in order: half of the battles give one to each mon. */
const SIGNATURE_MOVES = [
  "final-gambit",
  "shed-tail",
  "substitute",
  "fly",
  "dig",
  "smack-down",
  "thunder",
  "confuse-ray",
  "flare-blitz",
  "aqua-jet",
  "spikes",
  "stealth-rock",
  "beak-blast",
  "follow-me",
  "mirror-move",
];
const MAX_GESTURES = 250;
const DIRECTIONS = Object.values(Direction);

type UseMove = Extract<Action, { kind: typeof ActionKind.UseMove }>;

const key = ({ x, y }: Position): string => `${x},${y}`;
const footprint = (tiles: readonly Position[], without: Position): string[] =>
  [...new Set(tiles.map(key))].filter((tile) => tile !== key(without)).sort();

/** Everything the test doesn't look at: any method, doing nothing. */
function silent<T extends object>(methods: Partial<T>): T {
  return new Proxy(methods, {
    get: (target, name) => Reflect.get(target, name) ?? (() => undefined),
  }) as T;
}

/** What each event brings to the screen, and the mon it brings it to. */
const TELLS: Record<string, RegExp> = {
  HP: /move_cancelled|damage|hazard_triggered|dealt|collision|restored|healed|revived|struck|endeavor|super_fang|pain_split|cursed|belly_drum|substitute_posted|_ko$/,
  tile: /moved|dashed|knockback_applied|slide_applied|teleported|retreat|swapped|move_cancelled/,
  fall: /_ko$|eliminated|revived/,
  status: /status_applied|status_removed|hazard_triggered|burn$|_ko$/,
  confusion: /status_applied|status_removed|_ko$/,
  pose: /move_charging|smacked_down|teleported|move_cancelled|move_started|_ko$/,
};
const names = (event: BattleEvent, id: string): boolean =>
  JSON.stringify(event).includes(`"${id}"`);

function setUp(seed: number, camps: 2 | 3) {
  const { engine, state, moveRegistry } = buildRandomBattle(
    seed,
    seed % 4 < 2 ? SIGNATURE_MOVES : [],
    camps,
  );
  const told = new Set<BattleEvent>();
  const faults: string[] = [];
  const shown = new Map<string, string | number | null>();
  let played: { action: Action; events: readonly BattleEvent[] } | null = null;
  let menu: ActionMenuView | null = null;
  let submenu: AttackSubmenuView | null = null;
  let picker: DirectionPickerCallbacks | null = null;
  let preview: readonly Position[] = [];

  let isAiPlaying = false;
  let batch: readonly BattleEvent[] = [];
  let owed: { event: BattleEvent; what: string; id: string } | null = null;

  /** Is the last event told one that moves the HP of this mon? */
  const isJustTold = (id: string): boolean => {
    const last = [...told].at(-1);
    return last !== undefined && TELLS.HP?.test(last.type) === true && names(last, id);
  };

  /** A change on screen comes with the event that tells it: neither before it, nor after the next. */
  const show = (what: string, id: string, value: string | number | null): void => {
    const before = shown.get(`${what} ${id}`);
    shown.set(`${what} ${id}`, value);
    if (owed?.what === what && owed.id === id) {
      owed = null;
    }
    const causes = batch.filter((event) => TELLS[what]?.test(event.type) && names(event, id));
    if (before !== undefined && before !== value && what === "HP" && !isJustTold(id)) {
      faults.push(`HP of ${id} from ${before} to ${value} out of the blue`);
    }
    if (before !== undefined && before !== value && causes.length > 0) {
      if (!causes.some((event) => told.has(event))) {
        faults.push(
          `${what} of ${id} from ${before} to ${value} before ${causes[0]?.type} [${batch.map((event) => (told.has(event) ? "+" : "") + event.type)}]`,
        );
      }
    }
  };
  const report = (event: BattleEvent): void => {
    if (owed) {
      faults.push(`${owed.what} of ${owed.id} still not shown after ${owed.event.type}`);
      owed = null;
    }
    if (told.has(event)) {
      faults.push(`${event.type} told twice`);
    }
    told.add(event);
    const isAlive = (id: string): boolean => shown.get(`HP ${id}`) !== 0;
    if (
      event.type === BattleEventType.DamageDealt ||
      event.type === BattleEventType.StatusApplied ||
      event.type === BattleEventType.StatusRemoved
    ) {
      const isBlow = event.type === BattleEventType.DamageDealt;
      const isRetold = batch.some(
        (other) =>
          !told.has(other) && /status|_ko$/.test(other.type) && names(other, event.targetId),
      );
      if (isAlive(event.targetId) && (isBlow ? event.amount > 0 : !isRetold)) {
        owed = { event, what: isBlow ? "HP" : "status", id: event.targetId };
      }
    } else if (
      event.type === BattleEventType.HpRestored ||
      event.type === BattleEventType.WeatherDamage
    ) {
      owed = { event, what: "HP", id: event.pokemonId };
    }
  };

  const board = silent<BoardView>({
    moveTo: (id, tile) => show("tile", id, key(tile)),
    moveAlongPath: async (id, path, options) => {
      for (const tile of path) {
        show("tile", id, key(tile));
        options.onTileReached?.(tile);
      }
    },
    impactGlide: async (id, tile) => show("tile", id, key(tile)),
    impactShake: () => Promise.resolve(),
    updateHp: (id, currentHp) => show("HP", id, currentHp),
    updateStatus: (id, status) => show("status", id, status),
    setConfusionWobble: (id, isConfused) => show("confusion", id, Number(isConfused)),
    setSemiInvulnerable: (id, pose) => show("pose", id, pose),
    setKnockedOut: (id, isDown) => show("fall", id, isDown ? "down" : "up"),
    koAnimationDurationMs: () => 0,
    hurtAnimationDurationMs: () => 0,
    playAttack: () => SETTLED_MOVE_EFFECT,
    playMoveEffect: () => SETTLED_MOVE_EFFECT,
    clearPreview: () => {
      preview = [];
    },
    showPreview: (_kind, tiles) => {
      preview = [...preview, ...tiles];
    },
    showDirectionPicker: (_center, _initial, callbacks) => {
      picker = callbacks;
      return { dispose: () => undefined };
    },
  });
  const chrome = silent<BattleChrome>({
    showActionMenu: (view) => {
      menu = view;
    },
    showAttackSubmenu: (view) => {
      submenu = view;
    },
  });

  const submit = engine.submitAction.bind(engine);
  vi.spyOn(engine, "submitAction").mockImplementation((playerId, action) => {
    const result = submit(playerId, action);
    // The AI may be refused a Métronome that called a move without a target: it then plays another.
    if (!result.success && !isAiPlaying) {
      faults.push(`refused: ${JSON.stringify(action)}`);
    }
    played = { action, events: result.events };
    batch = result.events;
    return result;
  });

  const orchestrator = new BattleOrchestrator(
    engine,
    state,
    moveRegistry,
    board,
    chrome,
    { report },
    { confirmAttack: false, getElapsedMs: () => 0 },
    silent<PresentationContext>({
      translate: (text) => text,
      getLanguage: () => "en",
      getPokemonTypes: () => [],
    }),
  );
  const ai = new AiTeamController(
    engine,
    PlayerId.Player2,
    HARD_PROFILE,
    createPrng(seed),
    moveRegistry,
  );
  /** The second camp is the AI's: its whole turn comes to the screen in one batch. */
  const letAiPlay = (): void => {
    orchestrator.onTurnReady = () => {
      if (!ai.isAiTurn()) {
        return false;
      }
      isAiPlaying = true;
      batch = ai.playTurn();
      isAiPlaying = false;
      return [...batch];
    };
  };
  return {
    engine,
    state,
    letAiPlay,
    orchestrator,
    faults,
    menu: () => menu,
    submenu: () => submenu,
    picker: () => picker,
    preview: () => preview,
    played: () => played,
    /** Mimique first picks the mon to copy, then aims the copied move. */
    isAimedOnce: (moveId: string) => moveRegistry.get(moveId)?.callMove === undefined,
    untold: () => batch.filter((event) => !told.has(event)).map(({ type }) => type),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a battle clicked at random", () => {
  it.each(SEEDS)(
    "never refuses a click and shows each event in its time (seed %i)",
    async (seed) => {
      const random = createPrng(seed);
      vi.spyOn(Math, "random").mockImplementation(createPrng(seed + 1000));
      const pick = <T>(list: readonly T[]): T | undefined =>
        list[Math.floor(random() * list.length)];
      const screen = setUp(seed, seed % 3 === 0 ? 3 : 2);
      const { engine, state, orchestrator } = screen;
      if (seed % 2 === 0) {
        screen.letAiPlay();
      }
      orchestrator.start();

      for (let gesture = 0; gesture < MAX_GESTURES && !orchestrator.isBattleOver(); gesture++) {
        await vi.runAllTimersAsync();
        const active = state.pokemon.get(state.activePokemonId);
        const menu = screen.menu();
        if (!active || !menu || orchestrator.isBattleOver()) {
          break;
        }
        const from = { ...active.position };
        const legal = engine.getLegalActions(active.playerId);
        const attacks = legal.filter(
          (action): action is UseMove => action.kind === ActionKind.UseMove,
        );
        const wish = random();
        if (menu.canAct && attacks.length > 0 && wish < 0.6) {
          menu.onAttack();
          const aim = pick(attacks);
          if (!aim) {
            break;
          }
          screen.submenu()?.onSelect(aim.moveId);
          const move = engine.getEffectiveMove(active.id, aim.moveId);
          const isConfused = active.volatileStatuses.some(({ type }) => type === "confused");
          const isShownWhole =
            move !== null &&
            screen.isAimedOnce(aim.moveId) &&
            move.targeting.kind !== TargetingKind.Self &&
            move.targeting.kind !== TargetingKind.Dash &&
            !isConfused &&
            !engine.isWindingUp(active.id, aim.moveId);
          orchestrator.onTileHover(aim.targetPosition);
          const announced = footprint(screen.preview(), from);
          orchestrator.onTileClick(aim.targetPosition);
          const start = screen
            .played()
            ?.events.find((event) => event.type === BattleEventType.MoveStarted);
          if (
            isShownWhole &&
            orchestrator.isAnimating() &&
            start?.type === BattleEventType.MoveStarted
          ) {
            expect(announced, `${aim.moveId}, gesture ${gesture}`).toEqual(
              footprint(start.affectedTiles, from),
            );
          }
          if (!orchestrator.isAnimating()) {
            for (let back = 0; back < 3; back++) {
              orchestrator.onEscape();
            }
          }
        } else if (menu.canMove && wish < 0.85) {
          menu.onMove();
          const step = pick(legal.filter((action) => action.kind === ActionKind.Move));
          const tile = step?.kind === ActionKind.Move ? step.path.at(-1) : undefined;
          if (tile) {
            orchestrator.onTileClick(tile);
          } else {
            orchestrator.onEscape();
          }
        } else {
          menu.onWait();
          screen.picker()?.onConfirm(pick(DIRECTIONS) ?? Direction.South);
        }
        await vi.runAllTimersAsync();
        const { action, events } = screen.played() ?? {};
        expect(
          screen.faults,
          `gesture ${gesture}: ${JSON.stringify(action)} ${events?.map(({ type }) => type)}`,
        ).toEqual([]);
        expect(screen.untold(), `gesture ${gesture}`).toEqual([]);
      }
    },
    30_000,
  );
});
