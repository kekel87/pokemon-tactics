import { WorldMapGraph } from "@pokemon-tactic/core";
import { AdventureRegionId, JohtoFlag, loadKantoWorldMap } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome, firstSighting } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import {
  type AdventureBattleOutcome,
  type AdventureEncounter,
  applyAdventureOutcome,
  beginEncounter,
} from "../campaign/adventure-combat";
import { type AdventureSave, createOwnedPokemon } from "../campaign/adventure-save";
import { requireAdventure, startAdventure, updateAdventure } from "../campaign/adventure-store";
import { travelToRegion } from "../campaign/region-travel";
import { buildTestSave, type TestSaveName } from "../campaign/test-saves";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { AdventureDirector, type DirectorDialogue } from "./adventure-director";
import { AfterBattle } from "./after-battle";
import { mapCharacters } from "./map-characters";
import { regionOf } from "./regions";
import { story } from "./story-text";
import {
  arrivalEvent,
  departureEvent,
  Flag,
  gymLineup,
  KeyItem,
  legendAt,
  lockBetween,
  pendingTrainers,
  rematchTrainers,
  siteLineup,
  snorlaxAt,
} from "./storyline";
import { settleWanderers } from "./wanderers";
import { travelEvent, wildSightingAt, wildSightings } from "./wild-sightings";

const flush = async (): Promise<void> => {
  for (let index = 0; index < 20; index++) {
    await Promise.resolve();
  }
};

function harness(choice = 0) {
  const said: string[] = [];
  const fights: AdventureEncounter[] = [];
  const opened = { count: 0 };
  const dialogue: DirectorDialogue = {
    say: async (line: DialogueLine) => {
      said.push(line.text);
    },
    sayAll: async (lines: readonly DialogueLine[]) => {
      said.push(...lines.map((line) => line.text));
    },
    choose: async () => choice,
    chooseCard: async () => 0,
    ask: async (_line: DialogueLine, fallback: string) => fallback,
    close: () => undefined,
  };
  const director = new AdventureDirector({
    dialogue,
    evolve: async () => () => undefined,
    fight: (encounter) => {
      fights.push(encounter);
    },
    alert: async () => undefined,
    openRegion: () => {
      opened.count++;
    },
  });
  return { director, dialogue, said, fights, opened };
}

async function runAction(director: AdventureDirector, nodeId: string, label: string) {
  const graph = new WorldMapGraph(await regionOf(requireAdventure()).loadWorldMap());
  const action = director
    .actionsAt(graph.node(nodeId), () => undefined)
    .find((item) => item.label === label);
  if (action?.run === undefined) {
    throw new Error(`no action "${label}" at ${nodeId}`);
  }
  action.run();
  await flush();
}

async function shopAt(director: AdventureDirector, nodeId: string) {
  const graph = new WorldMapGraph(await loadKantoWorldMap());
  let stock: readonly string[] = [];
  director
    .actionsAt(graph.node(nodeId), (items) => {
      stock = items;
    })
    .find((item) => item.label === story("menu.shop"))
    ?.run?.();
  return stock;
}

async function finish(
  { director, dialogue }: Pick<ReturnType<typeof harness>, "director" | "dialogue">,
  encounter: AdventureEncounter | undefined,
  won: boolean,
): Promise<void> {
  if (encounter === undefined) {
    throw new Error("no fight started");
  }
  const outcome = adventureOutcome(encounter, { won });
  const afterBattle = new AfterBattle({
    dialogue,
    readOutcome: () => outcome,
    leave: (result) => director.playReturn(result),
  });
  await afterBattle.end(() => undefined);
  await afterBattle.leave();
  await flush();
}

function settle(outcome: AdventureBattleOutcome): void {
  updateAdventure((save) => {
    applyAdventureOutcome(save, outcome);
  });
}

function start(name: TestSaveName): void {
  startAdventure(buildTestSave(name));
}

