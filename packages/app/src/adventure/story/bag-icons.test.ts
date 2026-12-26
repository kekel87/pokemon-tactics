import { BICYCLE, badgesOf } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { frames } from "../../../public/assets/sprites/adventure-items.json" with { type: "json" };
import { isMegaStone } from "../campaign/mega-stones";
import { keyItemIcon } from "./adventure-panels";
import { ALL_REGIONS } from "./regions";
import { KeyItem } from "./storyline";

const withoutIcon = (ids: readonly string[]): string[] => ids.filter((id) => !(id in frames));

describe.each(ALL_REGIONS)("bag icons of $id", ({ story }) => {
  it("has one for every badge", () => {
    const badges = badgesOf(story);

    // Une Arène par badge ; Alola n'a que ses quatre grandes épreuves.
    expect(badges).toHaveLength(
      story.questSteps.filter(({ goal }) => goal.kind === "badge").length,
    );
    expect(withoutIcon(badges)).toEqual([]);
  });

  it("has one for every key item the bag shows", () => {
    const keyItems = [
      ...story.visits.flatMap((visit) => visit.gives.keyItems ?? []),
      ...story.sites.flatMap((site) => site.reward.keyItem ?? []),
    ].filter((item) => item !== KeyItem.Pokedex && item !== BICYCLE);
    // Les Méga-Gemmes ont la leur parmi les objets tenus.
    const others = keyItems.filter((item) => !isMegaStone(item));

    expect(withoutIcon(others.map(keyItemIcon))).toEqual([]);
  });
});
