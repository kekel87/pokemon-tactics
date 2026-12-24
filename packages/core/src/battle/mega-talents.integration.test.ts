import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import {
  ALLY_TILE,
  damageTo,
  endTurnsUntil,
  foreseenDamage,
  megaHolderTraits,
  type PlayedMove,
  playMove,
  setupMove,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

type Battle = Pick<PlayedMove, "engine" | "state">;

function megaEvolve({ engine }: Battle) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.MegaEvolve,
    pokemonId: "caster",
  });
}

/** What a move deals to the foe, by the talent of whoever uses it. */
function dealtWith(
  moveId: string,
  abilityId: string | undefined,
  options: Parameters<typeof playMove>[1] = {},
): number {
  const caster = { ...options.caster, ...(abilityId === undefined ? {} : { abilityId }) };
  return foreseenDamage(playMove(moveId, { ...options, caster }));
}

describe.each([
  ["Peau Céleste", "aerilate", "bulbasaur"],
  ["Peau Draconique", "dragonize", "dragonite"],
])("%s", (_name, abilityId, weakId) => {
  it("turns Normal moves into its type, 20% stronger", () => {
    const foe = { definitionId: weakId };
    const plain = dealtWith("tackle", undefined, { foe });
    expect(dealtWith("tackle", abilityId, { foe })).toBeGreaterThan(plain * 2);
  });

  it("leaves the other moves alone", () => {
    expect(dealtWith("ember", abilityId)).toBe(dealtWith("ember", undefined));
  });
});

describe("Aura Protectrice (aura-guard)", () => {
  it("halves contact moves, and only them", () => {
    const foe = { abilityId: "aura-guard" };
    const tackle = dealtWith("tackle", undefined);
    expect(Math.abs(dealtWith("tackle", undefined, { foe }) - tackle / 2)).toBeLessThanOrEqual(1);
    expect(dealtWith("ember", undefined, { foe })).toBe(dealtWith("ember", undefined));
  });

  it("gives way to Brise Moule", () => {
    const foe = { abilityId: "aura-guard" };
    expect(dealtWith("tackle", "mold-breaker", { foe })).toBe(dealtWith("tackle", undefined));
  });
});

describe("Habanéruption (spicy-spray)", () => {
  const foe = { abilityId: "spicy-spray" };
  const burned = [expect.objectContaining({ type: StatusType.Burned })];

  it.each(["tackle", "water-gun"])("burns whoever hits with %s", (moveId) => {
    expect(playMove(moveId, { foe }).caster.statusEffects).toEqual(burned);
  });

  it("does nothing against a move that deals no damage", () => {
    expect(playMove("growl", { foe }).caster.statusEffects).toEqual([]);
  });

  it("can't burn a Fire type", () => {
    const { caster } = playMove("tackle", { foe, caster: { definitionId: "charmander" } });
    expect(caster.statusEffects).toEqual([]);
  });
});

describe("Lévitaboost (eelevate)", () => {
  it("is immune to Ground moves", () => {
    const foe = { abilityId: "eelevate" };
    expect(damageTo(playMove("mud-shot", { foe }).events, "foe")).toBe(0);
  });

  it("raises its best stat by a K.O.", () => {
    const { events } = playMove("tackle", {
      caster: { abilityId: "eelevate" },
      foe: { currentHp: 1 },
      // The battle goes on after the K.O.
      ally: { playerId: PlayerId.Player2 },
    });
    expect(events).toContainEqual(
      expect.objectContaining({
        type: BattleEventType.StatChanged,
        targetId: "caster",
        stages: 1,
      }),
    );
  });
});

describe("Transperceuse (piercing-drill)", () => {
  const guarded: Partial<PokemonInstance> = {
    activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 },
  };

  it("goes through a protection for a quarter of the damage", () => {
    const whole = dealtWith("tackle", "piercing-drill");
    expect(whole).toBe(dealtWith("tackle", undefined));
    const share = dealtWith("tackle", "piercing-drill", { foe: guarded });
    expect(share).toBeGreaterThan(0);
    expect(Math.abs(share - whole / 4)).toBeLessThanOrEqual(1);
  });

  it("is stopped without contact", () => {
    const { events } = playMove("ember", {
      caster: { abilityId: "piercing-drill" },
      foe: guarded,
    });
    expect(damageTo(events, "foe")).toBe(0);
  });
});