describe("AdventureDirector, buildings of the story (plan 259)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("chains the S.S. Anne trainers one after another when the player goes on, then gives HM Cut", async () => {
    start("carmin");
    const { director, dialogue, said, fights } = harness();
    const lineup = siteLineup(requireAdventure(), "ss-anne");

    await runAction(director, "vermilion-city", story("site.ss-anne"));
    for (const _trainer of lineup) {
      await finish({ director, dialogue }, fights.at(-1), true);
    }

    expect(fights.flatMap((fight) => (fight.kind === "trainer" ? fight.trainerIds : []))).toEqual(
      lineup.map((trainer) => trainer.id),
    );
    expect(requireAdventure().keyItems).toContain(KeyItem.Cut);
    expect(said).toContain(story("reward.cut"));
  });

  it("sells the status heals everywhere, Hyper Potion and Full Heal only from Celadon on", async () => {
    start("celadopole");
    const { director } = harness();

    const cerulean = await shopAt(director, "cerulean-city");
    const celadon = await shopAt(director, "celadon-city");

    expect(cerulean).toEqual(
      expect.arrayContaining(["paralyze-heal", "burn-heal", "ice-heal", "awakening"]),
    );
    expect(cerulean).not.toContain("full-heal");
    expect(celadon).toEqual(expect.arrayContaining(["hyper-potion", "full-heal", "ultra-ball"]));
  });

  it("keeps the gym closed by the tree until HM Cut", async () => {
    start("carmin");
    const { director, said, fights } = harness();

    await runAction(director, "vermilion-city", story("menu.gym"));

    expect(said).toEqual([story("lock.gymTree")]);
    expect(fights).toEqual([]);
  });

  it("says a lost League match in Galar's own words, which has no Elite Four", async () => {
    start("galar-tarak");
    const { director, dialogue, said, fights } = harness();

    await runAction(director, "wyndon", story("galar.site.champion"));
    await finish({ director, dialogue }, fights.at(-1), false);

    expect(said).toContain(story("galar.wording.leagueLost"));
    expect(said).not.toContain(story("league.lost"));
  });

  it("starts the League over after a defeat, and enters the Hall of Fame after the Champion", async () => {
    start("ligue");
    const { director, dialogue, said, fights } = harness();
    const league = siteLineup(requireAdventure(), "elite-four");

    await runAction(director, "indigo-plateau", story("site.elite-four"));
    await finish({ director, dialogue }, fights.at(-1), true);
    await runAction(director, "indigo-plateau", story("site.elite-four"));
    await finish({ director, dialogue }, fights.at(-1), false);
    expect(requireAdventure().defeatedTrainers).not.toContain(league[0]?.id);
    expect(said).toContain(story("league.lost"));
    expect(said.filter((text) => text.startsWith(story("outcome.lost")))).toHaveLength(1);

    for (const _trainer of league) {
      await runAction(director, "indigo-plateau", story("site.elite-four"));
      await finish({ director, dialogue }, fights.at(-1), true);
    }

    expect(requireAdventure().flags).toContain(Flag.HallOfFame);
    expect(league.at(-1)?.kind).toBe("champion");
  });

  it("offers the Elite Four together once the League is won, and leaves the League alone", async () => {
    const challenge = story("challenge.elite-four");
    start("ligue");
    await expect(runAction(harness().director, "indigo-plateau", challenge)).rejects.toThrow();

    start("conseil-reuni");
    const { director, dialogue, said, fights } = harness();
    const before = structuredClone(requireAdventure());
    await runAction(director, "indigo-plateau", challenge);
    expect(said).toEqual([
      story("challenge.elite-four.lance", { name: "Red" }),
      story("challenge.elite-four.lorelei"),
      story("challenge.elite-four.bruno"),
      story("challenge.elite-four.agatha"),
    ]);
    expect(fights).toHaveLength(1);

    await finish({ director, dialogue }, fights.at(-1), false);
    expect(requireAdventure().defeatedTrainers).toEqual(before.defeatedTrainers);
    expect(requireAdventure().money).toBe(before.money / 2);
    expect(said).not.toContain(story("league.lost"));

    await runAction(director, "indigo-plateau", challenge);
    await finish({ director, dialogue }, fights.at(-1), true);
    expect(requireAdventure().money).toBe(before.money / 2 + 22_800);
    expect(requireAdventure().flags).toEqual(before.flags);
    expect(said.at(-1)).toBe(story("challenge.elite-four.won"));
    expect(fights).toHaveLength(2);
  });

  it("goes back to the map when the player declines the Elite Four together", async () => {
    start("conseil-reuni");
    const { director, fights } = harness(1);
    await runAction(director, "indigo-plateau", story("challenge.elite-four"));
    expect(fights).toEqual([]);
  });

  it("ends the League of Johto with Lance, who speaks as its Champion", async () => {
    start("johto-ligue");
    const { director, dialogue, said, fights } = harness();
    const league = siteLineup(requireAdventure(), "johto-elite-four");

    for (const _trainer of league) {
      await runAction(director, "indigo-plateau", story("site.elite-four"));
      await finish({ director, dialogue }, fights.at(-1), true);
    }

    expect(said).toContain(story("leader.johto-elite-four-lance.intro"));
    expect(said).not.toContain(story("leader.lance.intro"));
    expect(said).toContain(story("oak.hallOfFame", { name: "Red" }));
    expect(requireAdventure().flags).toContain(JohtoFlag.HallOfFame);
  });

  it("gives Eevee once, to the box when the team is full", async () => {
    start("parmanie");
    const { director, said } = harness();

    await runAction(director, "celadon-city", story("gift.eevee.place"));

    const save = requireAdventure();
    expect(save.box.map((pokemon) => pokemon.species)).toEqual(["eevee"]);
    expect(save.box[0]?.level).toBe(25);
    expect(said.at(-1)).toBe(story("outcome.capturedBox", { pokemon: "Évoli" }));
    await expect(runAction(director, "celadon-city", story("gift.eevee.place"))).rejects.toThrow();
  });

  it("offers a stronger rematch to route trainers after the League, and pays again", async () => {
    start("apres-ligue");
    const { director, dialogue, fights } = harness();
    const trainer = rematchTrainers(requireAdventure(), "route-24-1")[0];
    if (trainer === undefined) {
      throw new Error("no rematch on route 24");
    }
    const money = requireAdventure().money;

    await runAction(director, "route-24-1", story("menu.rematch", { trainer: trainer.name }));
    await finish({ director, dialogue }, fights.at(-1), true);

    expect(fights.at(-1)).toMatchObject({
      kind: "trainer",
      trainerIds: [trainer.id],
      rematch: true,
    });
    expect(requireAdventure().money).toBe(money + trainer.reward);
  });
});

