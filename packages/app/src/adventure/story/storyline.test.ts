import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { createOwnedPokemon, newAdventureSave } from "../campaign/adventure-save";
import { buildTestSave } from "../campaign/test-saves";
import {
  arrivalEvent,
  Flag,
  lockBetween,
  lockedNodes,
  nextGymOpponent,
  nextQuestNode,
  questAt,
  rivalAt,
  rollWildFoes,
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

  it("Route 3 needs the Boulder Badge, and the slice ends after Cerulean", () => {
    const save = saveWith([Flag.ParcelDelivered]);
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBe("lock.badge");
    save.badges.push("boulder-badge");
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBeNull();
    expect(lockBetween(save, "cerulean-city", "route-9-1")).toBe("lock.later");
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
    expect(nextQuestNode(save)).toBeNull();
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
