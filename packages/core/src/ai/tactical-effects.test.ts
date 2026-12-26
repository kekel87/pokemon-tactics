import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import {
  ALLY_TILE,
  CASTER_TILE,
  FOE_TILE,
  MockBattle,
  MockPokemon,
  setupMove,
  volatile,
  ZERO_STAT_STAGES,
} from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

type Board = Partial<Record<"caster" | "foe" | "ally", Partial<PokemonInstance>>>;

function score(
  moveId: string,
  targetPosition: Position,
  board: Board = {},
  profile: AiProfile = HARD_PROFILE,
  prepare: (state: BattleState) => void = () => undefined,
): number {
  const { engine, state } = setupMove(moveId, board);
  prepare(state);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition },
    state,
    MOVES,
    engine,
    profile,
  );
}

const stages = (changes: Partial<PokemonInstance["statStages"]>) => ({
  statStages: { ...MockPokemon.base.statStages, ...changes },
});
const withStatus = (type: StatusType) => ({ statusEffects: [{ type, remainingTurns: null }] });

describe("the AI and Stockage", () => {
  it("stores up to three charges", () => {
    expect(score("stockpile", CASTER_TILE)).toBeGreaterThan(0);
    expect(score("stockpile", CASTER_TILE, { caster: { stockpileCount: 3 } })).toBe(-1);
  });

  it("strikes rather than stores when a foe is within reach", () => {
    expect(score("stockpile", CASTER_TILE, { caster: { moveIds: ["stockpile", "tackle"] } })).toBe(
      -1,
    );
  });

  it("swallows them once hurt, all the better with more charges", () => {
    const swallow = (stockpileCount: number, currentHp: number) =>
      score("swallow", CASTER_TILE, { caster: { stockpileCount, currentHp, maxHp: 100 } });

    expect(swallow(0, 20)).toBe(-1);
    expect(swallow(2, 100)).toBe(-1);
    expect(swallow(1, 20)).toBeGreaterThan(0);
    expect(swallow(3, 20)).toBeGreaterThan(swallow(1, 20));
  });
});

it("plays Extravaillance, above all with a status to cure", () => {
  const healthy = score("take-heart", CASTER_TILE);
  const burned = score("take-heart", CASTER_TILE, { caster: withStatus(StatusType.Burned) });

  expect(healthy).toBeGreaterThan(0);
  expect(burned).toBeGreaterThan(healthy);
});

it.each(["coaching", "aromatic-mist"])("boosts an ally that can use it: %s", (moveId) => {
  const maxed = stages({ attack: 6, defense: 6, spDefense: 6 });

  expect(score(moveId, ALLY_TILE, { ally: {} })).toBeGreaterThan(0);
  expect(score(moveId, ALLY_TILE, { ally: maxed })).toBe(-1);
  expect(score(moveId, ALLY_TILE, { ally: { abilityId: "contrary" } })).toBe(-1);
});

it("keeps Piège de Venin for poisoned foes", () => {
  const poisoned = withStatus(StatusType.Poisoned);
  const drained = { ...poisoned, ...stages({ attack: -6, spAttack: -6, speed: -6 }) };
  const play = (foe: Partial<PokemonInstance>) => score("venom-drench", FOE_TILE, { foe });

  expect(play(poisoned)).toBeGreaterThan(0);
  expect(play({})).toBe(-1);
  expect(play(drained)).toBe(-1);
  expect(play({ ...poisoned, substituteHp: 50 })).toBe(-1);
});

it("leaves the ability kept by a Garde-Talent alone", () => {
  const levitating = { abilityId: "levitate" };
  const play = (moveId: string, foe: Partial<PokemonInstance>, caster = {}) =>
    score(moveId, FOE_TILE, { caster, foe: { ...levitating, ...foe } });
  const shielded = { heldItemId: HeldItemId.AbilityShield };

  expect(play("gastro-acid", {})).toBeGreaterThan(0);
  expect(play("gastro-acid", shielded)).toBe(-1);
  expect(play("role-play", {}, shielded)).toBe(-1);
  expect(play("skill-swap", {}, shielded)).toBe(-1);
});

it("keeps Cage Éclair off a Ground type", () => {
  const ground = { typeOverride: [PokemonType.Ground] };
  const holder = { ...ground, heldItemId: HeldItemId.RingTarget };

  expect(score("thunder-wave", FOE_TILE, { foe: {} })).toBeGreaterThan(0);
  expect(score("thunder-wave", FOE_TILE, { foe: ground })).toBeLessThanOrEqual(0);
  expect(score("thunder-wave", FOE_TILE, { foe: holder })).toBeGreaterThan(0);
});

it("leaves Faux-Chage aside once a single HP is left", () => {
  expect(score("false-swipe", FOE_TILE, { foe: { currentHp: 2 } })).toBeGreaterThan(0);
  expect(score("false-swipe", FOE_TILE, { foe: { currentHp: 1 } })).toBeLessThanOrEqual(0);
});

