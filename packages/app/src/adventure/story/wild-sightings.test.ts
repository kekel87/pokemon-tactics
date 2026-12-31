import { KANTO_ENCOUNTERS, legendFlag } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome, firstSighting } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { applyAdventureOutcome, type WildFoe } from "../campaign/adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  loadAdventureSave,
  migrateSave,
  newAdventureSave,
  writeAdventureSave,
} from "../campaign/adventure-save";
import { buildTestSave } from "../campaign/test-saves";
import {
  departureEvent,
  pendingRival,
  pendingTrainers,
  rivalFacedFlag,
  sleepingSnorlaxes,
} from "./storyline";
import {
  ambushAt,
  recordCrossing,
  travelEvent,
  wildSightingAt,
  wildSightings,
} from "./wild-sightings";

const VICTORY = { won: true };
const DEFEAT = { won: false };
const FLIGHT = { won: false, fled: true, quit: true };

function winElsewhere(save: AdventureSave): void {
  applyAdventureOutcome(
    save,
    adventureOutcome({ kind: "wild", nodeId: "route-1-1", foes: [] }, VICTORY, save),
  );
}

describe("wild Pokémon in sight on the map", () => {
  it("draws the same ones for the same game, from the table of their step", () => {
    const save = buildTestSave("azuria");
    const sightings = wildSightings(save);

    expect(sightings.length).toBeGreaterThan(0);
    expect(wildSightings(buildTestSave("azuria"))).toEqual(sightings);
    for (const { node, species } of sightings) {
      expect(KANTO_ENCOUNTERS[node]?.map((slot) => slot.species)).toContain(species);
    }
  });

  it("stands on about one step in twenty", () => {
    const steps = Object.keys(KANTO_ENCOUNTERS).length;
    const save = buildTestSave("apres-ligue");
    let seen = 0;
    for (let game = 0; game < 200; game++) {
      save.createdAt = `game-${game}`;
      seen += wildSightings(save).length;
    }

    expect(seen / 200 / steps).toBeGreaterThan(0.035);
    expect(seen / 200 / steps).toBeLessThan(0.06);
  });

  it("shows a team far above the route only what it has never caught", () => {
    const save = buildTestSave("azuria");
    const [leader] = save.team;
    if (leader === undefined) {
      throw new Error("the test save has a team");
    }
    leader.level = 70;
    save.caught = ["pidgey", "rattata"];
    let seen = 0;
    for (let game = 0; game < 300; game++) {
      save.createdAt = `game-${game}`;
      expect(wildSightingAt(save, "route-1-1")).toBeNull();
      const foes = wildSightingAt(save, "route-2-1") ?? [];
      seen += foes.length;
      expect(foes.map(({ species }) => species)).not.toContain("pidgey");
    }

    expect(seen).toBeGreaterThan(0);
  });

  it("leaves the steps held by a trainer or a sleeping Snorlax", () => {
    const save = buildTestSave("carmin");
    const sleepers = sleepingSnorlaxes(save).map((sleeper) => sleeper.node);
    for (let game = 0; game < 100; game++) {
      save.createdAt = `game-${game}`;
      for (const { node } of wildSightings(save)) {
        expect(pendingTrainers(save, node)).toEqual([]);
        expect(sleepers).not.toContain(node);
      }
    }
  });

  it("leaves the place to a rival still waiting, even one Red may walk away from", () => {
    const beaten = buildTestSave("azuria");
    const waiting = structuredClone(beaten);
    waiting.defeatedTrainers = waiting.defeatedTrainers.filter(
      (id) => !id.startsWith("rival-route-22"),
    );
    const faced = structuredClone(waiting);
    faced.flags.push(rivalFacedFlag("route-22-1"));
    let sightedOnceBeaten = 0;
    for (let game = 0; game < 200; game++) {
      for (const save of [beaten, waiting, faced]) {
        save.createdAt = `game-${game}`;
      }
      sightedOnceBeaten += wildSightingAt(beaten, "route-22-1") === null ? 0 : 1;
      expect(wildSightingAt(waiting, "route-22-1")).toBeNull();
      expect(wildSightingAt(faced, "route-22-1")).toBeNull();
      expect(travelEvent(waiting, "route-22-1", null, false)?.kind).toBe("rival");
    }

    expect(pendingRival(beaten, "route-22-1")).toBeNull();
    expect(sightedOnceBeaten).toBeGreaterThan(0);
    expect(departureEvent(waiting, "route-22-1", "route-22-2")?.kind).toBe("rival");
    expect(departureEvent(faced, "route-22-1", "route-22-2")?.kind).not.toBe("rival");
  });

  it("never stops Red on his way, and stays there once he has gone by", () => {
    const save = buildTestSave("azuria");
    const { node } = firstSighting(save);
    const before = wildSightings(save);

    expect(travelEvent(save, node, node, false)).toBeNull();
    expect(wildSightings(save)).toEqual(before);
  });

  it("offers the battle when Red stops there, unless he came for something else", () => {
    const save = buildTestSave("azuria");
    const { node, foes } = firstSighting(save);

    expect(travelEvent(save, node, null, false)).toEqual({ kind: "wild", foes });
    expect(travelEvent(save, node, null, true)).toBeNull();
  });

  it.each([
    ["beaten", VICTORY],
    [
      "caught",
      {
        ...VICTORY,
        captured: [
          {
            ...createOwnedPokemon(buildTestSave("azuria"), "pidgey", 3, () => 0),
            species: "pidgey",
          },
        ],
      },
    ],
    ["fled from", FLIGHT],
  ])("leaves once %s", (_label, result) => {
    const save = buildTestSave("azuria");
    const { node, encounter } = firstSighting(save);
    applyAdventureOutcome(save, adventureOutcome(encounter, result, save));

    expect(wildSightingAt(save, node)).toBeNull();
  });

  it("stays after a defeat, or after another wild battle on its step", () => {
    const save = buildTestSave("azuria");
    const { node, species, foes, encounter } = firstSighting(save);
    applyAdventureOutcome(save, adventureOutcome(encounter, DEFEAT, save));
    applyAdventureOutcome(
      save,
      adventureOutcome({ kind: "wild", nodeId: node, foes }, FLIGHT, save),
    );

    expect(wildSightingAt(save, node)?.[0]?.species).toBe(species);
  });

  it("does not draw again when walking, fleeing or healing", () => {
    const save = buildTestSave("azuria");
    const before = wildSightings(save);
    save.position = "route-4-1";
    for (const pokemon of save.team.slice(1)) {
      pokemon.currentHp = 0;
    }
    applyAdventureOutcome(
      save,
      adventureOutcome({ kind: "wild", nodeId: "route-1-1", foes: [] }, FLIGHT, save),
    );

    expect(wildSightings(save)).toEqual(before);
  });

  it("renews every step once within five victories, a few at a time", () => {
    const steps = Object.keys(KANTO_ENCOUNTERS);
    const save = buildTestSave("apres-ligue");
    const before = wildSightings(save);
    const draws: Record<string, number>[] = [];
    for (let win = 0; win <= 5; win++) {
      const seen = structuredClone(save);
      for (const nodeId of steps) {
        applyAdventureOutcome(
          seen,
          adventureOutcome({ kind: "wild", nodeId, foes: [], sighted: true }, FLIGHT, seen),
        );
      }
      draws.push({ ...seen.wilds?.gone });
      winElsewhere(save);
    }

    for (const nodeId of steps) {
      expect(new Set(draws.map((draw) => draw[nodeId])).size, nodeId).toBe(2);
    }
    for (let win = 1; win <= 5; win++) {
      const renewed = steps.filter((nodeId) => draws[win]?.[nodeId] !== draws[win - 1]?.[nodeId]);
      expect(renewed.length).toBeGreaterThan(0);
      expect(renewed.length).toBeLessThan(steps.length / 2);
    }
    expect(wildSightings(save)).not.toEqual(before);
  });

  it("leaves the dead ends, and the place of a legendary Pokémon until it is gone", () => {
    const save = buildTestSave("apres-ligue");
    const met = structuredClone(save);
    met.flags.push(legendFlag("articuno"));
    const seen = new Set<string>();
    const seenOnceMet = new Set<string>();
    for (let game = 0; game < 200; game++) {
      save.createdAt = `game-${game}`;
      met.createdAt = save.createdAt;
      for (const { node } of wildSightings(save)) {
        seen.add(node);
      }
      for (const { node } of wildSightings(met)) {
        seenOnceMet.add(node);
      }
    }

    expect(seen).not.toContain("route-25-2");
    expect(seen).not.toContain("seafoam-islands-4");
    expect(seenOnceMet).toContain("seafoam-islands-4");
  });
});

