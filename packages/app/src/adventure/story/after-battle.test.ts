import { HoennFlag } from "@pokemon-tactic/data";
import type { BattleOutcomeRewards } from "@pokemon-tactic/render-ports";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { firstSighting, adventureOutcome as outcomeOf } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import type {
  AdventureBattleOutcome,
  AdventureEncounter,
  AdventureReturn,
} from "../campaign/adventure-combat";
import { createOwnedPokemon, loadAdventureSave } from "../campaign/adventure-save";
import { requireAdventure, startAdventure, updateAdventure } from "../campaign/adventure-store";
import { buildTestSave, type TestSaveName } from "../campaign/test-saves";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { AdventureDirector } from "./adventure-director";
import { AfterBattle } from "./after-battle";
import { moveName, pokemonName } from "./story-lines";
import { badgeName, leaderLine, story } from "./story-text";
import { KeyItem, nextSiteOpponents, rivalAt, siteLineup } from "./storyline";
import { wildSightingAt } from "./wild-sightings";

const BROCK = "leader-brock";
const NEVER = new Promise<never>(() => undefined);

const wild: AdventureEncounter = {
  kind: "wild",
  nodeId: "route-1-1",
  foes: [{ species: "pidgey", level: 5 }],
};

const trainer = (trainerId: string, nodeId: string): AdventureEncounter => ({
  kind: "trainer",
  nodeId,
  trainerIds: [trainerId],
});

function harness(
  outcome: AdventureBattleOutcome,
  { choice = 0, closePageAt }: { choice?: number; closePageAt?: string } = {},
) {
  const steps: string[] = [];
  const panels: (BattleOutcomeRewards | undefined)[] = [];
  const returns: AdventureReturn[] = [];
  const readOutcome = vi.fn(() => outcome);
  const show = async (line: DialogueLine): Promise<void> => {
    steps.push(line.text);
    if (line.text === closePageAt) {
      await NEVER;
    }
  };
  const afterBattle = new AfterBattle({
    dialogue: {
      say: show,
      sayAll: async (lines) => {
        for (const line of lines) {
          await show(line);
        }
      },
      choose: async (line) => {
        await show(line);
        return choice;
      },
      close: () => undefined,
    },
    readOutcome,
    leave: (result) => {
      steps.push("map");
      returns.push(result);
    },
  });
  const end = () =>
    afterBattle.end((rewards) => {
      steps.push("panel");
      panels.push(rewards);
    });
  return { afterBattle, end, steps, panels, returns, readOutcome };
}

const flush = async (): Promise<void> => {
  for (let index = 0; index < 20; index++) {
    await Promise.resolve();
  }
};

function reopenSave(): void {
  const stored = loadAdventureSave();
  if (stored === null) {
    throw new Error("the save is gone");
  }
  startAdventure(stored);
}

async function openMap(asked: string[], answer: Promise<number>): Promise<void> {
  const silent = async (): Promise<void> => undefined;
  const director = new AdventureDirector({
    dialogue: {
      say: silent,
      sayAll: silent,
      choose: (line) => {
        asked.push(line.text);
        return answer;
      },
      chooseCard: async () => 0,
      ask: async (_line, fallback) => fallback,
      close: () => undefined,
    },
    evolve: async () => () => undefined,
    fight: () => undefined,
    alert: silent,
    openRegion: () => undefined,
  });
  director.start();
  await flush();
}

function start(name: TestSaveName): void {
  startAdventure(buildTestSave(name));
}

const KNOWN = ["tackle", "tail-whip", "pound", "quick-attack"];

function soloStarterKnowingFourMoves(): void {
  updateAdventure((save) => {
    save.team = [{ ...createOwnedPokemon(save, "charmander", 12), moveIds: [...KNOWN] }];
  });
}

const starterMoves = (): readonly string[] => requireAdventure().team[0]?.moveIds ?? [];

const manyFoes = Array.from({ length: 45 }, () => ({ species: "onix", level: 14 }));

const pendingMoves = (result: AdventureReturn | undefined): string[] =>
  (result?.lines ?? []).flatMap((line) => (line.kind === "wantsToLearn" ? [line.moveId] : []));

