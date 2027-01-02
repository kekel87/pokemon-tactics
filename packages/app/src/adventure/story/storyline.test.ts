import { createPrng } from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  KANTO_REGION,
  legendFlag,
  loadKantoWorldMap,
} from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { createOwnedPokemon, newAdventureSave } from "../campaign/adventure-save";
import { HORDE_SIZE } from "../campaign/deployment";
import { buildTestSave } from "../campaign/test-saves";
import { badgeName, story } from "./story-text";
import {
  arrivalEvent,
  challengerNodes,
  departureEvent,
  Flag,
  giftFlag,
  giftsAt,
  gymLock,
  KeyItem,
  legendAt,
  lockBetween,
  lockedNodes,
  nextGymOpponents,
  nextQuestNode,
  nextSiteOpponents,
  pendingTrainers,
  rivalAt,
  rivalGuards,
  siteById,
  siteLineup,
  siteLock,
  snorlaxAt,
  starterFlag,
  visitsAt,
  wildTableAt,
} from "./storyline";
import { rollWildFoes } from "./wild-groups";

function saveWith(flags: string[] = [], level = 5) {
  const save = newAdventureSave("Red");
  save.team.push(createOwnedPokemon(save, "bulbasaur", level, () => 0));
  save.flags.push(starterFlag("bulbasaur"), ...flags);
  return save;
}

