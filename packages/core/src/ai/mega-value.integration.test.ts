import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { TerrainType } from "../enums/terrain-type";
import { ALLY_TILE, FOE_TILE, megaHolderTraits, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { scoreAction } from "./action-scorer";
import { pickAggressiveAction } from "./aggressive-ai";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { asKnown, knownHeldItemId } from "./hidden-info";
import { pickScoredAction } from "./scored-ai";

type Mon = Partial<PokemonInstance>;

const registry = new Map(loadData().moves.map((move) => [move.id, move]));
const PROFILES = { easy: EASY_PROFILE, medium: MEDIUM_PROFILE, hard: HARD_PROFILE };

const mawile = (overrides: Mon = {}) =>
  megaHolderTraits("mawile", HeldItemId.Mawilite, {
    abilityId: "intimidate",
    moveIds: ["play-rough"],
    ...overrides,
  });

/** The kind of the first action the AI picks, the caster being the active mon. */
function firstPick(
  profile: keyof typeof PROFILES,
  options: { caster: Mon; foe?: Mon; ally?: Mon; prepare?: (tile: { terrain: string }) => void },
): string {
  const { engine, state } = setupMove("tackle", options);
  const { x, y } = state.pokemon.get("caster")?.position ?? { x: 0, y: 0 };
  const tile = state.grid[y]?.[x];
  if (tile) {
    options.prepare?.(tile);
  }
  return pickScoredAction(
    engine.getLegalActions(PlayerId.Player1),
    state,
    registry,
    engine,
    PROFILES[profile],
    () => 0,
  ).kind;
}

function scoreOfMega(caster: Mon, ally: Mon, underAlly?: TerrainType): number {
  const { engine, state } = setupMove("tackle", { caster, ally });
  const tile = state.grid[ALLY_TILE.y]?.[ALLY_TILE.x];
  if (tile && underAlly !== undefined) {
    tile.terrain = underAlly;
  }
  return scoreAction(
    { kind: ActionKind.MegaEvolve, pokemonId: "caster" },
    state,
    registry,
    engine,
    HARD_PROFILE,
  );
}

describe("the aggressive AI", () => {
  it.each([
    [TerrainType.Normal, true],
    [TerrainType.DeepWater, false],
  ])("Mega Evolves over %s: %s", (terrain, isTaken) => {
    const { engine, state } = setupMove("tackle", {
      caster: megaHolderTraits("charizard", HeldItemId.CharizarditeX, { moveIds: ["tackle"] }),
    });
    const tile = state.grid[2]?.[2];
    if (tile) {
      tile.terrain = terrain;
    }
    const legal = engine.getLegalActions(PlayerId.Player1);
    const { kind } = pickAggressiveAction(legal, state, registry, () => 0, engine);
    expect(kind === ActionKind.MegaEvolve).toBe(isTaken);
  });
});

describe("an AI holding a Mega Stone", () => {
  it.each(["easy", "medium", "hard"] as const)(
    "Mega Evolves before anything else (%s)",
    (level) => {
      expect(firstPick(level, { caster: mawile() })).toBe(ActionKind.MegaEvolve);
    },
  );

  it.each(["easy", "medium", "hard"] as const)("does not drown for it (%s)", (level) => {
    const caster = megaHolderTraits("charizard", HeldItemId.CharizarditeX, {
      moveIds: ["dragon-claw"],
    });
    const prepare = (tile: { terrain: string }) => {
      tile.terrain = TerrainType.DeepWater;
    };
    expect(firstPick(level, { caster, prepare })).not.toBe(ActionKind.MegaEvolve);
  });

  it("leaves it to the teammate it serves far better", () => {
    const pacifist = mawile({ moveIds: ["splash"] });
    const fighter = mawile();

    expect(scoreOfMega(pacifist, fighter)).toBeLessThan(0);
    expect(scoreOfMega(fighter, pacifist)).toBeGreaterThan(0);
  });

  it("no longer waits for a teammate about to fall", () => {
    expect(scoreOfMega(mawile({ moveIds: ["splash"] }), mawile({ currentHp: 1 }))).toBeGreaterThan(
      0,
    );
  });

  it("does not keep it for a teammate that would drown", () => {
    const pacifist = mawile({ moveIds: ["splash"] });
    const flyer = megaHolderTraits("charizard", HeldItemId.CharizarditeX, {
      moveIds: ["dragon-claw"],
    });

    expect(scoreOfMega(pacifist, flyer)).toBeLessThan(0);
    expect(scoreOfMega(pacifist, flyer, TerrainType.DeepWater)).toBeGreaterThan(0);
  });
});

describe("an AI with Amour Filial", () => {
  const scoreOf = (abilityId: string, moveId = "tackle") => {
    const { engine, state } = setupMove(moveId, {
      caster: { abilityId, currentHp: 100 },
      foe: { heldItemId: HeldItemId.RockyHelmet, revealedItem: true },
    });
    const targetPosition = FOE_TILE;
    return scoreAction(
      { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition },
      state,
      registry,
      engine,
      HARD_PROFILE,
    );
  };

  it("counts the Casque Brut twice when it strikes twice", () => {
    expect(scoreOf("parental-bond")).toBeLessThan(scoreOf("early-bird"));
  });

  it("counts both bites of Croc Fatal", () => {
    expect(scoreOf("parental-bond", "super-fang")).toBeCloseTo(
      1.5 * scoreOf("early-bird", "super-fang"),
    );
  });
});

describe("an AI facing a Mega Stone", () => {
  it.each(["medium", "hard"] as const)("never sees it before it is used (%s)", (level) => {
    const { capabilities } = PROFILES[level];
    const { state } = setupMove("tackle", { foe: mawile() });
    const foe = state.pokemon.get("foe");
    if (!foe) {
      throw new Error("no foe");
    }

    expect(knownHeldItemId(foe, capabilities)).toBeUndefined();
    expect(asKnown(foe, capabilities).megaEvolution).toBeUndefined();
    expect(knownHeldItemId({ ...foe, revealedItem: true }, capabilities)).toBe(HeldItemId.Mawilite);
  });

  it("plays the same whether the foe hides its stone or holds nothing", () => {
    const scores = [HeldItemId.Mawilite, undefined].map((heldItemId) => {
      const { engine, state } = setupMove("knock-off", { foe: mawile({ heldItemId }) });
      return engine
        .getLegalActions(PlayerId.Player1)
        .map((action) => scoreAction(action, state, registry, engine, HARD_PROFILE));
    });
    expect(scores[0]).toEqual(scores[1]);
  });
});