describe("wild Pokémon that surprise Red on his way (plan 310)", () => {
  /** Une équipe du niveau de la Route 1, qui la traverse `crossings` fois. */
  function ambushes(level: number, crossings: number): (WildFoe[] | null)[] {
    const save = newAdventureSave("Red");
    save.createdAt = "2026-12-24T00:00:00.000Z";
    save.flags.push(...buildTestSave("colis-livre").flags);
    save.team.push(createOwnedPokemon(save, "charmander", level, () => 0));
    return Array.from({ length: crossings }, () => {
      recordCrossing(save);
      return ambushAt(save, "route-1-1");
    });
  }

  it("happens on about one crossing in twenty, never twice the same draw", () => {
    const drawn = ambushes(5, 2000).filter((foes) => foes !== null);

    expect(drawn.length / 2000).toBeGreaterThan(0.035);
    expect(drawn.length / 2000).toBeLessThan(0.06);
    expect(new Set(drawn.map((foes) => foes?.[0]?.species)).size).toBeGreaterThan(1);
  });

  it("spares a team more than five levels above the route", () => {
    const highest = Math.max(...(KANTO_ENCOUNTERS["route-1-1"] ?? []).map((slot) => slot.maxLevel));

    expect(ambushes(highest + 5, 500).some((foes) => foes !== null)).toBe(true);
    expect(ambushes(highest + 6, 500).every((foes) => foes === null)).toBe(true);
  });

  it("never comes where wild Pokémon are already in sight, nor when Red stops", () => {
    const save = buildTestSave("azuria");
    for (const pokemon of save.team) {
      pokemon.level = 5;
    }
    const { node } = firstSighting(save);
    const free = "route-1-2";
    let surprised = 0;
    for (let crossing = 0; crossing < 300; crossing++) {
      recordCrossing(save);
      expect(ambushAt(save, node)).toBeNull();
      surprised += travelEvent(save, free, "viridian-city", false)?.kind === "ambush" ? 1 : 0;
      expect(travelEvent(save, free, null, false)?.kind).not.toBe("ambush");
    }

    expect(surprised).toBeGreaterThan(0);
  });

  it("gives the same draw after a reload, and keeps its count after a battle", () => {
    const save = buildTestSave("azuria");
    recordCrossing(save);
    recordCrossing(save);
    const reloaded = migrateSave(JSON.parse(JSON.stringify(save)));
    winElsewhere(save);

    expect(reloaded.wilds?.crossings).toBe(2);
    expect(ambushAt(reloaded, "route-1-1")).toEqual(ambushAt(save, "route-1-1"));
    expect(save.wilds).toEqual({ wins: 1, gone: {}, crossings: 2 });
  });
});

describe("wild Pokémon in sight and the save", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("finds the same ones after a reload, the one that left included", () => {
    const save = buildTestSave("azuria");
    const { node, encounter } = firstSighting(save);
    applyAdventureOutcome(save, adventureOutcome(encounter, FLIGHT, save));
    writeAdventureSave(save);
    const reloaded = loadAdventureSave();

    expect(reloaded).toEqual(save);
    expect(reloaded === null ? [] : wildSightings(reloaded)).toEqual(wildSightings(save));
    expect(reloaded === null ? [] : wildSightingAt(reloaded, node)).toBeNull();
  });

  it("opens a save from before them without losing or adding anything", () => {
    const older = JSON.parse(JSON.stringify(buildTestSave("azuria")));
    expect(older).not.toHaveProperty("wilds");
    const save = migrateSave(older);

    expect(save).toEqual(older);
    expect(wildSightings(save)).toEqual(wildSightings(migrateSave(older)));
    expect(wildSightings(save).length).toBeGreaterThan(0);
  });

  it.each([null, {}, { wins: 1, gone: null }])(
    "refuses an import with broken ones: %j",
    (wilds) => {
      expect(() => migrateSave({ ...newAdventureSave("Red"), wilds })).toThrow();
    },
  );
});