it("throws an item with Dégommage only when it pays", () => {
  const play = (heldItemId: HeldItemId, foe: Partial<PokemonInstance> = {}) =>
    score("fling", FOE_TILE, { caster: { heldItemId }, foe });

  expect(play(HeldItemId.IronBall)).toBeGreaterThan(0);
  expect(play(HeldItemId.Leftovers)).toBeLessThan(0);
  expect(play(HeldItemId.Leftovers, { currentHp: 1 })).toBeGreaterThan(0);
});

it("lets go of a boost or a heal that would do nothing", () => {
  const contrary = { abilityId: "contrary" };
  const blocked = {
    ...volatile(StatusType.HealBlocked),
    currentHp: 20,
    maxHp: 100,
    stockpileCount: 3,
  };

  expect(score("swallow", CASTER_TILE, { caster: blocked })).toBe(-1);
  expect(score("stockpile", CASTER_TILE, { caster: contrary })).toBe(-1);
  expect(score("swords-dance", CASTER_TILE, { caster: contrary })).toBe(-1);
  expect(score("stockpile", CASTER_TILE, { caster: stages({ defense: 6, spDefense: 6 }) })).toBe(
    -1,
  );
  expect(
    score("venom-drench", FOE_TILE, { foe: { ...withStatus(StatusType.Poisoned), ...contrary } }),
  ).toBe(-1);
});

it("still cures itself with Extravaillance once its stages are maxed", () => {
  const maxed = stages({ spAttack: 6, spDefense: 6 });
  const burned = { ...maxed, ...withStatus(StatusType.Burned) };

  expect(score("take-heart", CASTER_TILE, { caster: burned })).toBeGreaterThan(0);
  expect(score("take-heart", CASTER_TILE, { caster: maxed })).toBe(-1);
});

it.each([
  ["no attack", []],
  ["an attack within reach", ["tackle"]],
])("would rather boost an ally than end its turn: %s", (_label, attacks) => {
  const board = { caster: { moveIds: ["coaching", ...attacks] }, ally: {} };
  const { engine, state } = setupMove("coaching", board);
  const endTurn = Math.max(
    ...Object.values(Direction).map((direction) =>
      scoreAction(
        { kind: ActionKind.EndTurn, pokemonId: "caster", direction },
        state,
        MOVES,
        engine,
        HARD_PROFILE,
      ),
    ),
  );

  expect(score("coaching", ALLY_TILE, board)).toBeGreaterThan(endTurn);
});

it("only howls for allies whose Attack can rise", () => {
  expect(score("howl", CASTER_TILE)).toBeGreaterThan(0);
  expect(score("howl", CASTER_TILE, { caster: stages({ attack: 6 }) })).toBe(-1);
  expect(score("howl", CASTER_TILE, { caster: { abilityId: "contrary" } })).toBe(-1);
});

it("doesn't heal an ally under Anti-Soin", () => {
  const hurt = { currentHp: 20, maxHp: 100 };

  expect(score("heal-pulse", ALLY_TILE, { ally: hurt })).toBeGreaterThan(0);
  expect(
    score("heal-pulse", ALLY_TILE, { ally: { ...hurt, ...volatile(StatusType.HealBlocked) } }),
  ).toBe(0);
});

it("reads the zone a dash strikes from, however short its aim", () => {
  const far = { x: CASTER_TILE.x + 3, y: CASTER_TILE.y };
  const zone = { x: far.x - 1, y: far.y };
  const { engine, state } = setupMove("volt-tackle", { foe: { position: far } });
  const aimAt = (targetPosition: Position) =>
    scoreAction(
      { kind: ActionKind.UseMove, pokemonId: "caster", moveId: "volt-tackle", targetPosition },
      state,
      MOVES,
      engine,
      HARD_PROFILE,
    );

  const near = { x: CASTER_TILE.x + 1, y: CASTER_TILE.y };
  const withoutZone = aimAt(far);
  state.fieldTerrains = [
    {
      kind: FieldTerrain.Electric,
      casterId: "caster",
      tiles: [zone],
      anchor: zone,
      remainingTurns: 5,
    },
  ];

  expect(aimAt(far)).toBeGreaterThan(withoutZone);
  expect(aimAt(near)).toBe(aimAt(far));
});

it.each([
  ["howl", CASTER_TILE],
  ["acupressure", ALLY_TILE],
  ["helping-hand", ALLY_TILE],
])("strikes rather than boosts on Facile: %s", (moveId, tile) => {
  const board = {
    caster: { moveIds: [moveId, "thunderbolt"] },
    foe: { typeOverride: [PokemonType.Water], currentHp: 200, maxHp: 200 },
    ally: {},
  };

  const strike = score("thunderbolt", FOE_TILE, board, EASY_PROFILE);

  expect(strike).toBeGreaterThan(score(moveId, tile, board, EASY_PROFILE));
});

it.each(["acupressure", "helping-hand"])("settles for a small boost near a foe: %s", (moveId) => {
  const near = { caster: { moveIds: [moveId, "tackle"] }, ally: {} };
  const unarmed = { caster: { moveIds: [moveId] }, ally: {} };

  expect(score(moveId, ALLY_TILE, near, MEDIUM_PROFILE)).toBeLessThan(
    score(moveId, ALLY_TILE, unarmed, MEDIUM_PROFILE),
  );
});