const asksFor = (moveId: string): string =>
  story("outcome.wantsToLearn", { pokemon: pokemonName("charmander"), move: moveName(moveId) });

describe("AfterBattle, everything after a fight on the combat screen (plan 311)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    { won: true, thanks: "hoenn.birch.saved" },
    { won: false, thanks: "hoenn.birch.savedAnyway" },
  ] as const)("ends the rescue of Birch, won $won, for free", async ({ won, thanks }) => {
    start("hoenn-depart");
    updateAdventure((save) => {
      save.flags = save.flags.filter((flag) => flag !== HoennFlag.IntroDone);
    });
    const { money, position } = requireAdventure();
    const rescue: AdventureEncounter = {
      kind: "wild",
      nodeId: "route-101-1",
      foes: [{ species: "poochyena", level: 2 }],
      rescue: true,
    };
    const { end, steps } = harness(outcomeOf(rescue, { won }));

    await end();

    expect(steps).toContain(story(thanks));
    expect(steps.at(-1)).toBe("panel");
    expect(requireAdventure()).toMatchObject({ money, position });
    expect(requireAdventure().flags).toContain(HoennFlag.IntroDone);
  });

  it("plays the leader's line and the badge, then the panel, then the moves, then the map", async () => {
    start("argenta");
    soloStarterKnowingFourMoves();
    const { afterBattle, end, steps, panels, returns } = harness(
      outcomeOf(trainer(BROCK, "pewter-city"), { defeated: manyFoes.slice(0, 30) }),
      { choice: KNOWN.length },
    );

    await end();
    expect(steps).toEqual([
      story("outcome.won"),
      leaderLine(BROCK, "won"),
      story("badge.got", { badge: badgeName("boulder-badge") }),
      story("machine.got", { move: moveName("rock-tomb") }),
      "panel",
    ]);
    expect(panels[0]?.money).toBeGreaterThan(0);
    expect(panels[0]?.experience).toBeGreaterThan(0);

    await afterBattle.leave();
    const pending = pendingMoves(returns[0]);
    expect(pending.length).toBeGreaterThan(0);
    expect(steps.slice(5)).toEqual([
      ...pending.flatMap((moveId) => [
        asksFor(moveId),
        story("outcome.didNotLearn", {
          pokemon: pokemonName("charmander"),
          move: moveName(moveId),
        }),
      ]),
      "map",
    ]);
    expect(starterMoves()).toEqual(KNOWN);
    expect(returns[0]?.lines).toContainEqual(
      expect.objectContaining({ kind: "evolved", from: "charmander", to: "charmeleon" }),
    );
  });

  it("replaces the move the player gives up, in the save too", async () => {
    start("argenta");
    soloStarterKnowingFourMoves();
    const { afterBattle, end, steps, returns } = harness(outcomeOf(wild, { defeated: manyFoes }), {
      choice: 1,
    });

    await end();
    await afterBattle.leave();

    const learned = pendingMoves(returns[0]).at(-1) ?? "";
    expect(starterMoves()).toEqual(["tackle", learned, "pound", "quick-attack"]);
    expect(loadAdventureSave()?.team[0]?.moveIds).toEqual(starterMoves());
    expect(steps.at(-1)).toBe("map");
  });

  it("writes the result once, whatever is asked again", async () => {
    start("argenta");
    const money = requireAdventure().money;
    const { afterBattle, end, panels, returns, readOutcome } = harness(
      outcomeOf(trainer(BROCK, "pewter-city")),
    );

    await end();
    const afterEnd = structuredClone(requireAdventure());
    await end();
    await Promise.all([afterBattle.leave(), afterBattle.leave()]);

    expect(readOutcome).toHaveBeenCalledTimes(1);
    expect(panels).toHaveLength(1);
    expect(returns).toHaveLength(1);
    expect(requireAdventure()).toEqual(afterEnd);
    expect(requireAdventure().money).toBe(money + (panels[0]?.money ?? 0));
    expect(requireAdventure().badges).toEqual(["boulder-badge"]);
  });

  it("keeps the victory when the page closes on the first line", async () => {
    start("argenta");
    const { end, steps } = harness(outcomeOf(trainer(BROCK, "pewter-city")), {
      closePageAt: story("outcome.won"),
    });

    void end();
    await flush();

    expect(steps).toEqual([story("outcome.won")]);
    const reloaded = loadAdventureSave();
    expect(reloaded?.badges).toEqual(["boulder-badge"]);
    expect(reloaded?.defeatedTrainers.filter((id) => id === BROCK)).toHaveLength(1);
  });

  it("keeps the levels when the page closes on the choice of a move", async () => {
    start("argenta");
    soloStarterKnowingFourMoves();
    const { afterBattle, end, steps, returns } = harness(outcomeOf(wild, { defeated: manyFoes }), {
      closePageAt: asksFor("fire-fang"),
    });

    await end();
    void afterBattle.leave();
    await flush();

    expect(steps.at(-1)).toBe(asksFor("fire-fang"));
    expect(returns).toEqual([]);
    expect(loadAdventureSave()?.team[0]?.level).toBeGreaterThan(12);
    expect(loadAdventureSave()?.team[0]?.moveIds).toEqual(KNOWN);
  });

  it.each([
    ["a line", story("outcome.won")],
    ["the choice itself", asksFor("fire-fang")],
  ])("asks again on the map for the moves left when the page closed on %s", async (_when, line) => {
    start("argenta");
    soloStarterKnowingFourMoves();
    const { afterBattle, end } = harness(
      outcomeOf(wild, { defeated: [...manyFoes, ...manyFoes] }),
      {
        closePageAt: line,
      },
    );
    void end().then(() => afterBattle.leave());
    await flush();
    reopenSave();
    const asked: string[] = [];

    await openMap(asked, NEVER);
    reopenSave();
    expect(starterMoves()).toEqual(KNOWN);
    await openMap(asked, Promise.resolve(1));

    const asksOnMap = (moveId: string): string =>
      story("outcome.wantsToLearn", {
        pokemon: pokemonName("charmeleon"),
        move: moveName(moveId),
      });
    expect(asked).toEqual([asksOnMap("fire-fang"), asksOnMap("fire-fang"), asksOnMap("slash")]);
    expect(starterMoves()).toEqual(["tackle", "slash", "pound", "quick-attack"]);
    reopenSave();
    await openMap(asked, Promise.resolve(1));
    expect(asked).toHaveLength(3);
  });

  it.each([
    ["bulbasaur", 12, 20, "seed-bomb", "ivysaur"],
    ["charmander", 15, 19, "fire-fang", "charmeleon"],
    ["charmander", 15, 37, "scary-face", "charizard"],
  ])(
    "asks once, on the map, what the levels and the evolution of %s (%i to %i) both offer",
    async (species, from, to, both, evolved) => {
      start("argenta");
      updateAdventure((save) => {
        const growing = { ...createOwnedPokemon(save, species, from), moveIds: [...KNOWN] };
        growing.experience = createOwnedPokemon(save, species, to).experience - 1;
        save.team = [growing];
      });
      const { afterBattle, end, steps, panels } = harness(
        outcomeOf(wild, { defeated: [{ species: "pidgey", level: 3 }] }),
        { choice: KNOWN.length },
      );

      await end();
      await afterBattle.leave();

      expect(requireAdventure().team[0]).toMatchObject({ species: evolved, level: to });
      expect(steps.filter((step) => step.includes(moveName(both)))).toEqual([]);
      expect(panels[0]?.pokemon[0]?.wantsToLearn).not.toContain(moveName(both));
      const asked: string[] = [];
      await openMap(asked, Promise.resolve(KNOWN.length));
      expect(asked.filter((line) => line.includes(moveName(both)))).toHaveLength(1);
      expect(new Set(asked).size).toBe(asked.length);
      expect(requireAdventure().pendingMoves).toEqual([]);
    },
  );

  it("still asks for a Pokemon moved to the PC, drops one that is gone or already knows the move", async () => {
    start("argenta");
    updateAdventure((save) => {
      const boxed = { ...createOwnedPokemon(save, "charmander", 14), moveIds: [...KNOWN] };
      const knowing = createOwnedPokemon(save, "charmander", 14);
      knowing.moveIds = ["fire-fang", "tackle", "pound", "growl"];
      save.box.push(boxed);
      save.team.push(knowing);
      save.pendingMoves = [
        { uid: "gone", moveId: "fire-fang" },
        { uid: knowing.uid, moveId: "fire-fang" },
        { uid: boxed.uid, moveId: "fire-fang" },
      ];
    });
    const asked: string[] = [];

    await openMap(asked, Promise.resolve(0));

    expect(asked).toEqual([asksFor("fire-fang")]);
    expect(requireAdventure().box[0]?.moveIds[0]).toBe("fire-fang");
    expect(requireAdventure().pendingMoves).toEqual([]);
  });

  it("tells a defeat against the rival, then the panel, then the map", async () => {
    start("azuria");
    const rival = rivalAt(requireAdventure(), "cerulean-city");
    if (rival === null) {
      throw new Error("no rival at Cerulean");
    }
    const { afterBattle, end, steps, panels } = harness(
      outcomeOf(trainer(rival.id, "cerulean-city"), { won: false }),
    );

    await end();
    await afterBattle.leave();

    expect(steps).toEqual([
      story("outcome.lost"),
      story("outcome.defeatRival"),
      story("rival.lost"),
      "panel",
      "map",
    ]);
    expect(panels).toEqual([
      { experience: 0, money: 0, moneyLost: 0, balance: requireAdventure().money, pokemon: [] },
    ]);
  });

  it("has Clavell point to Penny even after a defeat: the trame goes on to her", async () => {
    start("paldea-ligue");
    updateAdventure((draft) => {
      const yard = siteLineup(draft, "star-finale").map(({ id }) => id);
      draft.defeatedTrainers = draft.defeatedTrainers.filter((id) => !yard.includes(id));
    });
    const [clavell, penny] = siteLineup(requireAdventure(), "star-finale");
    const { end, steps } = harness(
      outcomeOf(trainer(clavell?.id ?? "", "mesagoza"), { won: false }),
    );

    await end();

    expect(nextSiteOpponents(requireAdventure(), "star-finale")).toEqual([penny]);
    expect(steps.join(" ")).toContain("Quelqu'un d'autre t'attend, dans l'ombre.");
  });

  it("sends Red back to the Center after a defeat against a leader, without badge nor reply", async () => {
    start("argenta");
    const { money, lastCenter } = requireAdventure();
    const { afterBattle, end, steps } = harness(
      outcomeOf(trainer(BROCK, "pewter-city"), { won: false }),
    );

    await end();
    await afterBattle.leave();

    const lost = Math.floor(money / 2);
    expect(steps).toEqual([story("outcome.lost"), story("outcome.defeat"), "panel", "map"]);
    expect(requireAdventure()).toMatchObject({
      money: money - lost,
      position: lastCenter,
      badges: [],
    });
  });

  it("only announces the capture after catching a wild Pokemon", async () => {
    start("argenta");
    const { afterBattle, end, steps } = harness(
      outcomeOf(wild, {
        captured: [
          {
            species: "pidgey",
            level: 5,
            currentHp: 5,
            moveIds: ["tackle"],
            nature: "hardy",
            gender: "male",
          },
        ],
      }),
    );

    await end();
    await afterBattle.leave();

    expect(steps).toEqual([
      story("outcome.won"),
      story("outcome.captured", { pokemon: pokemonName("pidgey") }),
      "panel",
      "map",
    ]);
    expect(requireAdventure().team).toHaveLength(4);
  });

  it.each<[string, Partial<AdventureBattleOutcome>, boolean]>([
    ["is beaten", {}, true],
    [
      "is caught",
      {
        captured: [
          {
            species: "pidgey",
            level: 5,
            currentHp: 5,
            moveIds: ["tackle"],
            nature: "hardy",
            gender: "male",
          },
        ],
      },
      true,
    ],
    ["is fled from", { won: false, fled: true, quit: true }, true],
    ["wins", { won: false }, false],
  ])(
    "settles the wild Pokemon in sight before the first line when it %s",
    async (_how, changes, gone) => {
      start("azuria");
      const { node, encounter } = firstSighting(requireAdventure());
      const { end } = harness(outcomeOf(encounter, changes), {
        closePageAt: story(changes.won === false ? "outcome.lost" : "outcome.won"),
      });

      void end();
      await flush();
      reopenSave();

      expect(wildSightingAt(requireAdventure(), node) === null).toBe(gone);
    },
  );

  it("writes the moves to answer, the whole evolution chain and the wild Pokemon gone at once", async () => {
    start("azuria");
    soloStarterKnowingFourMoves();
    updateAdventure((save) => {
      save.team.push(createOwnedPokemon(save, "caterpie", 6));
    });
    const { node, encounter } = firstSighting(requireAdventure());
    const { end } = harness(outcomeOf(encounter, { defeated: manyFoes }), {
      closePageAt: story("outcome.won"),
    });

    void end();
    await flush();
    reopenSave();

    const save = requireAdventure();
    expect(save.pendingMoves.map((pending) => pending.moveId)).toContain("fire-fang");
    expect(save.caught).toEqual(expect.arrayContaining(["caterpie", "metapod", "butterfree"]));
    expect(wildSightingAt(save, node)).toBeNull();
    expect(save.wilds?.wins).toBe(1);
  });

  it("goes straight back to the map after fleeing a wild Pokemon", async () => {
    start("argenta");
    const { end, steps } = harness(outcomeOf(wild, { won: false, fled: true, quit: true }));

    await end();

    expect(steps).toEqual(["map"]);
  });

  it("shows the same panel as a defeat when the player quits a trainer battle", async () => {
    start("argenta");
    const { money } = requireAdventure();
    const { afterBattle, end, steps, panels } = harness(
      outcomeOf(trainer(BROCK, "pewter-city"), { won: false, quit: true, defeated: manyFoes }),
    );

    await end();
    await afterBattle.leave();

    const moneyLost = Math.floor(money / 2);
    expect(steps.slice(0, 3)).toEqual([story("outcome.lost"), story("outcome.defeat"), "panel"]);
    expect(panels[0]).toMatchObject({ moneyLost, balance: money - moneyLost });
    expect(panels[0]?.experience).toBeGreaterThan(0);
    expect(steps.at(-1)).toBe("map");
  });

  it("gives the international license with the first title, in Galar too", async () => {
    start("galar-tarak");
    const [leon] = siteLineup(requireAdventure(), "galar-champion");
    const { end, steps } = harness(outcomeOf(trainer(leon?.id ?? "", "wyndon")));

    await end();

    const beyond = steps.indexOf(story("travel.beyond", { name: requireAdventure().playerName }));
    expect(beyond).toBeGreaterThan(0);
    expect(steps[beyond + 1]).toBe(story("travel.open"));
  });

  it("gives the reward of a place on the combat screen, nothing left to say on the map", async () => {
    start("carmin");
    const last = siteLineup(requireAdventure(), "ss-anne").at(-1);
    updateAdventure((save) => {
      save.defeatedTrainers.push(
        ...siteLineup(save, "ss-anne")
          .map((entry) => entry.id)
          .filter((id) => id !== last?.id),
      );
    });
    const { afterBattle, end, steps, returns } = harness(
      outcomeOf(trainer(last?.id ?? "", "vermilion-city")),
    );

    await end();
    await afterBattle.leave();

    expect(steps.at(-3)).toBe(story("reward.cut"));
    expect(requireAdventure().keyItems).toContain(KeyItem.Cut);
    const onMap = vi.fn(async () => undefined);
    const director = new AdventureDirector({
      dialogue: {
        say: onMap,
        sayAll: onMap,
        choose: async () => 0,
        chooseCard: async () => 0,
        ask: async (_line, fallback) => fallback,
        close: () => undefined,
      },
      evolve: async () => () => undefined,
      fight: onMap,
      alert: onMap,
      openRegion: () => undefined,
    });
    for (const result of returns) {
      director.playReturn(result);
    }
    await flush();
    expect(onMap).not.toHaveBeenCalled();
  });
});