describe("Méga-Soleil (mega-sol)", () => {
  it("strengthens its Fire moves and weakens its Water ones, with no sun in the sky", () => {
    const played = playMove("ember", { caster: { abilityId: "mega-sol" } });
    expect(played.state.weather).toBe(Weather.None);
    const inSun = dealtWith("ember", undefined, { weather: Weather.Sun });
    expect(foreseenDamage(played)).toBe(inSun);
    expect(dealtWith("water-gun", "mega-sol")).toBeLessThan(dealtWith("water-gun", undefined));
  });

  it("fires Lance-Soleil at once, even in the rain", () => {
    const options = { weather: Weather.Rain };
    expect(dealtWith("solar-beam", "mega-sol", options)).toBeGreaterThan(0);
  });

  it("heals by two thirds with Synthèse", () => {
    const { caster } = playMove("synthesis", {
      caster: { abilityId: "mega-sol", currentHp: 1 },
      at: { x: 2, y: 2 },
    });
    expect(caster.currentHp).toBeGreaterThan(260);
  });

  it("changes nothing for the others", () => {
    expect(dealtWith("ember", undefined, { foe: { abilityId: "mega-sol" } })).toBe(
      dealtWith("ember", undefined),
    );
  });
});

describe("Saveur Spéciale (special-order)", () => {
  it("raises the Sp. Atk of Méga-Nigirigon as it evolves", () => {
    const battle = setupMove("tackle", {
      caster: megaHolderTraits("tatsugiri", HeldItemId.Tatsugirinite),
    });
    expect(megaEvolve(battle).success).toBe(true);
    expect(battle.state.pokemon.get("caster")?.statStages.spAttack).toBe(1);
  });
});

describe("Souffle Delta (delta-stream)", () => {
  const RAYQUAZA = megaHolderTraits("rayquaza", undefined, {
    moveIds: ["dragon-ascent", "sunny-day"],
  });

  function blowing(options: Parameters<typeof setupMove>[1] = {}) {
    const battle = setupMove("tackle", { ...options, caster: { ...RAYQUAZA, ...options.caster } });
    expect(megaEvolve(battle).success).toBe(true);
    return battle;
  }

  function useMove(
    battle: Battle,
    pokemonId: string,
    moveId: string,
    at: { x: number; y: number },
  ) {
    endTurnsUntil(battle, pokemonId);
    const playerId = battle.state.pokemon.get(pokemonId)?.playerId ?? PlayerId.Player1;
    return battle.engine.submitAction(playerId, {
      kind: ActionKind.UseMove,
      pokemonId,
      moveId,
      targetPosition: at,
    });
  }

  it("needs no stone, leaves the item alone, and raises the wind", () => {
    const battle = blowing({ caster: { heldItemId: HeldItemId.Leftovers } });
    expect(battle.state.weather).toBe(Weather.StrongWinds);
    expect(battle.state.pokemon.get("caster")).toMatchObject({
      definitionId: "rayquaza-mega",
      heldItemId: HeldItemId.Leftovers,
    });
    expect(battle.state.pokemon.get("caster")?.revealedItem).not.toBe(true);
  });

  it("outlasts any count of turns", () => {
    const battle = blowing();
    for (let round = 0; round < 7; round++) {
      endTurnsUntil(battle, "caster");
    }
    expect(battle.state.weather).toBe(Weather.StrongWinds);
  });

  it("gives way to no other weather", () => {
    const battle = blowing({ foe: { moveIds: ["rain-dance"] } });
    useMove(battle, "foe", "rain-dance", { x: 3, y: 2 });
    expect(battle.state.weather).toBe(Weather.StrongWinds);
  });

  it("replaces the weather in place", () => {
    expect(blowing({ weather: Weather.Rain }).state.weather).toBe(Weather.StrongWinds);
  });

  it("falls with its holder", () => {
    const battle = blowing({
      caster: { currentHp: 1 },
      foe: { moveIds: ["tackle"] },
      ally: {},
    });
    const result = useMove(battle, "foe", "tackle", { x: 2, y: 2 });
    expect(result.events).toContainEqual({
      type: BattleEventType.WeatherCleared,
      weather: Weather.StrongWinds,
    });
    expect(battle.state.weather).toBe(Weather.None);
  });

  it.each(["thunder-shock", "ice-shard", "rock-throw"])(
    "takes from %s its edge on the Flying type",
    (moveId) => {
      const effectiveness = (weather: Weather, abilityId?: string) =>
        setupMove(moveId, {
          caster: { abilityId },
          foe: { definitionId: "tornadus" },
          ally: { abilityId: "delta-stream", position: ALLY_TILE },
          weather,
        }).engine.previewMove("caster", moveId, "foe", { x: 3, y: 2 })?.damage?.effectiveness;

      expect(effectiveness(Weather.None)).toBe(2);
      expect(effectiveness(Weather.StrongWinds)).toBe(1);
      expect(effectiveness(Weather.StrongWinds, "cloud-nine")).toBe(2);
    },
  );
});