it("spares an ally with Contraire from Acupression", () => {
  expect(score("acupressure", ALLY_TILE, { ally: {} })).toBeGreaterThan(0);
  expect(score("acupressure", ALLY_TILE, { ally: { abilityId: "contrary" } })).toBe(-1);
});

const frail = { currentHp: 100, maxHp: 100 };
const combatStats = (changes: Partial<PokemonInstance["combatStats"]>) => ({
  combatStats: { ...MockPokemon.base.combatStats, ...changes },
});
const armed = (moveId: string, attack: string, more: Partial<PokemonInstance> = {}) => ({
  ...frail,
  moveIds: [moveId, attack],
  ...more,
});

it("soaks a foe that resists its attacks, not one that already fears them", () => {
  const play = (type: PokemonType) =>
    score("soak", FOE_TILE, {
      caster: armed("soak", "energy-ball"),
      foe: { ...frail, typeOverride: [type] },
    });

  expect(play(PokemonType.Steel)).toBeGreaterThan(0);
  expect(play(PokemonType.Ground)).toBe(-1);
  expect(play(PokemonType.Water)).toBe(-1);
});

it("doesn't soak a foe behind a Clone or about to be knocked out", () => {
  const caster = armed("soak", "energy-ball");
  const steel = { ...frail, typeOverride: [PokemonType.Steel] };

  expect(score("soak", FOE_TILE, { caster, foe: { ...steel, substituteHp: 50 } })).toBe(-1);
  expect(score("soak", FOE_TILE, { caster, foe: { ...steel, currentHp: 1 } })).toBe(-1);
});

it("shares its defences with a sturdier foe only", () => {
  const play = (own: number, others: number) =>
    score("guard-split", FOE_TILE, {
      caster: armed("guard-split", "toxic", combatStats({ defense: own })),
      foe: { ...frail, moveIds: ["body-slam"], ...combatStats({ defense: others }) },
    });

  expect(play(30, 200)).toBeGreaterThan(0);
  expect(play(200, 30)).toBe(-1);
  expect(play(80, 80)).toBe(-1);
});

it("shares its strength with a stronger foe only", () => {
  const play = (own: number, others: number) =>
    score("power-split", FOE_TILE, {
      caster: armed("power-split", "tackle", combatStats({ attack: own })),
      foe: { ...frail, moveIds: ["tackle"], ...combatStats({ attack: others }) },
    });

  expect(play(30, 200)).toBeGreaterThan(0);
  expect(play(200, 30)).toBe(-1);
});

it("swaps Attack and Defense with Astuce Force when that hits harder, and never back", () => {
  const play = (attack: number, defense: number) =>
    score("power-trick", CASTER_TILE, {
      caster: armed("power-trick", "tackle", combatStats({ attack, defense })),
      foe: frail,
    });

  expect(play(30, 200)).toBeGreaterThan(0);
  expect(play(200, 30)).toBe(-1);
});

it("takes the type of its first move with Conversion for the damage it adds", () => {
  const play = (typeOverride: PokemonType[], foe: Partial<PokemonInstance> = {}) =>
    score("conversion", CASTER_TILE, {
      caster: { ...frail, moveIds: ["thunderbolt", "conversion"], typeOverride },
      foe: { ...frail, ...foe },
    });

  expect(play([PokemonType.Normal])).toBeGreaterThan(0);
  expect(play([PokemonType.Electric])).toBe(-1);
  expect(play([PokemonType.Normal], { moveIds: ["earthquake"] })).toBe(-1);
});

it("resists the last blow with Conversion 2, once", () => {
  const play = (type: PokemonType, lastUsedMoveId?: string) =>
    score("conversion-2", FOE_TILE, {
      caster: { ...frail, typeOverride: [type] },
      foe: { ...frail, moveIds: ["flamethrower"], ...(lastUsedMoveId && { lastUsedMoveId }) },
    });

  expect(play(PokemonType.Grass, "flamethrower")).toBeGreaterThan(0);
  expect(play(PokemonType.Water, "flamethrower")).toBe(-1);
  expect(play(PokemonType.Grass)).toBe(-1);
});

it("copies the types of a foe that resists itself with Copie-Type", () => {
  const play = (typeOverride: PokemonType[]) =>
    score("reflect-type", FOE_TILE, {
      caster: { ...frail, typeOverride },
      foe: { ...frail, moveIds: ["flamethrower"], typeOverride: [PokemonType.Fire] },
    });

  expect(play([PokemonType.Grass])).toBeGreaterThan(0);
  expect(play([PokemonType.Water])).toBe(-1);
  expect(play([PokemonType.Fire])).toBe(-1);
});

it("blends in with Camouflage to lose a weakness", () => {
  const play = (typeOverride: PokemonType[]) =>
    score("camouflage", CASTER_TILE, {
      caster: { ...frail, typeOverride },
      foe: { ...frail, moveIds: ["flamethrower"] },
    });

  expect(play([PokemonType.Grass])).toBeGreaterThan(0);
  expect(play([PokemonType.Water])).toBe(-1);
  expect(play([PokemonType.Normal])).toBe(-1);
});

