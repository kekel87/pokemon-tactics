import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { createOwnedPokemon, newAdventureSave } from "../campaign/adventure-save";
import { buildTestSave } from "../campaign/test-saves";
import {
  arrivalEvent,
  BADGE_OF_LEADER,
  departureEvent,
  Flag,
  GIFTS,
  giftFlag,
  giftsAt,
  gymLock,
  KeyItem,
  legendAt,
  legendFlag,
  lockBetween,
  lockedNodes,
  nextGymOpponent,
  nextQuestNode,
  nextSiteOpponent,
  pendingTrainers,
  questAt,
  rematchLevel,
  rivalAt,
  rollWildFoes,
  STARTERS,
  STORY_SITES,
  siteLineup,
  snorlaxAt,
  starterFlag,
} from "./storyline";

function saveWith(flags: string[] = [], level = 5) {
  const save = newAdventureSave("Red");
  save.team.push(createOwnedPokemon(save, "bulbasaur", level, () => 0));
  save.flags.push(starterFlag("bulbasaur"), ...flags);
  return save;
}

const never = () => 0.99;

describe("storyline", () => {
  it("Blue takes the starter that beats the player's", () => {
    const save = saveWith();
    expect(rivalAt(save, "pallet-town")?.team[0]?.species).toBe("charmander");
  });

  it("the old man blocks Viridian's north exit until the parcel is delivered", () => {
    expect(lockBetween(saveWith([Flag.IntroDone]), "viridian-city", "route-2-1")).toBe(
      "lock.north",
    );
    expect(
      lockBetween(saveWith([Flag.IntroDone, Flag.ParcelDelivered]), "viridian-city", "route-2-1"),
    ).toBeNull();
  });

  it("Route 3 needs the Boulder Badge, Route 9 needs Cut and the Cascade Badge", () => {
    const save = saveWith([Flag.ParcelDelivered]);
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBe("lock.badge");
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
    expect(arrivalEvent(save, "viridian-city", null, never)).toBeNull();
    expect(questAt(save, "viridian-city")).toBe("parcel");
    expect(questAt(save, "pallet-town")).toBeNull();
    save.flags.push(Flag.ParcelReceived);
    expect(arrivalEvent(save, "pallet-town", null, never)).toBeNull();
    expect(questAt(save, "pallet-town")).toBe("deliver");
    expect(questAt(save, "viridian-city")).toBeNull();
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
    save.flags.push(Flag.SilphFreed, Flag.HallOfFame, legendFlag("mewtwo"));
    save.badges.push(...Object.values(BADGE_OF_LEADER));
    save.keyItems.push(...Object.values(KeyItem));
    expect(nextQuestNode(save)).toBeNull();
  });

  it("a building lines up its trainers with only the player's own rival", () => {
    const save = saveWith();
    const lineup = siteLineup(save, "ss-anne");
    const rivals = lineup.filter((trainer) => trainer.kind === "rival");
    expect(rivals).toHaveLength(1);
    expect(rivals[0]?.team.some((member) => member.species === "charmeleon")).toBe(true);
    expect(nextSiteOpponent(save, "ss-anne")?.id).toBe(lineup[0]?.id);
    save.defeatedTrainers.push(...lineup.map((trainer) => trainer.id));
    expect(nextSiteOpponent(save, "ss-anne")).toBeNull();
  });

  it.each(STARTERS)("puts exactly one rival in each building for %s", (starter) => {
    const save = newAdventureSave("Red");
    save.flags.push(starterFlag(starter));
    for (const siteId of ["ss-anne", "pokemon-tower", "silph-co", "elite-four"]) {
      const rivals = siteLineup(save, siteId).filter(
        (trainer) => trainer.kind === "rival" || trainer.kind === "champion",
      );
      expect(rivals, siteId).toHaveLength(1);
    }
  });

  it("the S.S. Anne waits for the ticket, Silph Co. for the Poké Flute", () => {
    const save = saveWith();
    const ssAnne = STORY_SITES.find((site) => site.id === "ss-anne");
    const silph = STORY_SITES.find((site) => site.id === "silph-co");
    expect(ssAnne?.lock?.(save)).toBe("lock.ssTicket");
    expect(silph?.lock?.(save)).toBe("lock.silph");
    save.keyItems.push(KeyItem.SsTicket, KeyItem.PokeFlute);
    expect(ssAnne?.lock?.(save)).toBeNull();
    expect(silph?.lock?.(save)).toBeNull();
  });

  it("closes gyms until their condition is met", () => {
    const save = saveWith();
    expect(gymLock(save, "vermilion-city")).toBe("lock.gymTree");
    expect(gymLock(save, "viridian-city")).toBe("lock.gymAway");
    save.keyItems.push(KeyItem.Cut);
    save.badges.push("a", "b", "c", "d", "e", "f", "g");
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
    const lapras = GIFTS.find((gift) => gift.id === "lapras");
    if (lapras !== undefined) {
      save.flags.push(giftFlag(lapras));
    }
    expect(giftsAt(save, "saffron-city").map((gift) => gift.id)).toEqual(["fighting-dojo"]);
  });

  it("raises a rematch to at least level 40, 25 levels above the first battle", () => {
    expect(rematchLevel(5)).toBe(40);
    expect(rematchLevel(30)).toBe(55);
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
    const event = arrivalEvent(save, "route-3-1", "route-3-2", never);
    expect(event?.kind).toBe("trainer");
  });

  it("the gym lines up its pupils before the leader", () => {
    const save = saveWith();
    const first = nextGymOpponent(save, "pewter-city");
    expect(first?.kind).toBe("route");
    save.defeatedTrainers.push(first?.id ?? "");
    expect(nextGymOpponent(save, "pewter-city")?.id).toBe("leader-brock");
    save.defeatedTrainers.push("leader-brock");
    expect(nextGymOpponent(save, "pewter-city")).toBeNull();
  });

  it("wild foes come from the route table, one for a lone Pokémon", () => {
    const foes = rollWildFoes(saveWith(), "route-1-1", () => 0.5);
    expect(foes).toHaveLength(1);
    expect(["pidgey", "rattata"]).toContain(foes[0]?.species);
  });

  it("no wild encounter on the way when the team outlevels the route", () => {
    const save = saveWith([Flag.IntroDone, Flag.ParcelReceived, Flag.ParcelDelivered], 30);
    expect(arrivalEvent(save, "route-1-1", "route-1-2", () => 0)).toBeNull();
    const low = saveWith([Flag.IntroDone, Flag.ParcelReceived, Flag.ParcelDelivered]);
    expect(arrivalEvent(low, "route-1-1", "route-1-2", () => 0)?.kind).toBe("wild");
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
