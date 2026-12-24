import { Category, WorldMapGraph } from "@pokemon-tactic/core";
import { loadData, loadKantoWorldMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  type AdventureCombatContext,
  applyAdventureOutcome,
  buildAdventureCombat,
  evolveWithItem,
  victoryMusicOf,
} from "./adventure-combat";
import { createOwnedPokemon, maxHpOf, newAdventureSave, syncPokedex } from "./adventure-save";

const categories = new Map(loadData().moves.map((move) => [move.id, move.category]));
const shape = (moveIds: readonly string[]) =>
  moveIds.map((id) => (categories.get(id) === Category.Status ? "status" : "damage")).sort();

describe("buildAdventureCombat, lab fight against the rival", () => {
  it("keeps one damage move and one status move per Pokemon, on both sides", async () => {
    const pallet = new WorldMapGraph(await loadKantoWorldMap()).node("pallet-town");
    const save = newAdventureSave("Red");
    const starter = createOwnedPokemon(save, "bulbasaur", 5, () => 0);
    starter.moveIds = ["growl", "tackle", "vine-whip", "leech-seed"].filter((id) =>
      categories.has(id),
    );
    save.team.push(starter);

    const { setup } = buildAdventureCombat(
      save,
      { kind: "trainer", nodeId: "pallet-town", trainerId: "rival-oaks-lab-vs-bulbasaur" },
      pallet,
      () => 0,
    );
    const context = setup.adventure;
    const pokemonMoves = Object.entries(context?.moves ?? {}).filter(
      ([id]) => !context?.trainerIds.includes(id),
    );

    expect(context?.tutorial).toBe(true);
    expect(pokemonMoves).toHaveLength(2);
    for (const [, moves] of pokemonMoves) {
      expect(shape(moves)).toEqual(["damage", "status"]);
    }
  });
});

describe("buildAdventureCombat, portraits of the trainers", () => {
  it("gives Koga his own portrait, though he borrows the youngster's sprite", async () => {
    const fuchsia = new WorldMapGraph(await loadKantoWorldMap()).node("fuchsia-city");
    const save = newAdventureSave("Red");
    save.team.push(createOwnedPokemon(save, "charmander", 40, () => 0));

    const { setup } = buildAdventureCombat(
      save,
      { kind: "trainer", nodeId: "fuchsia-city", trainerId: "leader-koga" },
      fuchsia,
      () => 0,
    );

    expect(setup.adventure?.trainerPortraits).toEqual({
      "trainer-red": "red",
      "trainer-gamin": "koga",
    });
  });
});

describe("the Adventure's music", () => {
  async function combatAt(nodeId: string, encounter: Parameters<typeof buildAdventureCombat>[1]) {
    const node = new WorldMapGraph(await loadKantoWorldMap()).node(nodeId);
    const save = newAdventureSave("Red");
    save.team.push(createOwnedPokemon(save, "bulbasaur", 12, () => 0));
    return buildAdventureCombat(save, encounter, node, () => 0).setup;
  }

  it("plays the wild battle theme against wild Pokemon, and the trainers' victory after", async () => {
    const setup = await combatAt("route-1-1", {
      kind: "wild",
      nodeId: "route-1-1",
      foes: [{ species: "pidgey", level: 3 }],
    });

    expect(setup.musicId).toBe("bw-wild");
    expect(victoryMusicOf(setup.adventure as AdventureCombatContext)).toBe("bw-victory-trainer");
  });

  it("plays the gym leaders' theme and their victory against a gym leader", async () => {
    const setup = await combatAt("pewter-city", {
      kind: "trainer",
      nodeId: "pewter-city",
      trainerId: "leader-brock",
    });

    expect(setup.musicId).toBe("bw2-kanto-gym-leader");
    expect(victoryMusicOf(setup.adventure as AdventureCombatContext)).toBe("bw-victory-gym");
  });
});

describe("evolveWithItem", () => {
  it("evolves Pikachu with a Thunder Stone, spends it and adds the gained HP", () => {
    const save = newAdventureSave("Red");
    const pikachu = createOwnedPokemon(save, "pikachu", 20, () => 0);
    pikachu.currentHp = maxHpOf(pikachu) - 5;
    save.team.push(pikachu);
    save.bag["thunder-stone"] = 1;

    expect(evolveWithItem(save, pikachu.uid, "thunder-stone")).toBe("pikachu");

    expect(pikachu.species).toBe("raichu");
    expect(pikachu.currentHp).toBe(maxHpOf(pikachu) - 5);
    expect(save.bag["thunder-stone"]).toBe(0);
  });

  it("does nothing when the item has no effect or is missing", () => {
    const save = newAdventureSave("Red");
    const pikachu = createOwnedPokemon(save, "pikachu", 20, () => 0);
    save.team.push(pikachu);
    save.bag["moon-stone"] = 1;

    expect(evolveWithItem(save, pikachu.uid, "moon-stone")).toBeNull();
    expect(evolveWithItem(save, pikachu.uid, "thunder-stone")).toBeNull();
    expect(pikachu.species).toBe("pikachu");
    expect(save.bag["moon-stone"]).toBe(1);
  });
});

describe("the Pokédex", () => {
  it("marks a wild battle's foes as seen, and keeps an evolved Pokémon's first form as caught", () => {
    const save = newAdventureSave("Red");
    const pikachu = createOwnedPokemon(save, "pikachu", 20, () => 0);
    save.team.push(pikachu);
    save.bag["thunder-stone"] = 1;

    applyAdventureOutcome(save, {
      encounter: { kind: "wild", nodeId: "route-1-1", foes: [{ species: "rattata", level: 3 }] },
      won: true,
      fled: true,
      quit: false,
      playerHp: {},
      defeated: [],
      captured: [],
      bag: { ...save.bag },
    });
    syncPokedex(save);
    evolveWithItem(save, pikachu.uid, "thunder-stone");
    syncPokedex(save);

    expect(save.seen).toEqual(["rattata", "pikachu", "raichu"]);
    expect(save.caught).toEqual(["pikachu", "raichu"]);
  });
});

describe("the Pokédex after a chain evolution", () => {
  it("records every species the Pokémon went through as seen and caught", () => {
    const save = newAdventureSave("Red");
    const caterpie = createOwnedPokemon(save, "caterpie", 6, () => 0);
    save.team.push(caterpie);

    applyAdventureOutcome(save, {
      encounter: { kind: "wild", nodeId: "route-1-1", foes: [{ species: "chansey", level: 100 }] },
      won: true,
      fled: false,
      quit: false,
      playerHp: {},
      defeated: [{ species: "chansey", level: 100 }],
      captured: [],
      bag: { ...save.bag },
    });

    expect(caterpie.species).toBe("butterfree");
    expect(save.caught).toEqual(expect.arrayContaining(["caterpie", "metapod", "butterfree"]));
    expect(save.seen).toEqual(expect.arrayContaining(["caterpie", "metapod", "butterfree"]));
  });
});