it("copies a move with Copie only if it hits harder than its own", () => {
  const play = (lastUsedMoveId: string | undefined, own: string) =>
    score("mimic", FOE_TILE, {
      caster: armed("mimic", own),
      foe: { ...frail, ...(lastUsedMoveId && { lastUsedMoveId }) },
    });

  expect(play("flamethrower", "tackle")).toBeGreaterThan(0);
  expect(play("tackle", "flamethrower")).toBe(-1);
  expect(play("growl", "tackle")).toBe(-1);
  expect(play(undefined, "tackle")).toBe(-1);
});

it("hands over its ability with Ten-Danse against a better one it knows of", () => {
  const play = (own: string, foe: Partial<PokemonInstance>, profile = HARD_PROFILE) =>
    score("entrainment", FOE_TILE, { caster: { abilityId: own }, foe }, profile);

  expect(play("run-away", { abilityId: "huge-power" })).toBeGreaterThan(0);
  expect(play("huge-power", { abilityId: "run-away" })).toBe(-1);
  expect(play("truant", { abilityId: "huge-power" })).toBe(-1);
  expect(play("klutz", { heldItemId: HeldItemId.Leftovers })).toBeGreaterThan(0);
  expect(play("klutz", {})).toBe(-1);
  expect(play("run-away", { abilityId: "huge-power" }, MEDIUM_PROFILE)).toBe(-1);
  expect(
    play("run-away", { abilityId: "huge-power", revealedAbility: true }, MEDIUM_PROFILE),
  ).toBeGreaterThan(0);
});

it("passes its status on with Échange Psy to a foe that suffers from it", () => {
  const poisoned = withStatus(StatusType.Poisoned);
  const play = (caster: Partial<PokemonInstance>, foe: Partial<PokemonInstance> = {}) =>
    score("psycho-shift", FOE_TILE, { caster, foe });

  expect(play(poisoned)).toBeGreaterThan(0);
  expect(play({})).toBe(-1);
  expect(play(poisoned, withStatus(StatusType.Burned))).toBe(-1);
  expect(play(poisoned, { typeOverride: [PokemonType.Steel] })).toBe(-1);
  expect(play(poisoned, { abilityId: "poison-heal" })).toBe(-1);
  expect(play({ ...poisoned, abilityId: "poison-heal" })).toBe(-1);
});

it("delays a foe with À la Queue when an ally can play first", () => {
  const speed = (value: number) => ({
    baseStats: { ...MockPokemon.base.baseStats, speed: value },
    ...combatStats({ speed: value }),
  });
  const foe = speed(200);

  expect(score("quash", FOE_TILE, { foe, ally: speed(20) })).toBeGreaterThan(0);
  expect(score("quash", FOE_TILE, { foe: speed(20), ally: speed(200) })).toBe(-1);
  expect(score("quash", FOE_TILE, { foe })).toBe(-1);
  expect(
    score("quash", FOE_TILE, {
      foe: { ...foe, quashedAtAction: 5, lastActedAtAction: 4 },
      ally: speed(20),
    }),
  ).toBe(-1);
});

it("leaves a Clone with Queulonage to a boosted ally only", () => {
  const boosted = stages({ attack: 2 });
  const play = (caster: Partial<PokemonInstance>, ally: Partial<PokemonInstance>) =>
    score("shed-tail", ALLY_TILE, { caster, ally });

  expect(play({}, boosted)).toBeGreaterThan(0);
  expect(play({}, {})).toBe(-1);
  expect(play({}, { ...boosted, substituteHp: 50 })).toBe(-1);
  expect(play({ currentHp: 150 }, boosted)).toBe(-1);
  expect(play({ moveIds: ["shed-tail", "tackle"] }, boosted)).toBe(-1);
});

it.each<[string, Partial<PokemonInstance>, Partial<PokemonInstance>]>([
  ["soak", {}, { typeOverride: [PokemonType.Steel] }],
  ["guard-split", combatStats({ defense: 20 }), combatStats({ defense: 300 })],
  ["power-split", combatStats({ attack: 20 }), combatStats({ attack: 300 })],
  ["mimic", {}, { lastUsedMoveId: "hyper-beam" }],
])("prefers a good attack: %s", (moveId, caster, foe) => {
  const board = {
    caster: { ...frail, moveIds: [moveId, "aura-sphere"], ...caster },
    foe: { currentHp: 120, maxHp: 120, moveIds: ["body-slam"], ...foe },
  };

  expect(score("aura-sphere", FOE_TILE, board)).toBeGreaterThan(score(moveId, FOE_TILE, board));
});

it("leaves the board as it found it", () => {
  const { engine, state } = setupMove("mimic", { foe: { lastUsedMoveId: "flamethrower" } });
  const before = structuredClone([...state.pokemon]);

  scoreAction(
    {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "mimic",
      targetPosition: FOE_TILE,
    },
    state,
    MOVES,
    engine,
    HARD_PROFILE,
  );

  expect([...state.pokemon]).toEqual(before);
});