describe("AdventureDirector, several trainers in one battle (plan 313)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const LYSANDRE = "kalos-lysandre-lysandre-labs";
  const idsOf = (fights: readonly AdventureEncounter[]) =>
    fights.map((fight) => (fight.kind === "trainer" ? fight.trainerIds : []));

  it("groups Celadon's pupils, lets each one speak, and leaves Erika alone", async () => {
    start("celadopole");
    const { director, dialogue, said, fights } = harness();
    const [lass, picnicker, beauty, erika] = gymLineup(requireAdventure(), "celadon-city");
    if (lass === undefined || picnicker === undefined) {
      throw new Error("Celadon Gym has no pupils");
    }

    await runAction(director, "celadon-city", story("menu.gym"));
    expect(said).toEqual([
      story("gym.trainer"),
      story("trainer.challenge", { trainer: lass.name }),
      story("trainer.joins", { trainer: picnicker.name }),
    ]);
    await finish({ director, dialogue }, fights.at(-1), true);
    await finish({ director, dialogue }, fights.at(-1), true);

    expect(idsOf(fights)).toEqual([[lass.id, picnicker.id], [beauty?.id], [erika?.id]]);
  });

  it("lets the chief of a team say his own line before the battle", async () => {
    start("kalos-labos");
    const { director, said } = harness();
    updateAdventure((save) => {
      const lineup = siteLineup(save, "lysandre-labs").map(({ id }) => id);
      save.defeatedTrainers.push(...lineup.slice(0, lineup.indexOf(LYSANDRE)));
    });

    await runAction(director, "lumiose-city", story("kalos.site.labs"));

    expect(said).toEqual([story(`leader.${LYSANDRE}.intro`)]);
  });

  it("keeps the whole group waiting after a defeat", async () => {
    start("celadopole");
    const { director, dialogue, fights } = harness();

    await runAction(director, "celadon-city", story("menu.gym"));
    await finish({ director, dialogue }, fights.at(-1), false);
    await runAction(director, "celadon-city", story("menu.gym"));

    expect(idsOf(fights)[0]).toHaveLength(2);
    expect(idsOf(fights)[1]).toEqual(idsOf(fights)[0]);
  });

  it("offers one entry per group in the menu of the place", async () => {
    start("carmin");
    const { director } = harness();
    const graph = new WorldMapGraph(await loadKantoWorldMap());
    const [first, second, third] = pendingTrainers(requireAdventure(), "route-11-3");

    const labels = director
      .actionsAt(graph.node("route-11-3"), () => undefined)
      .map((item) => item.label);

    expect(labels).toContain(
      story("menu.challenge", { trainer: `${first?.name} et ${second?.name}` }),
    );
    expect(labels).toContain(story("menu.challenge", { trainer: third?.name ?? "" }));
  });
});

