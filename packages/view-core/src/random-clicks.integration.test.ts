import {
  type Action,
  ActionKind,
  type BattleEvent,
  BattleEventType,
  createPrng,
  Direction,
  type Position,
  TargetingKind,
} from "@pokemon-tactic/core";
import { buildRandomBattle } from "@pokemon-tactic/core/testing";
import { type PresentationContext, SETTLED_MOVE_EFFECT } from "@pokemon-tactic/render-ports";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

/** Events that move a sprite or empty a bar: nothing may show before the first of them is told. */
const PUSHES = /knockback_applied|slide_applied/;
const BLOWS = /damage_dealt|impact_dealt/;

function setUp(seed: number) {
  const { engine, state, moveRegistry } = buildRandomBattle(seed);
  const told = new Set<BattleEvent>();
  const faults: string[] = [];
  const shown = new Map<string, string | number>();
  let played: { action: Action; events: readonly BattleEvent[] } | null = null;
  let menu: ActionMenuView | null = null;
  let submenu: AttackSubmenuView | null = null;
  let picker: DirectionPickerCallbacks | null = null;
  let preview: readonly Position[] = [];

  const show = (what: string, kinds: RegExp, id: string, value: string | number): void => {
    const before = shown.get(`${what} ${id}`);
    shown.set(`${what} ${id}`, value);
    const causes = (played?.events ?? []).filter(
      (event) =>
        kinds.test(event.type) &&
        (("pokemonId" in event && event.pokemonId === id) ||
          ("targetId" in event && event.targetId === id)),
    );
    const isEarly = causes.length > 0 && !causes.some((event) => told.has(event));
    if (before !== undefined && before !== value && isEarly) {
      faults.push(`${what} of ${id} from ${before} to ${value} before ${causes[0]?.type}`);
    }
  };

  const board = silent<BoardView>({
    moveTo: (id, tile) => show("tile", PUSHES, id, key(tile)),
    moveAlongPath: async (id, path, options) => {
      for (const tile of path) {
        show("tile", PUSHES, id, key(tile));
        options.onTileReached?.(tile);
      }
    },
    impactGlide: async (id, tile) => show("tile", PUSHES, id, key(tile)),
    impactShake: () => Promise.resolve(),
    updateHp: (id, currentHp) => show("HP", BLOWS, id, currentHp),
    setKnockedOut: (id, isDown) => show("pose", BLOWS, id, isDown ? "down" : "up"),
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
    if (!result.success) {
      faults.push(`refused: ${JSON.stringify(action)}`);
    }
    played = { action, events: result.events };
    return result;
  });

  const orchestrator = new BattleOrchestrator(
    engine,
    state,
    moveRegistry,
    board,
    chrome,
    { report: (event) => told.add(event) },
    { confirmAttack: false, getElapsedMs: () => 0 },
    silent<PresentationContext>({
      translate: (text) => text,
      getLanguage: () => "en",
      getPokemonTypes: () => [],
    }),
  );
  return {
    engine,
    state,
    orchestrator,
    faults,
    menu: () => menu,
    submenu: () => submenu,
    picker: () => picker,
    preview: () => preview,
    played: () => played,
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
    "never refuses a click nor shows a blow early (seed %i)",
    async (seed) => {
      const random = createPrng(seed);
      vi.spyOn(Math, "random").mockImplementation(createPrng(seed + 1000));
      const pick = <T>(list: readonly T[]): T | undefined =>
        list[Math.floor(random() * list.length)];
      const screen = setUp(seed);
      const { engine, state, orchestrator } = screen;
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
      }
    },
    30_000,
  );
});