it("minds the swamp only when it can suffer from it", () => {
  const swamp = { x: CASTER_TILE.x, y: CASTER_TILE.y - 1 };
  const stepInto = (caster: Partial<PokemonInstance>) => {
    const { engine, state } = setupMove("tackle", { caster });
    MockBattle.setTile(state, swamp.x, swamp.y, { terrain: TerrainType.Swamp });
    return scoreAction(
      { kind: ActionKind.Move, pokemonId: "caster", path: [swamp] },
      state,
      MOVES,
      engine,
      MEDIUM_PROFILE,
    );
  };
  const plain = stepInto({});

  expect(stepInto({ heldItemId: HeldItemId.HeavyDutyBoots })).toBeGreaterThan(plain);
  expect(stepInto({ heldItemId: HeldItemId.PechaBerry })).toBeGreaterThan(plain);
  expect(stepInto({ heldItemId: HeldItemId.Leftovers })).toBe(plain);
  expect(stepInto({ abilityId: "poison-heal" })).toBeGreaterThan(plain);
  expect(stepInto({ abilityId: "klutz", heldItemId: HeldItemId.PechaBerry })).toBe(plain);
});

const standingOn = (terrain: TerrainType) => (state: BattleState) =>
  MockBattle.setTile(state, CASTER_TILE.x, CASTER_TILE.y, { terrain });

it("keeps the type that keeps it alive on its tile", () => {
  const tentacruel = {
    caster: { ...frail, definitionId: "tentacruel", moveIds: ["reflect-type", "toxic"] },
    foe: { ...frail, definitionId: "alakazam", moveIds: ["psychic"] },
  };
  const copyOn = (terrain: TerrainType) =>
    score("reflect-type", FOE_TILE, tentacruel, HARD_PROFILE, standingOn(terrain));

  expect(copyOn(TerrainType.Normal)).toBeGreaterThan(0);
  expect(copyOn(TerrainType.DeepWater)).toBe(-1);

  const mothim = {
    caster: { ...frail, definitionId: "mothim", moveIds: ["camouflage", "toxic"] },
    foe: { definitionId: "golem", moveIds: ["rock-slide"] },
  };
  const blendOn = (terrain: TerrainType) =>
    score("camouflage", CASTER_TILE, mothim, HARD_PROFILE, standingOn(terrain));

  expect(blendOn(TerrainType.Normal)).toBeGreaterThan(0);
  expect(blendOn(TerrainType.DeepWater)).toBeGreaterThan(0);
  expect(blendOn(TerrainType.Obstacle)).toBe(-1);
});

it("counts only the blows that hurt", () => {
  const soakRaichu = (abilityId: string) =>
    score("soak", FOE_TILE, {
      caster: { currentHp: 200, maxHp: 200, definitionId: "seaking", abilityId },
      foe: { definitionId: "raichu", moveIds: ["thunderbolt"] },
    });
  const soakHypno = (moveId: string) =>
    score("soak", FOE_TILE, {
      caster: { ...frail, definitionId: "slowbro" },
      foe: { definitionId: "hypno", moveIds: [moveId] },
    });

  expect(soakRaichu("swift-swim")).toBeGreaterThan(0);
  expect(soakRaichu("lightning-rod")).toBe(-1);
  expect(soakHypno("psychic")).toBeGreaterThan(0);
  expect(soakHypno("dream-eater")).toBe(-1);
});

it("doesn't copy an attack that its target absorbs", () => {
  const copy = (abilityId: string, profile = HARD_PROFILE) =>
    score(
      "mimic",
      FOE_TILE,
      { caster: armed("mimic", "toxic"), foe: { abilityId, lastUsedMoveId: "surf" } },
      profile,
    );

  expect(copy("run-away")).toBeGreaterThan(0);
  expect(copy("water-absorb")).toBe(-1);
  expect(copy("water-absorb", MEDIUM_PROFILE)).toBe(copy("run-away", MEDIUM_PROFILE));
});

it.each<[string, Partial<PokemonInstance>]>([
  ["Abri", { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } }],
  ["Tunnel", { semiInvulnerableState: "burrowing" }],
])("looks past %s, gone by the next turn", (_label, passing) => {
  const trick = (foe: Partial<PokemonInstance>) =>
    score("power-trick", CASTER_TILE, {
      caster: armed("power-trick", "tackle", combatStats({ attack: 30, defense: 200 })),
      foe,
    });

  expect(trick({})).toBeGreaterThan(0);
  expect(trick(passing)).toBe(trick({}));
});

it("ignores the hidden ability of a foe standing by", () => {
  const board = {
    caster: { ...frail, moveIds: ["soak", "energy-ball"] },
    foe: { ...frail, typeOverride: [PokemonType.Steel] },
  };
  const beside = (abilityId: string, revealedAbility: boolean, profile: AiProfile) =>
    score("soak", FOE_TILE, board, profile, (state) => {
      const guard = MockPokemon.fresh(MockPokemon.base, {
        id: "guard",
        playerId: PlayerId.Player2,
        position: { x: FOE_TILE.x + 1, y: FOE_TILE.y },
        abilityId,
        revealedAbility,
      });
      state.pokemon.set(guard.id, guard);
    });

  expect(beside("friend-guard", false, MEDIUM_PROFILE)).toBe(
    beside("run-away", false, MEDIUM_PROFILE),
  );
  expect(beside("friend-guard", true, MEDIUM_PROFILE)).toBeLessThan(
    beside("run-away", true, MEDIUM_PROFILE),
  );
});

