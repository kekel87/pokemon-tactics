import { KANTO_ENCOUNTERS } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import {
  type AdventureBattleOutcome,
  type AdventureEncounter,
  applyAdventureOutcome,
} from "../campaign/adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  loadAdventureSave,
  migrateSave,
  newAdventureSave,
  writeAdventureSave,
} from "../campaign/adventure-save";
import { buildTestSave } from "../campaign/test-saves";
import { pendingTrainers, sleepingSnorlaxes } from "./storyline";
import { travelEvent, wildSightingAt, wildSightings } from "./wild-sightings";

const RESULT = { won: false, fled: false, quit: false };
const VICTORY = { ...RESULT, won: true };
const FLIGHT = { ...RESULT, fled: true, quit: true };

function outcomeOf(
  save: AdventureSave,
  encounter: AdventureEncounter,
  result: Partial<AdventureBattleOutcome>,
): AdventureBattleOutcome {
  return {
    ...RESULT,
    encounter,
    playerHp: {},
    defeated: [],
    captured: [],
    bag: { ...save.bag },
    ...result,
  };
}

function firstSighting(save: AdventureSave) {
  const sighting = wildSightings(save)[0];
  const foes = sighting === undefined ? null : wildSightingAt(save, sighting.node);
  if (sighting === undefined || foes === null) {
    throw new Error("no wild Pokémon in sight");
  }
  const encounter: AdventureEncounter = {
    kind: "wild",
    nodeId: sighting.node,
    foes,
    sighted: true,
  };
  return { ...sighting, foes, encounter };
}

function winElsewhere(save: AdventureSave): void {
  applyAdventureOutcome(
    save,
    outcomeOf(save, { kind: "wild", nodeId: "route-1-1", foes: [] }, VICTORY),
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

  it("stands on about one step in ten", () => {
    const steps = Object.keys(KANTO_ENCOUNTERS).length;
    const save = buildTestSave("apres-ligue");
    let seen = 0;
    for (let game = 0; game < 200; game++) {
      save.createdAt = `game-${game}`;
      seen += wildSightings(save).length;
    }

    expect(seen / 200 / steps).toBeGreaterThan(0.07);
    expect(seen / 200 / steps).toBeLessThan(0.12);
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
          { ...createOwnedPokemon({ nextUid: 1 }, "pidgey", 3, () => 0), species: "pidgey" },
        ],
      },
    ],
    ["fled from", FLIGHT],
  ])("leaves once %s", (_label, result) => {
    const save = buildTestSave("azuria");
    const { node, encounter } = firstSighting(save);
    applyAdventureOutcome(save, outcomeOf(save, encounter, result));

    expect(wildSightingAt(save, node)).toBeNull();
  });

  it("stays after a defeat, or after another wild battle on its step", () => {
    const save = buildTestSave("azuria");
    const { node, species, foes, encounter } = firstSighting(save);
    applyAdventureOutcome(save, outcomeOf(save, encounter, RESULT));
    applyAdventureOutcome(
      save,
      outcomeOf(save, { kind: "wild", nodeId: node, foes }, { fled: true, quit: true }),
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
      outcomeOf(save, { kind: "wild", nodeId: "route-1-1", foes: [] }, FLIGHT),
    );

    expect(wildSightings(save)).toEqual(before);
  });

  it("renews every step within five victories, a few at a time", () => {
    const save = buildTestSave("apres-ligue");
    const before = wildSightings(save);
    winElsewhere(save);
    const afterOne = wildSightings(save);
    expect(afterOne.some((entry) => before.some((old) => old.node === entry.node))).toBe(true);
    for (let win = 1; win < 5; win++) {
      winElsewhere(save);
    }

    expect(wildSightings(save)).not.toEqual(before);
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
    applyAdventureOutcome(save, outcomeOf(save, encounter, FLIGHT));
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
