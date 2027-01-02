import { Category, PlayerId, WorldMapGraph } from "@pokemon-tactic/core";
import { MockBattle, MockPokemon } from "@pokemon-tactic/core/testing";
import {
  AdventureRegionId,
  loadAlolaWorldMap,
  loadData,
  loadHoennWorldMap,
  loadKantoWorldMap,
  loadUnovaWorldMap,
  TRAINER_CHARACTERS,
} from "@pokemon-tactic/data";
import { afterEach, describe, expect, it } from "vitest";
import spriteManifest from "../../../public/assets/sprites/sprites-manifest.json" with {
  type: "json",
};
import { getLanguage, Language, setLanguage, t } from "../../i18n";
import { adventureOutcome } from "../../testing/adventure-outcome";
import {
  departureEvent,
  gymLineup,
  nextSiteOpponents,
  pendingRival,
  rivalAt,
} from "../story/storyline";
import {
  type AdventureCombatContext,
  type AdventureEncounter,
  abandonLabels,
  applyAdventureOutcome,
  buildAdventureCombat,
  evolveWithItem,
  renameFoeTrainers,
  victoryMusicOf,
} from "./adventure-combat";
import { createOwnedPokemon, maxHpOf, newAdventureSave, syncPokedex } from "./adventure-save";
import { travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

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
      { kind: "trainer", nodeId: "pallet-town", trainerIds: ["rival-oaks-lab-vs-bulbasaur"] },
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

describe("buildAdventureCombat, first battle of a second region", () => {
  it("teaches against the wild one chasing Birch in Hoenn, no longer against May", async () => {
    const map = new WorldMapGraph(await loadHoennWorldMap());
    const save = buildTestSave("hoenn-depart");
    const tutorialOf = (encounter: AdventureEncounter) =>
      buildAdventureCombat(save, encounter, map.node(encounter.nodeId)).setup.adventure?.tutorial;

    expect(
      tutorialOf({
        kind: "wild",
        nodeId: "route-101-1",
        foes: [{ species: "poochyena", level: 2 }],
        rescue: true,
      }),
    ).toBe(true);
    const may = rivalAt(save, "route-103-1");
    expect(
      tutorialOf({ kind: "trainer", nodeId: "route-103-1", trainerIds: [may?.id ?? ""] }),
    ).toBe(false);
  });

  it("is no tutorial: the trainer comes from a region already played", async () => {
    const pallet = new WorldMapGraph(await loadKantoWorldMap()).node("pallet-town");
    const save = buildTestSave("johto-lugia");
    travelToRegion(save, AdventureRegionId.Kanto);

    const { setup } = buildAdventureCombat(
      save,
      { kind: "trainer", nodeId: "pallet-town", trainerIds: ["rival-oaks-lab-vs-bulbasaur"] },
      pallet,
    );

    expect(setup.adventure?.tutorial).toBe(false);
    expect(setup.adventure?.battle.bags[PlayerId.Player2]).toBeUndefined();
  });
});

describe("buildAdventureCombat, portraits of the trainers", () => {
  it("gives Koga his own portrait and sprite", async () => {
    const fuchsia = new WorldMapGraph(await loadKantoWorldMap()).node("fuchsia-city");
    const save = newAdventureSave("Red");
    save.team.push(createOwnedPokemon(save, "charmander", 40, () => 0));

    const { setup } = buildAdventureCombat(
      save,
      { kind: "trainer", nodeId: "fuchsia-city", trainerIds: ["leader-koga"] },
      fuchsia,
      () => 0,
    );

    expect(setup.adventure?.trainerPortraits).toEqual({
      "p1-trainer-red": "portrait:red",
      "p2-trainer-koga": "portrait:koga",
    });
  });
});

describe("renameFoeTrainers, the language changed in the middle of a battle", () => {
  const before = getLanguage();
  afterEach(() => setLanguage(before));

  it.each([
    [["leader-clay"], ["Clay"]],
    [
      ["unova-team-plasma-grunt-2", "unova-team-plasma-grunt-3"],
      ["Team Plasma Grunt 1", "Team Plasma Grunt 2"],
    ],
  ])("names %j again, and leaves the player's name alone", async (trainerIds, english) => {
    setLanguage(Language.French);
    const city = new WorldMapGraph(await loadUnovaWorldMap()).node("driftveil-city");
    const { setup } = buildAdventureCombat(
      buildTestSave("unova-bardane"),
      { kind: "trainer", nodeId: "driftveil-city", trainerIds },
      city,
    );
    const context = setup.adventure;
    if (context === undefined) {
      throw new Error("no adventure in this battle");
    }
    const state = MockBattle.stateFrom(
      context.trainerIds.map((id) => ({
        ...MockPokemon.base,
        id,
        displayName: context.trainerNames[id],
      })),
    );
    const names = () => context.trainerIds.map((id) => state.pokemon.get(id)?.displayName);
    const [player, ...french] = names();
    expect(french).not.toEqual(english);

    setLanguage(Language.English);
    renameFoeTrainers(state, context);

    expect(names()).toEqual([player, ...english]);
  });
});

describe("a battle against a pair of trainers (plan 346)", () => {
  const against = async (trainerIds: readonly string[], language: Language = Language.French) => {
    setLanguage(language);
    const { setup } = buildAdventureCombat(
      buildTestSave("celadopole"),
      { kind: "trainer", nodeId: "celadon-city", trainerIds },
      new WorldMapGraph(await loadKantoWorldMap()).node("celadon-city"),
    );
    const context = setup.adventure;
    const foes = setup.teams[1]?.pokemonDefinitionIds ?? [];
    const figures = (context?.trainerIds ?? []).filter((id) => id.startsWith("p2-"));
    const nameOfTrainerOf = (id: string) =>
      context?.trainerNames[context.trainerOfPokemon?.[id] ?? ""];
    return { foes, figures, context, nameOfTrainerOf };
  };
  const initial = getLanguage();
  afterEach(() => setLanguage(initial));

  it("puts the twins side by side, each with her own first name and Pokémon", async () => {
    const { foes, figures, context, nameOfTrainerOf } = await against(["johto-twins-amy-and-mimi"]);
    expect(foes).toEqual(["spinarak", "ledyba", "trainer-jumelle", "trainer-jumelle"]);
    expect(new Set(figures).size).toBe(2);
    expect(figures.map((id) => context?.trainerNames[id])).toEqual(["Amy", "Mimi"]);
    expect(nameOfTrainerOf("p2-spinarak")).toBe("Amy");
    expect(nameOfTrainerOf("p2-ledyba")).toBe("Mimi");
  });

  it.each([
    [Language.French, "Lévy", "Tatia"],
    [Language.English, "Tate", "Liza"],
    [Language.Spanish, "Vito", "Leti"],
  ])("shares the gym leaders' team in turn (%s)", async (language, first, second) => {
    const { nameOfTrainerOf } = await against(["leader-tate-and-liza"], language);
    expect(["p2-claydol", "p2-xatu", "p2-lunatone", "p2-solrock"].map(nameOfTrainerOf)).toEqual([
      first,
      second,
      first,
      second,
    ]);
  });

  it("keeps each team with its own trainers when a pair joins another one", async () => {
    const { nameOfTrainerOf, figures } = await against([
      "johto-psychic-m-greg",
      "johto-twins-amy-and-mimi",
    ]);
    expect(figures).toHaveLength(3);
    expect(nameOfTrainerOf("p2-spinarak")).toBe("Amy");
    expect(nameOfTrainerOf("p2-ledyba")).toBe("Mimi");
  });
});

describe("a battle against several trainers (plan 313)", () => {
  const pair = gymLineup(newAdventureSave("Red"), "celadon-city").slice(0, 2);
  const encounter = {
    kind: "trainer",
    nodeId: "celadon-city",
    trainerIds: pair.map((trainer) => trainer.id),
  } as const;

  it("lines up every team and trainer on one side, each with their own portrait", async () => {
    const celadon = new WorldMapGraph(await loadKantoWorldMap()).node("celadon-city");
    const { setup } = buildAdventureCombat(buildTestSave("celadopole"), encounter, celadon);
    const [player, foes] = setup.teams;
    const context = setup.adventure;
    const foeTrainers = (context?.trainerIds ?? []).filter((id) => id.startsWith("p2-"));

    expect(setup.teams).toHaveLength(2);
    expect(player?.pokemonDefinitionIds).toHaveLength(6);
    expect(foes?.pokemonDefinitionIds).toEqual([
      ...pair.flatMap((trainer) => trainer.team.map((member) => member.species)),
      "trainer-fillette",
      "trainer-pique-nique",
    ]);
    expect(foeTrainers.map((id) => context?.trainerNames[id])).toEqual(
      pair.map((trainer) => trainer.name),
    );
    expect(foeTrainers.map((id) => context?.trainerPortraits[id])).toEqual([
      "portrait:lass",
      "portrait:picnicker",
    ]);
  });

  it("pays every reward and marks every trainer beaten, once", () => {
    const save = buildTestSave("celadopole");
    const money = save.money;
    const reward = pair.reduce((total, trainer) => total + trainer.reward, 0);
    const outcome = adventureOutcome(encounter, {}, save);

    expect(applyAdventureOutcome(save, outcome)).toEqual([{ kind: "money", amount: reward }]);
    expect(save.defeatedTrainers).toEqual(expect.arrayContaining([...encounter.trainerIds]));
    expect(applyAdventureOutcome(save, outcome)).toEqual([]);
    expect(save.money).toBe(money + reward);
  });

  it.each([false, true])("beats nobody when the player loses (quit: %s)", (quit) => {
    const save = buildTestSave("celadopole");
    const { money, defeatedTrainers } = structuredClone(save);

    applyAdventureOutcome(save, adventureOutcome(encounter, { won: false, quit }, save));

    expect(save.money).toBe(money - Math.floor(money / 2));
    expect(save.defeatedTrainers).toEqual(defeatedTrainers);
  });
});

describe("a rival woken by another battle", () => {
  /** Écorcia, le Puits Ramoloss libéré, Silver et Hector encore debout. */
  function inAzalea() {
    const save = buildTestSave("johto-mortimer");
    save.defeatedTrainers = save.defeatedTrainers.filter(
      (id) => id !== "leader-bugsy" && !id.startsWith("johto-rival-azalea"),
    );
    const rival = pendingRival(save, "azalea-town")?.trainer.id ?? "";
    const fight = (trainerId: string, won = true) => {
      const encounter = {
        kind: "trainer",
        nodeId: "azalea-town",
        trainerIds: [trainerId],
      } as const;
      applyAdventureOutcome(save, adventureOutcome(encounter, { won, quit: !won }, save));
      return departureEvent(save, "azalea-town", "ilex-forest-east")?.kind;
    };
    return { rival, fight };
  }

  it("holds the player back after the gym, until he is fought", () => {
    const { rival, fight } = inAzalea();

    expect(fight("leader-bugsy")).toBe("rival");
    expect(fight(rival)).not.toBe("rival");
  });

  it("lets go a player who just gave up against him", () => {
    const { rival, fight } = inAzalea();

    expect(fight(rival, false)).not.toBe("rival");
  });
});

describe("a rival met in a tournament", () => {
  const lose = (trainerId: string, siteId: string) => {
    const save = buildTestSave("galar-ligue");
    const encounter = { kind: "trainer", nodeId: "wyndon", trainerIds: [trainerId] } as const;
    applyAdventureOutcome(save, adventureOutcome(encounter, { won: false }, save));
    return nextSiteOpponents(save, siteId)[0]?.id;
  };

  it("has to be beaten: losing starts the round again", () => {
    expect(lose("galar-marnie-galar-semifinals", "galar-semifinals")).toBe(
      "galar-marnie-galar-semifinals",
    );
    expect(lose("galar-bede-galar-finals", "galar-finals")).toBe("galar-bede-galar-finals");
  });

  it("sends the player back to the first rival of the round after losing to the second", () => {
    const save = buildTestSave("galar-ligue");
    const [first] = nextSiteOpponents(save, "galar-semifinals");
    save.defeatedTrainers.push(first?.id ?? "");
    const [second] = nextSiteOpponents(save, "galar-semifinals");
    const encounter = {
      kind: "trainer",
      nodeId: "wyndon",
      trainerIds: [second?.id ?? ""],
    } as const;

    applyAdventureOutcome(save, adventureOutcome(encounter, { won: false }, save));

    expect(second?.kind).toBe("rival");
    expect(nextSiteOpponents(save, "galar-semifinals")).toEqual([first]);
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
      trainerIds: ["leader-brock"],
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

    expect(evolveWithItem(save, pikachu.uid, "thunder-stone")).toMatchObject({
      from: "pikachu",
      to: "raichu",
    });

    expect(pikachu.species).toBe("raichu");
    expect(pikachu.currentHp).toBe(maxHpOf(pikachu) - 5);
    expect(save.bag["thunder-stone"]).toBe(0);
  });

  it("keeps a hurt Nincada standing, although Shedinja has fewer HP", () => {
    const save = newAdventureSave("Red");
    const nincada = createOwnedPokemon(save, "nincada", 20, () => 0);
    nincada.currentHp = 5;
    save.team.push(nincada);
    save.bag["linking-cord"] = 1;

    expect(evolveWithItem(save, nincada.uid, "linking-cord")?.to).toBe("shedinja");
    expect(nincada.currentHp).toBe(1);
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

describe("a trial of Alola (plan 331)", () => {
  const trial = async (trainerId: string) => {
    const node = new WorldMapGraph(await loadAlolaWorldMap()).node("verdant-cavern");
    const encounter = { kind: "trainer", nodeId: node.id, trainerIds: [trainerId] } as const;
    const { adventure } = buildAdventureCombat(
      buildTestSave("alola-altheo"),
      encounter,
      node,
    ).setup;
    const foeTrainers = adventure?.trainerIds.filter((id) => id.startsWith(PlayerId.Player2)) ?? [];
    return { stages: Object.values(adventure?.statStages ?? {}), foeTrainers };
  };

  it("raises the stats of the Totem Pokémon alone, and puts no Trainer on the field", async () => {
    expect(await trial("alola-totem-ilima")).toEqual({
      stages: [{ defense: 1 }],
      foeTrainers: [],
    });
  });

  it("raises nothing for the fights before it", async () => {
    expect((await trial("alola-trial-ilima-1")).stages).toEqual([]);
  });
});

describe("leaving a battle from its menu", () => {
  it("runs from wild Pokémon, and never says that the game is lost", () => {
    const labels = abandonLabels({ kind: "wild", nodeId: "route-1-1", foes: [] });

    expect(t(labels.entry)).toBe("Fuir");
    expect(t(labels.confirm)).toBe("Fuir ce combat ?");
  });

  it("counts as a defeat against a trainer", () => {
    const labels = abandonLabels({ kind: "trainer", nodeId: "pewter-city", trainerIds: [] });

    expect(t(labels.entry)).toBe("Abandonner");
    expect(t(labels.confirm)).toBe("Abandonner ce combat ? Il comptera comme une défaite.");
  });
});

describe("trainer sprites", () => {
  it("are packed for every character", () => {
    const missing = Object.values(TRAINER_CHARACTERS).filter(
      ({ sprite }) => !(`trainer-${sprite}` in spriteManifest.atlas),
    );

    expect(missing).toEqual([]);
  });
});
