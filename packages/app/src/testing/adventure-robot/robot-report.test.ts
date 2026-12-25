import { AdventureItemId } from "@pokemon-tactic/core";
import { KANTO_REGION } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { newAdventureSave } from "../../adventure/campaign/adventure-save";
import { setFlag } from "../../adventure/campaign/adventure-store";
import { rivalAt, starterFlag } from "../../adventure/story/storyline";
import { formatRun, neverGiven, newStage } from "./robot-report";

const offered = new Set<string>(Object.values(AdventureItemId));

describe("report of the simulated player", () => {
  it("lists a legendary Pokémon still locked, and the player's own rival left behind", () => {
    const save = newAdventureSave("Red");
    setFlag(save, starterFlag("squirtle"));
    const before = neverGiven(save, offered);
    expect(before).toContain("rencontre de Mewtwo");

    const rival = rivalAt(save, "cerulean-city");
    const label = `${rival?.name}, cerulean-city`;
    expect(before.at(-1)).toContain(label);
    save.defeatedTrainers.push(rival?.id ?? "");
    expect(neverGiven(save, offered).at(-1)).not.toContain(label);
  });

  it("keeps the story finished when the run stops afterwards", () => {
    const report = formatRun({
      region: KANTO_REGION,
      starter: "squirtle",
      seed: 1,
      stages: [newStage("Labo")],
      fights: [],
      finished: true,
      stop: "limite de 3 combats atteinte",
      characters: new Map(),
      findings: new Map(),
      missing: ["rencontre de Mew"],
      team: "",
      battles: 3,
    });

    expect(report).toContain("Kanto terminé");
    expect(report).toContain("Arrêt après Mewtwo : limite de 3 combats atteinte");
    expect(report).toContain("rencontre de Mew");
  });
});