describe("AdventureDirector, leaving a battle from its placement (plan 308)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function awaitRival(nodeId: string): void {
    updateAdventure((save) => {
      save.position = nodeId;
      save.defeatedTrainers = save.defeatedTrainers.filter(
        (id) => !id.startsWith("rival-cerulean") && !id.startsWith("rival-route-22"),
      );
    });
  }

  function beginWith(fights: readonly AdventureEncounter[]): void {
    const fight = fights.at(-1);
    if (fight === undefined) {
      throw new Error("no fight started");
    }
    beginEncounter(fight);
  }

  async function meetRival(director: AdventureDirector, nodeId: string): Promise<void> {
    const event = arrivalEvent(requireAdventure(), nodeId, null);
    if (event?.kind !== "rival") {
      throw new Error(`no rival at ${nodeId}`);
    }
    director.play(event, nodeId);
    await flush();
  }

  it.each([
    ["cerulean-city", "route-24-1"],
    ["route-22-1", "route-22-2"],
  ])("keeps the rival of %s in the way", async (nodeId, next) => {
    start("azuria");
    awaitRival(nodeId);
    const { director, fights } = harness();

    await meetRival(director, nodeId);
    const event = departureEvent(requireAdventure(), nodeId, next);

    expect(fights).toHaveLength(1);
    expect(event?.kind).toBe("rival");
  });

  it("lets the player go once beaten by the rival, or fled from the battle itself", async () => {
    start("azuria");
    awaitRival("cerulean-city");
    updateAdventure((save) => {
      save.lastCenter = "cerulean-city";
    });
    const { director, fights } = harness();

    await meetRival(director, "cerulean-city");
    const fight = fights.at(-1);
    if (fight === undefined) {
      throw new Error("no fight started");
    }
    settle(adventureOutcome(fight, { won: false, quit: true }));
    expect(requireAdventure().position).toBe("cerulean-city");
    expect(departureEvent(requireAdventure(), "cerulean-city", "route-24-1")).toBeNull();

    await meetRival(director, "cerulean-city");
    expect(departureEvent(requireAdventure(), "cerulean-city", "route-24-1")?.kind).toBe("rival");

    settle(adventureOutcome(fight, { won: false }));
    expect(departureEvent(requireAdventure(), "cerulean-city", "route-24-1")).toBeNull();
  });

  it.each<TestSaveName>(["rival-balade", "legendaire-errant"])(
    "signs what the wandering rival says, champion or not (%s)",
    async (name) => {
      start(name);
      settleWanderers(new WorldMapGraph(await loadKantoWorldMap()));
      const character = mapCharacters(requireAdventure()).find(
        (each) => each.kind !== "legend" && each.trainers[0]?.kind !== "rocket",
      );
      if (character === undefined) {
        throw new Error("no rival on the map");
      }
      const { director, dialogue } = harness(1);
      const asked = vi.spyOn(dialogue, "choose");

      director.play({ kind: "character", character }, character.node);
      await flush();

      expect(asked.mock.calls[0]?.[0]).toMatchObject({ name: "Blue", portrait: "blue" });
    },
  );

  it("does not chain Route 22's second rival right after the first one", async () => {
    start("ligue");
    awaitRival("route-22-1");
    const { director, fights } = harness();

    await meetRival(director, "route-22-1");
    const fight = fights.at(-1);
    if (fight === undefined) {
      throw new Error("no fight started");
    }
    settle(adventureOutcome(fight, { won: false }));

    expect(departureEvent(requireAdventure(), "route-22-1", "route-22-2")).toBeNull();
    expect(arrivalEvent(requireAdventure(), "route-22-1", null)).toMatchObject({
      kind: "rival",
      text: "rival.route22Late",
    });
  });

  it("keeps the legendary Pokemon until its battle really starts", async () => {
    start("apres-ligue");
    const { director, fights } = harness();

    await runAction(director, "cerulean-cave", story("legend.action", { pokemon: "Mewtwo" }));

    expect(fights).toHaveLength(1);
    expect(legendAt(requireAdventure(), "cerulean-cave")?.species).toBe("mewtwo");

    beginWith(fights);
    expect(legendAt(requireAdventure(), "cerulean-cave")).toBeNull();
  });

  it("keeps Snorlax asleep across the road until its battle really starts", async () => {
    start("ronflex");
    const { director, fights } = harness();

    await runAction(director, "route-12-1", story("snorlax.action"));

    expect(fights).toHaveLength(1);
    expect(snorlaxAt(requireAdventure(), "route-12-1")).toBe(Flag.SnorlaxRoute12);
    expect(lockBetween(requireAdventure(), "route-12-1", "route-12-4")).not.toBeNull();

    beginWith(fights);
    expect(snorlaxAt(requireAdventure(), "route-12-1")).toBeNull();
    expect(lockBetween(requireAdventure(), "route-12-1", "route-12-4")).toBeNull();
  });
});

