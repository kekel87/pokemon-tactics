import { TargetingKind } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import moveReference from "../reference/moves.json" with { type: "json" };
import { loadData } from "./load-data";
import { deepMerge } from "./merge";
import { getLegalMoves } from "./team/learnset-resolver";

describe("loadData", () => {
  it("makes sure of every move the reference gives no accuracy", () => {
    const withoutAccuracy = new Set(
      moveReference.filter(({ accuracy }) => accuracy === null).map(({ id }) => id),
    );
    const { moves } = loadData();
    const unsure = moves.filter(
      ({ id, bypassAccuracy }) => withoutAccuracy.has(id) && bypassAccuracy !== true,
    );
    expect(unsure.map(({ id }) => id)).toEqual([]);
  });

  it("offers a move bound to a Pokémon to nobody else", () => {
    const { moves, pokemon } = loadData();
    const boundMoves = moves.filter(({ requiresSpecies }) => requiresSpecies !== undefined);
    const learners = boundMoves.map(({ id }) => [
      id,
      pokemon.filter(({ movepool }) => movepool.includes(id)).map((entry) => entry.id),
    ]);
    expect(learners).toEqual(boundMoves.map(({ id, requiresSpecies }) => [id, [requiresSpecies]]));
    expect(getLegalMoves("hoopa").has("hyperspace-fury")).toBe(false);
  });

  it("gives every move the crit stage of the reference", () => {
    const referenceRatios = new Map(moveReference.map(({ id, critRatio }) => [id, critRatio]));
    const { moves } = loadData();
    const stages = moves.map(({ id, critRatio }) => [id, critRatio ?? 0]);
    const expected = moves.map(({ id }) => [id, (referenceRatios.get(id) ?? 1) - 1]);

    expect(stages).toEqual(expected);
    expect(stages.filter(([, stage]) => stage !== 0).length).toBeGreaterThan(15);
  });

  it("returns at least 4 pokemon", () => {
    const data = loadData();
    expect(data.pokemon.length).toBeGreaterThanOrEqual(4);
  });

  it("has a reasonable move pool diversity", () => {
    const data = loadData();
    const uniqueMoveIds = new Set(data.pokemon.flatMap((p) => p.movepool));
    expect(data.moves.length).toBeGreaterThanOrEqual(uniqueMoveIds.size);
  });

  it("each move has a targeting pattern", () => {
    const data = loadData();
    for (const move of data.moves) {
      expect(move.targeting).toBeDefined();
      expect(move.targeting.kind).toBeDefined();
    }
  });

  it("each non-teleport non-self move has at least one effect", () => {
    const data = loadData();
    for (const move of data.moves) {
      if (
        move.targeting.kind === TargetingKind.Teleport ||
        move.targeting.kind === TargetingKind.Self ||
        move.callMove !== undefined
      ) {
        continue;
      }
      expect(move.effects.length).toBeGreaterThan(0);
    }
  });

  it("each pokemon references moves that exist", () => {
    const data = loadData();
    const moveIds = new Set(data.moves.map((m) => m.id));
    for (const pokemon of data.pokemon) {
      for (const moveId of pokemon.movepool) {
        expect(moveIds.has(moveId)).toBe(true);
      }
    }
  });

  it("all stats are positive numbers", () => {
    const data = loadData();
    for (const pokemon of data.pokemon) {
      expect(pokemon.baseStats.hp).toBeGreaterThan(0);
      expect(pokemon.baseStats.attack).toBeGreaterThan(0);
      expect(pokemon.baseStats.defense).toBeGreaterThan(0);
      expect(pokemon.baseStats.spAttack).toBeGreaterThan(0);
      expect(pokemon.baseStats.spDefense).toBeGreaterThan(0);
      expect(pokemon.baseStats.speed).toBeGreaterThan(0);
    }
  });

  it("merges tactical override flags with reference flags instead of replacing them", () => {
    const data = loadData();
    const aerialAce = data.moves.find((m) => m.id === "aerial-ace");
    expect(aerialAce?.flags).toMatchObject({
      contact: true,
      protect: true,
      mirror: true,
      slicing: true,
    });
  });

  it("makes Cri Draconique a sound move, as Pokémon Champions does", () => {
    const dragonCheer = loadData().moves.find((move) => move.id === "dragon-cheer");
    expect(dragonCheer?.flags).toMatchObject({ sound: true, bypasssub: true });
  });

  it("keeps reference flags untouched when the tactical override declares no flags", () => {
    const data = loadData();
    const facade = data.moves.find((m) => m.id === "facade");
    expect(facade?.flags).toMatchObject({
      contact: true,
      protect: true,
      mirror: true,
    });
  });

  it("leaves a move without reference or override flags undefined", () => {
    const data = loadData();
    const chillyReception = data.moves.find((m) => m.id === "chilly-reception");
    expect(chillyReception).toBeDefined();
    expect(chillyReception?.flags).toBeUndefined();
  });

  it("custom Ditto carries its national-dex number for picker ordering", () => {
    const data = loadData();
    const ditto = data.pokemon.find((pokemon) => pokemon.id === "ditto");
    expect(ditto?.dexNumber).toBe(132);
  });

  it("pokemon have correct ids derived from names", () => {
    const data = loadData();
    const ids = data.pokemon.map((p) => p.id);
    expect(ids).toContain("venusaur");
    expect(ids).toContain("charizard");
    expect(ids).toContain("blastoise");
    expect(ids).toContain("raichu");
    expect(ids).toContain("alakazam");
    expect(ids).toContain("machamp");
    expect(ids).toContain("gyarados");
    expect(ids).toContain("snorlax");
    expect(ids).toContain("dragonite");
    expect(ids).toContain("vaporeon");
    expect(ids).toContain("flareon");
    expect(ids).toContain("jolteon");
  });
});

describe("deepMerge", () => {
  it("merges nested objects", () => {
    const base = { a: 1, nested: { b: 2, c: 3 } };
    const override = { nested: { c: 99 } };
    const result = deepMerge(base, override);
    expect(result).toEqual({ a: 1, nested: { b: 2, c: 99 } });
  });

  it("does not clobber base properties not in override", () => {
    const base = { a: 1, b: 2 };
    const override = { b: 99 };
    const result = deepMerge(base, override);
    expect(result).toEqual({ a: 1, b: 99 });
  });

  it("replaces arrays instead of concatenating", () => {
    const base = { items: [1, 2, 3] };
    const override = { items: [99] };
    const result = deepMerge(base, override);
    expect(result.items).toEqual([99]);
  });

  it("handles multiple override layers", () => {
    const base = { a: 1, b: 2 };
    const result = deepMerge(base, { a: 10 }, { b: 20 });
    expect(result).toEqual({ a: 10, b: 20 });
  });
});