describe("storyline", () => {
  it("skips a step whose scene no longer makes sense, and no other", () => {
    const save = buildTestSave("sinnoh-colonnes-lances");
    const missed = ["sinnoh-eterna-statue", "sinnoh-cyrus-coronet"];
    save.flags = save.flags.filter((flag) => !missed.includes(flag));
    save.flags.push("sinnoh-eterna-building", "sinnoh-spear-pillar");
    expect(["eterna-city", "mt-coronet-south-2"]).not.toContain(nextQuestNode(save));

    save.flags = save.flags.filter((flag) => flag !== "sinnoh-eterna-building");
    expect(nextQuestNode(save)).toBe("eterna-city");
  });

  it("Blue takes the starter that beats the player's", () => {
    const save = saveWith();
    expect(rivalAt(save, "pallet-town")?.team[0]?.species).toBe("charmander");
  });

  it("Paldea's trainers wait to be challenged, and never hold the player back", () => {
    const save = newAdventureSave("Red", "paldea");
    save.team.push(createOwnedPokemon(save, "sprigatito", 5, () => 0));
    expect(pendingTrainers(save, "south-one-1")).not.toEqual([]);
    expect(arrivalEvent(save, "south-one-1", null)).toBeNull();
    expect(departureEvent(save, "south-one-1", "south-one-2")).toBeNull();
  });

  it("the map shows where a trainer waits to be challenged, until beaten, and only in Paldea", () => {
    const save = newAdventureSave("Red", "paldea");
    expect(challengerNodes(save)).toContain("south-one-1");
    save.defeatedTrainers.push(...pendingTrainers(save, "south-one-1").map(({ id }) => id));
    expect(challengerNodes(save)).not.toContain("south-one-1");
    expect(challengerNodes(newAdventureSave("Red", "kanto"))).toEqual([]);
  });

  it.each([
    ["alola", "heahea-city", "alola-breaches", "alola-trial-mallow", "alola-altar-awake"],
    ["galar", "hammerlocke", "galar-heir", null, "galar-finals-won"],
  ] as const)(
    "%s: a scene the story has overtaken is no longer offered",
    (region, nodeId, visitId, opens, closes) => {
      const save = newAdventureSave("Red", region);
      save.badges.push("galar-fairy-badge");
      save.flags.push(...(opens === null ? [] : [opens]));
      const offered = () => visitsAt(save, nodeId).map(({ id }) => id);
      expect(offered()).toContain(visitId);

      save.flags.push(closes);

      expect(offered()).not.toContain(visitId);
    },
  );

  it("the old man blocks Viridian's north exit until the parcel is delivered", () => {
    expect(lockBetween(saveWith([Flag.IntroDone]), "viridian-city", "route-2-1")).toBe(
      "lock.north",
    );
    expect(
      lockBetween(saveWith([Flag.IntroDone, Flag.ParcelDelivered]), "viridian-city", "route-2-1"),
    ).toBeNull();
  });

  it("Arven waits at the lighthouse to open the way to Los Platos, until he is fought", () => {
    const save = newAdventureSave("Red", "paldea");
    save.team.push(createOwnedPokemon(save, "sprigatito", 5, () => 0));
    save.flags.push(starterFlag("sprigatito"));
    expect(lockBetween(save, "poco-path-2", "los-platos")).toBe("paldea.lock.lighthouse");
    expect(rivalGuards(save, "poco-path-2", "los-platos")).toBe(true);
    expect(rivalGuards(save, "poco-path-1", "poco-path-2")).toBe(false);

    save.defeatedTrainers.push(rivalAt(save, "poco-path-2")?.id ?? "");
    expect(rivalGuards(save, "poco-path-2", "los-platos")).toBe(false);
  });

  it("Route 3 needs the Boulder Badge, Route 9 needs Cut and the Cascade Badge", () => {
    const save = saveWith([Flag.ParcelDelivered]);
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBe("lock.badge");
    expect(story("lock.badge")).toContain(badgeName("boulder-badge"));
    save.badges.push("boulder-badge");
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBeNull();
    expect(lockBetween(save, "cerulean-city", "route-9-1")).toBe("lock.cut");
    save.keyItems.push(KeyItem.Cut);
    expect(lockBetween(save, "route-9-1", "cerulean-city")).toBe("lock.cut");
    save.badges.push("cascade-badge");
    expect(lockBetween(save, "cerulean-city", "route-9-1")).toBeNull();
  });

  it("the parcel waits at Viridian's shop, then at Oak's lab, never on arrival", () => {
    const save = saveWith([Flag.IntroDone]);
    expect(arrivalEvent(save, "viridian-city", null)).toBeNull();
    expect(visitsAt(save, "viridian-city")[0]?.id).toBe("parcel");
    expect(visitsAt(save, "pallet-town")).toEqual([]);
    save.flags.push(Flag.ParcelReceived);
    expect(arrivalEvent(save, "pallet-town", null)).toBeNull();
    expect(visitsAt(save, "pallet-town")[0]?.id).toBe("parcel-delivery");
    expect(visitsAt(save, "viridian-city")).toEqual([]);
  });

  it("points the quest marker at the next step of the story", () => {
    const save = saveWith([Flag.IntroDone]);
    expect(nextQuestNode(save)).toBe("viridian-city");
    save.flags.push(Flag.ParcelReceived);
    expect(nextQuestNode(save)).toBe("pallet-town");
    save.flags.push(Flag.ParcelDelivered);
    expect(nextQuestNode(save)).toBe("pewter-city");
    save.badges.push("boulder-badge");
    expect(nextQuestNode(save)).toBe("cerulean-city");
    save.badges.push("cascade-badge");
    expect(nextQuestNode(save)).toBe("route-25-2");
    save.keyItems.push(KeyItem.SsTicket);
    expect(nextQuestNode(save)).toBe("vermilion-city");
  });

  it("ends the quest marker once Mewtwo has been met", () => {
    const save = saveWith([Flag.ParcelReceived, Flag.ParcelDelivered, Flag.SafariExplored]);
    save.flags.push(Flag.TowerFreed, Flag.SilphFreed, Flag.HallOfFame, legendFlag("mewtwo"));
    save.badges.push(...Object.values(KANTO_REGION.story.badgeOfLeader));
    save.keyItems.push(...Object.values(KeyItem));
    expect(nextQuestNode(save)).toBeNull();
  });

  it("a building lines up its trainers with only the player's own rival", () => {
    const save = saveWith();
    const lineup = siteLineup(save, "ss-anne");
    const rivals = lineup.filter((trainer) => trainer.kind === "rival");
    expect(rivals).toHaveLength(1);
    expect(rivals[0]?.team.some((member) => member.species === "charmeleon")).toBe(true);
    expect(nextSiteOpponents(save, "ss-anne")).toEqual([lineup[0]]);
    save.defeatedTrainers.push(...lineup.map((trainer) => trainer.id));
    expect(nextSiteOpponents(save, "ss-anne")).toEqual([]);
  });

  it.each(KANTO_REGION.story.starters)(
    "puts exactly one rival in each building for %s",
    (starter) => {
      const save = newAdventureSave("Red");
      save.flags.push(starterFlag(starter));
      for (const siteId of ["ss-anne", "pokemon-tower", "silph-co", "elite-four"]) {
        const rivals = siteLineup(save, siteId).filter(
          (trainer) => trainer.kind === "rival" || trainer.kind === "champion",
        );
        expect(rivals, siteId).toHaveLength(1);
      }
    },
  );

  it("the S.S. Anne waits for the ticket, Silph Co. for the Pokémon Tower", () => {
    const save = saveWith();
    const lockOf = (siteId: string) => {
      const site = siteById(siteId);
      return site === undefined ? undefined : siteLock(save, site);
    };
    expect(lockOf("ss-anne")).toBe("lock.ssTicket");
    expect(lockOf("silph-co")).toBe("lock.silph");
    save.keyItems.push(KeyItem.SsTicket);
    save.flags.push(Flag.TowerFreed);
    expect(lockOf("ss-anne")).toBeNull();
    expect(lockOf("silph-co")).toBeNull();
  });

  it("closes gyms until their condition is met", () => {
    const save = saveWith();
    expect(gymLock(save, "vermilion-city")).toBe("lock.gymTree");
    expect(gymLock(save, "viridian-city")).toBe("lock.gymAway");
    save.keyItems.push(KeyItem.Cut);
    save.badges.push(...Object.values(KANTO_REGION.story.badgeOfLeader).slice(0, 7));
    expect(gymLock(save, "vermilion-city")).toBeNull();
    expect(gymLock(save, "viridian-city")).toBeNull();
  });

  it("a sleeping Snorlax closes the road until the Poké Flute wakes it from the action menu", () => {
    const save = saveWith();
    save.defeatedTrainers.push(...pendingTrainers(save, "route-12-1").map((trainer) => trainer.id));
    expect(departureEvent(save, "route-12-1", "route-12-4")).toEqual({
      kind: "lock",
      text: "lock.snorlax",
    });
    expect(snorlaxAt(save, "route-12-1")).toBeNull();
    save.keyItems.push(KeyItem.PokeFlute);
    expect(departureEvent(save, "route-12-1", "route-12-4")).toEqual({
      kind: "lock",
      text: "lock.snorlaxFlute",
    });
    expect(snorlaxAt(save, "route-12-1")).toBe(Flag.SnorlaxRoute12);
    expect(snorlaxAt(save, "route-12-4")).toBe(Flag.SnorlaxRoute12);
    save.flags.push(Flag.SnorlaxRoute12);
    expect(departureEvent(save, "route-12-1", "route-12-4")).toBeNull();
    expect(snorlaxAt(save, "route-12-1")).toBeNull();
  });

  it("gives Lapras and the Dojo's fighters only once Silph Co. is free", () => {
    const save = saveWith();
    expect(giftsAt(save, "saffron-city")).toEqual([]);
    save.flags.push(Flag.SilphFreed);
    expect(giftsAt(save, "saffron-city").map((gift) => gift.id)).toEqual([
      "fighting-dojo",
      "lapras",
    ]);
    const lapras = KANTO_REGION.story.gifts.find((gift) => gift.id === "lapras");
    if (lapras !== undefined) {
      save.flags.push(giftFlag(lapras));
    }
    expect(giftsAt(save, "saffron-city").map((gift) => gift.id)).toEqual(["fighting-dojo"]);
  });

  it("offers Mewtwo once, and only after the Hall of Fame", () => {
    const save = saveWith();
    expect(legendAt(save, "cerulean-cave")).toBeNull();
    expect(legendAt(save, "power-plant")?.species).toBe("zapdos");
    save.flags.push(Flag.HallOfFame);
    expect(legendAt(save, "cerulean-cave")?.species).toBe("mewtwo");
    save.flags.push(legendFlag("mewtwo"));
    expect(legendAt(save, "cerulean-cave")).toBeNull();
  });

  it("an undefeated route trainer stops Red", () => {
    const save = saveWith([Flag.IntroDone, Flag.ParcelReceived, Flag.ParcelDelivered]);
    const event = arrivalEvent(save, "route-3-1", "route-3-2");
    expect(event?.kind).toBe("trainers");
  });

  it("the gym lines up its pupils before the leader", () => {
    const save = saveWith();
    const [first] = nextGymOpponents(save, "pewter-city");
    expect(first?.kind).toBe("route");
    save.defeatedTrainers.push(first?.id ?? "");
    expect(nextGymOpponents(save, "pewter-city").map(({ id }) => id)).toEqual(["leader-brock"]);
    save.defeatedTrainers.push("leader-brock");
    expect(nextGymOpponents(save, "pewter-city")).toEqual([]);
  });

  it("wild foes come from the route table, one for a lone Pokémon", () => {
    const foes = rollWildFoes(saveWith(), "route-1-1", () => 0.5);
    expect(foes).toHaveLength(1);
    expect(["pidgey", "rattata"]).toContain(foes[0]?.species);
  });

  it("still shows the first stages of a second region, for the Pokédex to be completed", () => {
    const save = buildTestSave("kanto-fini");
    save.region = AdventureRegionId.Johto;
    const random = createPrng(1);
    const met = Array.from({ length: 200 }, () => rollWildFoes(save, "route-29-1", random))
      .filter((foes) => foes.length < HORDE_SIZE)
      .flat();

    const seen = met.map(({ species }) => species);
    expect(seen).toEqual(
      expect.arrayContaining(wildTableAt(save, "route-29-1")?.map(({ species }) => species) ?? []),
    );
    expect(Math.min(...met.map(({ level }) => level))).toBeGreaterThan(25);
  });

  it("locks the map beyond Viridian until the parcel is delivered", async () => {
    const map = await loadKantoWorldMap();
    const locked = lockedNodes(buildTestSave("apres-labo"), map.edges);
    expect(locked.has("viridian-city")).toBe(false);
    expect(locked.has("route-2-1")).toBe(true);
    expect(locked.has("pewter-city")).toBe(true);
  });

  it("opens Pewter once the parcel is delivered, but not route 3 before the badge", async () => {
    const map = await loadKantoWorldMap();
    const locked = lockedNodes(buildTestSave("argenta"), map.edges);
    expect(locked.has("pewter-city")).toBe(false);
    expect(locked.has("route-3-1")).toBe(true);
    expect(locked.has("celadon-city")).toBe(true);
  });
});