describe("AdventureDirector, wild Pokémon in sight (plan 310)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
    start("azuria");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function sightedNode(): string {
    const node = wildSightings(requireAdventure())[0]?.node;
    if (node === undefined) {
      throw new Error("no wild Pokémon in sight");
    }
    return node;
  }

  async function stopAt(director: AdventureDirector, node: string): Promise<void> {
    const event = travelEvent(requireAdventure(), node, null, false);
    if (event === null) {
      throw new Error(`nothing happens at ${node}`);
    }
    director.play(event, node);
    await flush();
  }

  it("fights the very group in sight when Red stops there and accepts", async () => {
    const { director, fights } = harness();
    const node = sightedNode();
    const foes = wildSightingAt(requireAdventure(), node);

    await stopAt(director, node);

    expect(fights).toEqual([{ kind: "wild", nodeId: node, foes, sighted: true }]);
  });

  it("lets Red walk on by, and keeps the wild Pokémon for later", async () => {
    const { director, fights } = harness(1);
    const node = sightedNode();

    await stopAt(director, node);

    expect(fights).toEqual([]);
    expect(wildSightingAt(requireAdventure(), node)).not.toBeNull();
  });

  it("stays there when the player quits at the placement, or closes the page in battle", async () => {
    const { director, fights } = harness();
    const node = sightedNode();
    const foes = wildSightingAt(requireAdventure(), node);
    const before = structuredClone(requireAdventure());

    await stopAt(director, node);
    const back = harness();
    back.director.start();
    await flush();

    expect(requireAdventure()).toEqual(before);
    expect(back.said).toEqual([]);
    expect(travelEvent(requireAdventure(), node, null, false)).toEqual({ kind: "wild", foes });

    const fight = fights.at(-1);
    if (fight === undefined) {
      throw new Error("no fight started");
    }
    beginEncounter(fight);
    expect(wildSightingAt(requireAdventure(), node)).toEqual(foes);
  });

  it("joins the species of a group with a real « et »", async () => {
    const { director, dialogue } = harness(1);
    const choose = vi.spyOn(dialogue, "choose");
    director.play(
      {
        kind: "wild",
        foes: [
          { species: "pidgey", level: 3 },
          { species: "pidgey", level: 3 },
          { species: "rattata", level: 3 },
        ],
      },
      sightedNode(),
    );
    await flush();
    expect(choose.mock.calls[0]?.[0].text).toContain("Roucool ×2 et Rattata");
  });

  it("does not open its box over an evolution", async () => {
    const { director, dialogue, fights } = harness();
    const { node, foes, encounter } = firstSighting(requireAdventure());
    const announced: string[] = [];
    dialogue.say = (line) => {
      announced.push(line.text);
      return new Promise<never>(() => undefined);
    };

    director.playReturn({
      outcome: adventureOutcome(encounter),
      lines: [
        {
          kind: "evolved",
          uid: "p1",
          from: "caterpie",
          to: "metapod",
          learned: [],
          wantsToLearn: [],
        },
      ],
    });
    director.play({ kind: "wild", foes }, node);
    await flush();

    expect(announced).toHaveLength(1);
    expect(fights).toEqual([]);
  });

  it("waits for the moves still to answer before opening its box", async () => {
    const { director, dialogue, fights } = harness();
    const { node, foes } = firstSighting(requireAdventure());
    const asked: string[] = [];
    dialogue.choose = async (line) => {
      asked.push(line.text);
      return 0;
    };
    updateAdventure((save) => {
      const pokemon = createOwnedPokemon(save, "charmander", 12);
      pokemon.moveIds = ["tackle", "tail-whip", "pound", "quick-attack"];
      save.box.push(pokemon);
      save.pendingMoves = [{ uid: pokemon.uid, moveId: "metal-claw" }];
    });

    director.start();
    director.play({ kind: "wild", foes }, node);
    await flush();
    expect(asked).toHaveLength(1);
    expect(requireAdventure().pendingMoves).toEqual([]);
    expect(fights).toEqual([]);

    await stopAt(director, node);
    expect(asked).toHaveLength(2);
    expect(fights).toHaveLength(1);
  });

  it("offers it in the step's menu, next to the usual search, until it is beaten", async () => {
    const { director, dialogue, fights } = harness();
    const node = sightedNode();
    const graph = new WorldMapGraph(await loadKantoWorldMap());
    const labels = () =>
      director.actionsAt(graph.node(node), () => undefined).map((item) => item.label);
    const [fight, search] = labels();
    expect(search).toBe(story("menu.search"));

    await runAction(director, node, fight ?? "");
    expect(fights.at(-1)).toMatchObject({ kind: "wild", nodeId: node, sighted: true });
    await finish({ director, dialogue }, fights.at(-1), true);

    expect(labels()).toEqual([story("menu.search")]);
  });
});