it.each(["soak", "guard-split", "power-split", "mimic", "reflect-type", "conversion-2"])(
  "never aims %s at an ally or an empty tile, not even on Facile",
  (moveId) => {
    const empty = { x: CASTER_TILE.x - 1, y: CASTER_TILE.y };

    expect(score(moveId, ALLY_TILE, { ally: {} }, EASY_PROFILE)).toBe(-1);
    expect(score(moveId, empty, {}, EASY_PROFILE)).toBe(-1);
  },
);

it("puts a good attack before Échange Psy", () => {
  const board = {
    caster: {
      definitionId: "xatu",
      moveIds: ["psycho-shift", "psychic"],
      ...withStatus(StatusType.Poisoned),
    },
    foe: { currentHp: 80, maxHp: 80 },
  };
  const compare = (profile: AiProfile) =>
    score("psychic", FOE_TILE, board, profile) - score("psycho-shift", FOE_TILE, board, profile);

  expect(compare(HARD_PROFILE)).toBeGreaterThan(0);
  expect(compare(MEDIUM_PROFILE)).toBeGreaterThan(0);
});

it("trusts its item against the swamp only where it works", () => {
  const swamp = { x: CASTER_TILE.x, y: CASTER_TILE.y - 1 };
  const stepInto = (
    heldItemId: HeldItemId | undefined,
    foe: Partial<PokemonInstance> = {},
    hasMagicRoom = false,
  ) => {
    const { engine, state } = setupMove("tackle", {
      caster: heldItemId === undefined ? {} : { heldItemId },
      foe,
    });
    MockBattle.setTile(state, swamp.x, swamp.y, { terrain: TerrainType.Swamp });
    if (hasMagicRoom) {
      state.fieldGlobalZones = [
        {
          kind: FieldGlobalKind.MagicRoom,
          casterId: "foe",
          tiles: [swamp],
          anchor: swamp,
          remainingTurns: 5,
        },
      ];
    }
    return scoreAction(
      { kind: ActionKind.Move, pokemonId: "caster", path: [swamp] },
      state,
      MOVES,
      engine,
      MEDIUM_PROFILE,
    );
  };
  const plain = stepInto(undefined);
  const known = { abilityId: "unnerve", revealedAbility: true };

  expect(stepInto(HeldItemId.HeavyDutyBoots)).toBeGreaterThan(plain);
  expect(stepInto(HeldItemId.HeavyDutyBoots, {}, true)).toBe(plain);
  expect(stepInto(HeldItemId.PechaBerry, known)).toBe(plain);
  expect(stepInto(HeldItemId.LumBerry, known)).toBe(plain);
  expect(stepInto(HeldItemId.HeavyDutyBoots, known)).toBeGreaterThan(plain);
  expect(stepInto(HeldItemId.PechaBerry, { abilityId: "unnerve" })).toBeGreaterThan(plain);
});

const bestPass = (
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance>,
  profile: AiProfile,
) => {
  const { engine, state } = setupMove("tackle", { caster, foe });
  return Math.max(
    ...Object.values(Direction).map((direction) =>
      scoreAction(
        { kind: ActionKind.EndTurn, pokemonId: "caster", direction },
        state,
        MOVES,
        engine,
        profile,
      ),
    ),
  );
};

describe("an attack that the foe resists", () => {
  const steel = { typeOverride: [PokemonType.Steel] };

  it.each([
    ["Difficile", HARD_PROFILE],
    ["Moyenne", MEDIUM_PROFILE],
  ])("beats passing, and keeps its rank among the attacks: %s", (_label, profile) => {
    const play = (moveId: string) => score(moveId, FOE_TILE, { foe: steel }, profile);

    expect(play("absorb")).toBeGreaterThan(bestPass({}, steel, profile));
    expect(play("energy-ball")).toBeGreaterThan(play("absorb"));
    expect(play("aura-sphere")).toBeGreaterThan(play("energy-ball"));
  });

  it("stays behind a better one that takes two turns", () => {
    const play = (moveId: string) =>
      score(moveId, FOE_TILE, { foe: { typeOverride: [PokemonType.Flying] } }, MEDIUM_PROFILE);

    expect(play("razor-wind")).toBeGreaterThan(play("leech-life"));
  });

  it("isn't worth fainting for, nor hurting an ally", () => {
    const pass = bestPass({}, steel, HARD_PROFILE);
    const doubleEdge = (currentHp: number) =>
      score("double-edge", FOE_TILE, { caster: { currentHp }, foe: steel });
    const surfNextTo = (ally?: Partial<PokemonInstance>) =>
      score("surf", CASTER_TILE, {
        foe: { typeOverride: [PokemonType.Water, PokemonType.Dragon] },
        ...(ally && { ally }),
      });

    expect(doubleEdge(400)).toBeGreaterThan(pass);
    expect(doubleEdge(1)).toBeLessThan(pass);
    expect(surfNextTo()).toBeGreaterThan(pass);
    expect(surfNextTo({})).toBeLessThan(pass);
  });
});

