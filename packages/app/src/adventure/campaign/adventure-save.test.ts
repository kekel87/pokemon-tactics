import { Category } from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  KANTO_TRAINERS,
  KalosFlag,
  KantoFlag,
  KantoKeyItem,
  loadData,
  MEGA_RING,
} from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { removeStored } from "../../app/game-storage";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { applyAdventureOutcome } from "./adventure-combat";
import {
  ADVENTURE_TEAM_SIZE,
  createOwnedPokemon,
  importAdventureSave,
  loadAdventureSave,
  maxHpOf,
  migrateSave,
  newAdventureSave,
  receivePokemon,
  startingMoves,
  syncPokedex,
  trainerMoves,
  writeAdventureSave,
} from "./adventure-save";

let stored: Map<string, string>;

beforeEach(() => {
  const { storage, entries } = createLocalStorageStub();
  stored = entries;
  vi.stubGlobal("localStorage", storage);
  vi.spyOn(console, "error").mockReturnValue(undefined);
  // What a refusing browser made the session hold in an earlier test.
  removeStored("pt-adventure-save");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function saveWithStarter() {
  const save = newAdventureSave("Red");
  receivePokemon(
    save,
    createOwnedPokemon(save, "bulbasaur", 5, () => 0),
  );
  return save;
}

describe("the stored save", () => {
  it("comes back as it was written", () => {
    const save = saveWithStarter();
    writeAdventureSave(save);

    expect(loadAdventureSave()).toEqual(save);
  });

  it("opens a save written before the regions in Kanto, untouched", () => {
    const { region: _region, ...old } = saveWithStarter();
    stored.set("pt-adventure-save", JSON.stringify(old));

    expect(loadAdventureSave()).toEqual({ ...old, region: AdventureRegionId.Kanto });
  });

  it("starts at home in the chosen region, and refuses an unknown one", () => {
    const save = newAdventureSave("Gold", AdventureRegionId.Johto);

    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    expect(save.position).toBe("new-bark-town");
    expect(() => migrateSave({ ...save, region: "hisui" })).toThrow("unknown region");
  });

  it("is absent on a first visit", () => {
    expect(loadAdventureSave()).toBeNull();
  });

  it.each(["{ truncated", '{"version":1,"team":"none"}', '{"version":99}'])(
    "keeps a copy of an unreadable save before a new game overwrites it: %s",
    (text) => {
      stored.set("pt-adventure-save", text);

      expect(loadAdventureSave()).toBeNull();
      writeAdventureSave(newAdventureSave("Blue"));
      expect([...stored.values()]).toContain(text);
    },
  );

  it("survives a browser that refuses storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    });

    expect(loadAdventureSave()).toBeNull();
    expect(() => writeAdventureSave(newAdventureSave("Red"))).not.toThrow();
  });
});

describe("a save from before the latest generation's moves", () => {
  // Écrite telle que l'ancienne version la rangeait : attaques de Rouge Feu, aucun compteur de trajets.
  const olderSave = () => {
    const save = newAdventureSave("Red");
    const evolved = createOwnedPokemon(save, "charizard", 40, () => 0);
    evolved.moveIds = ["scratch", "growl", "ember", "wing-attack"];
    const almost = createOwnedPokemon(save, "ivysaur", 31, () => 0);
    almost.moveIds = ["tackle", "growl", "leech-seed", "vine-whip"];
    almost.experience = createOwnedPokemon(save, "ivysaur", 32, () => 0).experience - 1;
    save.team.push(evolved, almost);
    save.wilds = { wins: 15, gone: {} };
    return save;
  };

  it("opens with the moves already known, and asks nothing about past evolutions", () => {
    const older = olderSave();
    stored.set("pt-adventure-save", JSON.stringify(older));

    const save = loadAdventureSave();

    expect(save?.team).toEqual(older.team);
    expect(save?.pendingMoves).toEqual([]);
  });

  it("asks about an evolution's move only for one that happens from now on", () => {
    stored.set("pt-adventure-save", JSON.stringify(olderSave()));
    const save = loadAdventureSave();
    if (save === null) {
      throw new Error("the older save doesn't open");
    }
    const foes = [{ species: "pidgey", level: 3 }];

    const lines = applyAdventureOutcome(
      save,
      adventureOutcome({ kind: "wild", nodeId: "route-1-1", foes }, { defeated: foes }, save),
    );

    const [charizard, venusaur] = save.team;
    expect(lines.filter((line) => line.kind === "evolved")).toEqual([
      {
        kind: "evolved",
        uid: venusaur?.uid,
        from: "ivysaur",
        to: "venusaur",
        learned: [],
        wantsToLearn: ["petal-blizzard"],
      },
    ]);
    expect(save.pendingMoves).toEqual([{ uid: venusaur?.uid, moveId: "petal-blizzard" }]);
    expect(charizard?.moveIds).toEqual(["scratch", "growl", "ember", "wing-attack"]);
    expect(venusaur?.moveIds).toEqual(["tackle", "growl", "leech-seed", "vine-whip"]);
  });
});

describe("a trainer's Pokémon", () => {
  const cannotHit = (moveId: string): boolean => {
    const move = loadData().moves.find((entry) => entry.id === moveId);
    return moveId !== "metronome" && (move?.category === Category.Status || moveId === "belch");
  };

  it("always knows an attack, unless its species has none at that level", () => {
    const harmless = KANTO_TRAINERS.flatMap((trainer) =>
      trainer.team.filter((member) => trainerMoves(member.species, member.level).every(cannotHit)),
    );

    expect(new Set(harmless.map((member) => member.species))).toEqual(
      new Set(["abra", "kakuna", "metapod"]),
    );
  });

  it("trades its oldest move for its last attack, which a wild one does not", () => {
    expect(startingMoves("mr-mime", 37).every(cannotHit)).toBe(true);
    expect(trainerMoves("mr-mime", 37)).toEqual([
      "psybeam",
      ...startingMoves("mr-mime", 37).slice(1),
    ]);
    expect(trainerMoves("pidgeot", 40)).toEqual(startingMoves("pidgeot", 40));
  });
});

describe("the import check", () => {
  it.each([
    ["not an object", 12],
    ["a newer version", { version: 99 }],
    ["a missing version", {}],
    ["a broken list", { version: 1, flags: "all" }],
    ["a broken pending move", { version: 1, pendingMoves: [null] }],
    ["a broken bag", { version: 1, bag: null }],
    ["an unknown species", { version: 1, team: [{ species: "missingno", level: 5, moveIds: [] }] }],
    ["a Pokémon without moves", { version: 1, box: [{ species: "bulbasaur", level: 5 }] }],
  ])("refuses %s", (_label, raw) => {
    expect(() => migrateSave(raw)).toThrow();
  });

  it("fills in what an older save didn't have yet", () => {
    const save = saveWithStarter();
    const { seen, caught, pendingMoves, ...older } = save;

    expect(migrateSave(older)).toEqual({ ...save, seen: [], caught: [], pendingMoves: [] });
  });

  it("hands the Mega Ring, once, to a save that saw the tower's scene before it was given", () => {
    const written = {
      ...saveWithStarter(),
      flags: [KalosFlag.MegaScene],
      keyItems: ["poke-flute"],
    };

    const opened = migrateSave(JSON.parse(JSON.stringify(written)));

    expect(opened).toEqual({ ...written, keyItems: ["poke-flute", MEGA_RING] });
    expect(migrateSave(opened)).toEqual(opened);
    expect(migrateSave({ ...written, flags: [] }).keyItems).toEqual(["poke-flute"]);
  });

  it.each(["bulbasaur", "charmander", "squirtle"])(
    "knows the Pokémon Tower was climbed before the save said so (%s)",
    (starter) => {
      const defeatedTrainers = [`rival-pokemon-tower-vs-${starter}`];
      const written = { ...saveWithStarter(), keyItems: [KantoKeyItem.PokeFlute] };

      const opened = migrateSave({ ...written, defeatedTrainers });

      expect(opened.flags).toEqual([KantoFlag.TowerFreed]);
      expect(migrateSave(opened)).toEqual(opened);
      expect(migrateSave(written).flags).toEqual([]);
      expect(migrateSave({ ...written, defeatedTrainers, keyItems: [] }).flags).toEqual([]);
    },
  );

  it("keeps a single question when an older save holds the same one twice", () => {
    const asked = { uid: "mon-1", moveId: "seed-bomb" };
    const other = { uid: "mon-2", moveId: "seed-bomb" };
    const older = { ...saveWithStarter(), pendingMoves: [asked, other, { ...asked }] };

    expect(migrateSave(older).pendingMoves).toEqual([asked, other]);
  });

  it("gives the hand back when the file picker is cancelled", async () => {
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("document", {
      createElement: () => ({
        addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
        click: () => listeners.get("cancel")?.(),
      }),
    });

    await expect(importAdventureSave()).resolves.toBeNull();
  });
});

describe("receiving a Pokémon", () => {
  it("gives a healthy one, with its own id and at least one move", () => {
    const save = newAdventureSave("Red");
    const [first, second] = [
      createOwnedPokemon(save, "poliwag", 5),
      createOwnedPokemon(save, "horsea", 5),
    ];

    expect(first.uid).not.toBe(second.uid);
    expect(first.currentHp).toBe(maxHpOf(first));
    expect(startingMoves("poliwag", 1).length).toBeGreaterThan(0);
  });

  it("sends the seventh to the PC", () => {
    const save = newAdventureSave("Red");
    const sentToBox = Array.from({ length: ADVENTURE_TEAM_SIZE + 1 }, () =>
      receivePokemon(save, createOwnedPokemon(save, "pidgey", 3)),
    );

    expect(sentToBox).toEqual([false, false, false, false, false, false, true]);
    expect(save.team).toHaveLength(ADVENTURE_TEAM_SIZE);
    expect(save.box).toHaveLength(1);
  });

  it("enters the Pokédex once, seen and caught, from the PC too", () => {
    const save = saveWithStarter();
    save.box.push(createOwnedPokemon(save, "pidgey", 3), createOwnedPokemon(save, "pidgey", 4));
    syncPokedex(save);
    syncPokedex(save);

    expect(save.caught).toEqual(["bulbasaur", "pidgey"]);
    expect(save.seen).toEqual(["bulbasaur", "pidgey"]);
  });
});