describe("leaving for another region", () => {
  const leave = () => story("menu.travel", { region: story("region.johto") });

  it("offers it at Indigo Plateau, then gives a starter, sent to the PC when the team is full", async () => {
    startAdventure(buildTestSave("kanto-fini"));
    const { director, said, opened } = harness();
    const team = requireAdventure().team.map(({ uid }) => uid);

    await runAction(director, "indigo-plateau", leave());
    expect(opened.count).toBe(1);
    expect(requireAdventure().region).toBe("johto");

    said.length = 0;
    director.start();
    await flush();
    const save = requireAdventure();
    expect(save.playerName).toBe("Red");
    expect(said).not.toContain(story("johto.elm.askName"));
    expect(said).toContain(story("starter.toBox", { pokemon: "Germignon" }));
    expect(save.team.map(({ uid }) => uid)).toEqual(team);
    expect(save.box.at(-1)).toMatchObject({ species: "chikorita", level: 5 });
    expect(save.flags).toContain(JohtoFlag.IntroDone);
  });

  it("welcomes a League Champion in either region, without a beginner's lesson", async () => {
    const red = { name: "Red" };
    const arrive = async (from: TestSaveName, to: AdventureRegionId): Promise<string[]> => {
      const save = buildTestSave(from);
      travelToRegion(save, to);
      startAdventure(save);
      const { director, said } = harness();
      director.start();
      await flush();
      return said;
    };

    expect(await arrive("kanto-fini", AdventureRegionId.Johto)).toEqual([
      story("johto.elm.champion", red),
      story("johto.elm.confirm", { pokemon: "Germignon" }),
      story("starter.toBox", { pokemon: "Germignon" }),
      story("johto.elm.go", red),
    ]);
    expect(await arrive("johto-lugia", AdventureRegionId.Kanto)).toEqual([
      story("oak.champion", red),
      story("blue.hey"),
      story("oak.confirm", { pokemon: "Bulbizarre" }),
      story("starter.toBox", { pokemon: "Bulbizarre" }),
      story("blue.pick", { pokemon: "Salamèche" }),
      story("blue.challenge", red),
    ]);
    // Nabil a déjà son Moumouton : c'est le starter qu'il prend qui est nommé.
    expect(await arrive("kanto-fini", AdventureRegionId.Galar)).toContain(
      story("galar.hop.pick", { pokemon: "Larméléon" }),
    );
  });

  it("changes nothing when the player stays", async () => {
    startAdventure(buildTestSave("kanto-fini"));
    const before = structuredClone(requireAdventure());
    const { director, opened } = harness(1);

    await runAction(director, "indigo-plateau", leave());

    expect(opened.count).toBe(0);
    expect(requireAdventure()).toEqual(before);
  });
});