describe("a Protéen holder that takes the type of its move first", () => {
  it.each(["camouflage", "conversion"])("doesn't play %s, bound to fail", (moveId) => {
    const play = (abilityId: string) =>
      score(moveId, CASTER_TILE, {
        caster: { ...armed(moveId, "toxic"), abilityId, typeOverride: [PokemonType.Grass] },
        foe: { ...frail, moveIds: ["flamethrower"] },
      });

    expect(play("overgrow")).toBeGreaterThan(0);
    expect(play("protean")).toBe(-1);
  });

  it("counts the type that Détrempage gives it", () => {
    const play = (abilityId: string) =>
      score("soak", FOE_TILE, {
        caster: { ...armed("soak", "energy-ball"), abilityId, typeOverride: [PokemonType.Grass] },
        foe: { ...frail, moveIds: ["giga-drain"], typeOverride: [PokemonType.Steel] },
      });

    expect(play("overgrow")).toBeGreaterThan(0);
    expect(play("protean")).toBeLessThan(play("overgrow"));
  });
});

it("walks into the swamp when Vaccin protects it", () => {
  const swamp = { x: CASTER_TILE.x, y: CASTER_TILE.y - 1 };
  const stepInto = (abilityId?: string) => {
    const { engine, state } = setupMove("tackle", { caster: { abilityId } });
    MockBattle.setTile(state, swamp.x, swamp.y, { terrain: TerrainType.Swamp });
    return scoreAction(
      { kind: ActionKind.Move, pokemonId: "caster", path: [swamp] },
      state,
      MOVES,
      engine,
      MEDIUM_PROFILE,
    );
  };

  expect(stepInto("immunity")).toBeGreaterThan(stepInto());
  expect(stepInto("water-veil")).toBe(stepInto());
});

describe.each([
  ["Difficile", HARD_PROFILE],
  ["Moyenne", MEDIUM_PROFILE],
])("a resisted attack that serves the foe: %s", (_label, profile) => {
  const FIT = { currentHp: 200, maxHp: 200, moveIds: ["tackle"], revealedAbility: true };
  const guard = (kind: DefensiveKind) => ({ activeDefense: { kind, appliedAtAction: 0 } });
  const frozen = withStatus(StatusType.Frozen);
  const play = (
    moveId: string,
    foe: Partial<PokemonInstance>,
    caster: Partial<PokemonInstance> = {},
  ) =>
    score(
      moveId,
      FOE_TILE,
      {
        caster: { currentHp: 200, maxHp: 200, definitionId: "porygon2", ...caster },
        foe: { ...FIT, revealedItem: true, ...foe },
      },
      profile,
    );
  const pass = bestPass({}, {}, profile);

  it.each<[string, string, Partial<PokemonInstance>]>([
    ["Riposte", "body-slam", { definitionId: "snorlax", ...guard(DefensiveKind.Counter) }],
    [
      "Voile Miroir",
      "energy-ball",
      { definitionId: "snorlax", ...guard(DefensiveKind.MirrorCoat) },
    ],
    ["Fulmifer", "tackle", { definitionId: "snorlax", ...guard(DefensiveKind.MetalBurst) }],
    ["Casque Brut", "fury-attack", { definitionId: "steelix", heldItemId: HeldItemId.RockyHelmet }],
    ["Peau Dure", "tackle", { definitionId: "steelix", abilityId: "rough-skin" }],
    ["gel", "ember", { definitionId: "kingdra", ...frozen }],
    ["Cœur Noble", "bite", { definitionId: "lucario", abilityId: "justified" }],
    ["Phobique", "lick", { definitionId: "umbreon", abilityId: "rattled" }],
    ["Corps Ardent", "tackle", { definitionId: "magcargo", abilityId: "flame-body" }],
    ["Frénésie", "tackle", { definitionId: "steelix", ...volatile(StatusType.Raging) }],
  ])("isn't worth more than passing against %s", (_name, moveId, foe) => {
    expect(play(moveId, foe)).toBeLessThan(pass);
  });

  it("isn't worth weakening oneself, as with Surchauffe", () => {
    const kingdra = { definitionId: "kingdra" };

    expect(play("overheat", kingdra)).toBeLessThan(pass);
    expect(play("flamethrower", kingdra)).toBeGreaterThan(pass);
  });

  it("isn't worth throwing its Restes away with Dégommage", () => {
    const steelix = { definitionId: "steelix" };

    expect(play("fling", steelix, { heldItemId: HeldItemId.Leftovers })).toBeLessThan(pass);
  });

  it("counts what Suintement takes back, except from Garde Magik", () => {
    const ooze = { definitionId: "tentacruel", abilityId: "liquid-ooze" };
    const drain = (currentHp: number, abilityId?: string) =>
      play("leech-life", ooze, { currentHp, abilityId });

    expect(drain(5)).toBeLessThan(pass);
    expect(drain(200)).toBeLessThan(drain(200, "magic-guard"));
    expect(drain(5, "magic-guard")).toBeGreaterThan(pass);
  });

  it("doesn't know a talent it hasn't seen", () => {
    const secret = { definitionId: "lucario", abilityId: "justified", revealedAbility: false };

    expect(play("bite", secret) > pass).toBe(!profile.capabilities.seesHiddenInfo);
  });

  it("thaws a foe no sooner than it hits another way", () => {
    const kingdra = { definitionId: "kingdra", ...frozen };

    expect(play("surf", kingdra)).toBeGreaterThan(play("scald", kingdra));
  });

  it("isn't worth the crash of Pied Voltige when that is fatal", () => {
    const alakazam = { definitionId: "alakazam" };

    expect(play("high-jump-kick", alakazam, { currentHp: 50 })).toBeLessThan(pass);
    expect(play("high-jump-kick", alakazam)).toBeGreaterThan(pass);
  });

  it("isn't worth starting Mitra-Poing for a foe that can interrupt it", () => {
    const start = (moveIds: string[]) => play("focus-punch", { definitionId: "alakazam", moveIds });

    expect(start(["growl"])).toBeGreaterThan(pass);
    expect(start(["tackle"])).toBeLessThanOrEqual(0.41);
  });

  it("isn't a hit at all on a foe in the air", () => {
    const magnitude = (typeOverride: PokemonType[]) => play("earthquake", { typeOverride });

    expect(magnitude([PokemonType.Flying, PokemonType.Grass])).toBeLessThan(pass);
    expect(magnitude([PokemonType.Grass])).toBeGreaterThan(pass);
  });
});

