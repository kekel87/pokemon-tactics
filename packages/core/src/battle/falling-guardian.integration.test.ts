import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { Weather } from "../enums/weather";
import { setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

const TURNED_AWAY = { foe: Direction.East, ally: Direction.South };
const FACING_THE_CASTER = { foe: Direction.West, ally: Direction.North };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const AT_CASTER = { x: 2, y: 2 };

interface Struck {
  moveId?: string;
  weather?: Weather;
  caster?: Partial<PokemonInstance>;
  covered?: Partial<PokemonInstance>;
  aura?: AuraKind;
}

/** A blast around the caster hits two teammates; `guardian` covers the other one. HP the other loses. */
function lossBeside(
  guardian: "foe" | "ally",
  cover: Partial<PokemonInstance>,
  { moveId = "earthquake", weather = Weather.None, caster = {}, covered = {}, aura }: Struck = {},
): number {
  const other = guardian === "foe" ? "ally" : "foe";
  const { engine, state } = setupMove(moveId, {
    [guardian]: { playerId: PlayerId.Player2, orientation: TURNED_AWAY[guardian] },
    [other]: { playerId: PlayerId.Player2, orientation: FACING_THE_CASTER[other] },
  });
  for (const [id, overrides] of [
    ["caster", caster],
    [guardian, cover],
    [other, covered],
  ] as const) {
    Object.assign(state.pokemon.get(id) ?? {}, overrides);
  }
  state.weather = weather;
  state.weatherTurnsRemaining = 5;
  if (aura) {
    state.auras.push({
      kind: aura,
      casterPokemonId: guardian,
      remainingRounds: 5,
      postedAtAction: 0,
    });
  }
  const { success, events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: AT_CASTER,
  });
  expect(success).toBe(true);
  const isFallen = events.some((event) => event.type === BattleEventType.PokemonKo);
  expect(isFallen).toBe(cover.currentHp === 1);
  const mon = state.pokemon.get(other);
  return mon ? mon.maxHp - mon.currentHp : Number.NaN;
}

describe.each(["foe", "ally"] as const)(
  "a holder (%s) knocked out by the move it weighs on",
  (id) => {
    it.each<[string, Partial<PokemonInstance>, Struck]>([
      ["Garde Amie", { abilityId: "friend-guard" }, {}],
      ["Don Floral", { abilityId: "flower-gift" }, { moveId: "discharge", weather: Weather.Sun }],
      ["Ciel Gris", { abilityId: "cloud-nine" }, { moveId: "surf", weather: Weather.Rain }],
      ["Protection", {}, { aura: AuraKind.Reflect }],
      ["Mur Lumière", {}, { moveId: "discharge", aura: AuraKind.LightScreen }],
    ])("%s still softens the hit on its ally", (_label, cover, struck) => {
      const whileStanding = lossBeside(id, cover, struck);

      expect(lossBeside(id, { ...cover, currentHp: 1 }, struck)).toBe(whileStanding);
      expect(whileStanding).toBeLessThan(lossBeside(id, {}, { ...struck, aura: undefined }));
    });

    it("Garde Large still stops the hit on its ally", () => {
      const activeDefense = { kind: DefensiveKind.WideGuard, appliedAtAction: 0 };

      expect(lossBeside(id, {})).toBeGreaterThan(0);
      expect(lossBeside(id, { activeDefense, currentHp: 1 })).toBe(0);
    });
  },
);

describe.each(["foe", "ally"] as const)("what the first target (%s) does to the attacker", (id) => {
  it("Corps Ardent does not weaken the hit on the other one", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const struck = { moveId: "brutal-swing" };

    expect(lossBeside(id, { abilityId: "flame-body" }, struck)).toBe(lossBeside(id, {}, struck));
  });

  it("Carton Rouge does not turn the hit around an Abri", () => {
    const covered = { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } };
    const caster = { spawnPosition: id === "foe" ? { x: 2, y: 5 } : { x: 5, y: 2 } };

    expect(lossBeside(id, { heldItemId: HeldItemId.RedCard }, { covered, caster })).toBe(0);
  });
});

it.each<[string, string, Struck]>([
  ["Garde Amie", "friend-guard", {}],
  ["Don Floral", "flower-gift", { moveId: "discharge", weather: Weather.Sun }],
])("Brise Moule sees through %s", (_label, abilityId, struck) => {
  const caster = { abilityId: "mold-breaker" };

  expect(lossBeside("foe", { abilityId }, { ...struck, caster })).toBe(
    lossBeside("foe", {}, { ...struck, caster }),
  );
});