describe("the Pokédex, given only once whatever the region", () => {
  const red = { name: "Red" };

  /** Va chercher ce qui donne le Pokédex dans la région de `save`, et rend ce qui s'y dit. */
  async function receivePokedex(save: AdventureSave): Promise<string[]> {
    startAdventure(save);
    const { director, said } = harness();
    if (save.region === AdventureRegionId.Johto) {
      await runAction(director, "route-30-3", story("johto.visit.mrPokemon"));
    } else {
      updateAdventure((draft) => {
        draft.flags.push(Flag.ParcelReceived);
        draft.keyItems.push("parcel");
      });
      await runAction(director, "pallet-town", story("menu.lab"));
    }
    return said;
  }

  function arriving(from: TestSaveName, to: AdventureRegionId): AdventureSave {
    const save = buildTestSave(from);
    travelToRegion(save, to);
    return save;
  }

  it("is given in a game begun in Johto, as in one begun in Kanto", async () => {
    expect(await receivePokedex(buildTestSave("johto-depart"))).toEqual([
      story("johto.mrPokemon.egg"),
      story("johto.egg.got"),
      story("johto.oak.pokedex"),
      story("pokedex.got"),
      story("johto.mrPokemon.rest"),
    ]);
    expect(requireAdventure().keyItems).toEqual(["mystery-egg", KeyItem.Pokedex]);

    expect(await receivePokedex(buildTestSave("apres-labo"))).toEqual([
      story("oak.parcel", red),
      story("parcel.reward"),
      story("oak.go"),
    ]);
    expect(requireAdventure().keyItems).toEqual([KeyItem.Pokedex]);
  });

  it("is not given again in Johto to a player from Kanto, who still gets the egg", async () => {
    const said = await receivePokedex(arriving("kanto-fini", AdventureRegionId.Johto));

    expect(said).toEqual([
      story("johto.mrPokemon.egg"),
      story("johto.egg.got"),
      story("johto.oak.pokedexOwned", red),
      story("johto.mrPokemon.rest"),
    ]);
    const { keyItems, flags } = requireAdventure();
    expect(keyItems.filter((item) => item === KeyItem.Pokedex)).toHaveLength(1);
    expect(keyItems).toContain("mystery-egg");
    expect(flags).toContain(JohtoFlag.EggReceived);
  });

  it("is not given again in Kanto to a player from Johto, who still gets the Poké Balls", async () => {
    const save = arriving("johto-lugia", AdventureRegionId.Kanto);
    const balls = save.bag["poke-ball"] ?? 0;

    expect(await receivePokedex(save)).toEqual([
      story("oak.parcelOwned", red),
      story("balls.got"),
      story("oak.go"),
    ]);
    const { keyItems, bag, flags } = requireAdventure();
    expect(keyItems.filter((item) => item === KeyItem.Pokedex)).toHaveLength(1);
    expect(bag["poke-ball"]).toBe(balls + 5);
    expect(flags).toContain(Flag.ParcelDelivered);
  });
});