describe("the AI and Malédiction", () => {
  const curse = (attack: number, defense: number) =>
    score("curse", CASTER_TILE, {
      caster: { statStages: { ...ZERO_STAT_STAGES, attack, defense } },
    });

  it("stops once it has nothing left to gain from it", () => {
    expect(curse(0, 0)).toBeGreaterThan(0);
    expect(curse(6, 2)).toBeGreaterThan(0);
    expect(curse(6, 6)).toBe(-1);
  });
});

describe("the AI and Soucigraine", () => {
  it("never sows Insomnie twice on the same foe", () => {
    const sow = (foe: Partial<PokemonInstance>) => score("worry-seed", FOE_TILE, { foe });
    expect(sow({ abilityId: "marvel-scale" })).toBeGreaterThan(0);
    expect(sow({ abilityId: "marvel-scale", abilityIdOverride: "insomnia" })).toBe(-1);
  });
});

describe("the AI and Distorsion", () => {
  const twist = (board: Board, profile = HARD_PROFILE, weather: Weather = Weather.None) =>
    score("trick-room", CASTER_TILE, board, profile, (state) => {
      state.weather = weather;
      state.weatherTurnsRemaining = 5;
    });

  it("counts a paralyzed mon among the slow ones", () => {
    expect(twist({})).toBe(0);
    expect(twist({ caster: withStatus(StatusType.Paralyzed) })).toBeGreaterThan(0);
  });

  it("only fears a rain runner it knows about", () => {
    const foe = { abilityId: "swift-swim" };
    expect(twist({ foe }, HARD_PROFILE, Weather.Rain)).toBeGreaterThan(0);
    expect(twist({ foe }, MEDIUM_PROFILE, Weather.Rain)).toBe(0);
    expect(
      twist({ foe: { ...foe, revealedAbility: true } }, MEDIUM_PROFILE, Weather.Rain),
    ).toBeGreaterThan(0);
  });
});

describe("the AI and Force Nature", () => {
  const onSand = (state: BattleState) => {
    for (const tile of state.grid.flat()) {
      tile.terrain = TerrainType.Sand;
    }
  };

  it("is worth the attack it turns into, which here costs less Charge Time", () => {
    expect(score("nature-power", FOE_TILE)).toBeGreaterThan(score("tri-attack", FOE_TILE));
    expect(score("nature-power", FOE_TILE, { foe: { currentHp: 1 } })).toBeGreaterThan(10);
  });

  it("knows the attack changes with the ground", () => {
    const flying = { foe: { typeOverride: [PokemonType.Flying] } };

    expect(score("nature-power", FOE_TILE, {}, HARD_PROFILE, onSand)).toBeGreaterThan(0);
    expect(score("nature-power", FOE_TILE, flying, HARD_PROFILE, onSand)).toBeLessThanOrEqual(0);
  });

  it("walks up to a foe to use it", () => {
    const path = [
      { x: 3, y: 2 },
      { x: 4, y: 2 },
      { x: 4, y: 3 },
    ];
    const walkingWith = (moveId: string) => {
      const { engine, state } = setupMove(moveId, { foe: { position: { x: 5, y: 5 } } });
      const action = { kind: ActionKind.Move, pokemonId: "caster", path };
      return scoreAction(action, state, MOVES, engine, HARD_PROFILE);
    };

    expect(walkingWith("nature-power")).toBeGreaterThan(walkingWith("splash"));
  });
});
