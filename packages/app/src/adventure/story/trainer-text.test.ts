import { type AdventureTrainer, JOHTO_TRAINERS, KANTO_TRAINERS } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Language, setLanguage } from "../../i18n";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import * as store from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { leaderSpeech } from "./story-lines";
import { battleNames } from "./trainer-groups";
import { isPlural, trainerName, trainerText } from "./trainer-text";

const trainers: readonly AdventureTrainer[] = [...KANTO_TRAINERS, ...JOHTO_TRAINERS];
const find = (part: string): AdventureTrainer => {
  const trainer = trainers.find(({ id }) => id.includes(part));
  if (trainer === undefined) {
    throw new Error(`no trainer ${part}`);
  }
  return trainer;
};

describe("trainerText", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setLanguage("fr");
    vi.unstubAllGlobals();
  });

  it.each<[Language, string, string]>([
    ["fr", "se joignent au combat", "se joint au combat"],
    ["en", "join the battle", "joins the battle"],
    ["es", "se unen al combate", "se une al combate"],
  ])("agrees with twins in %s, and with a single trainer", (language, plural, singular) => {
    setLanguage(language);
    const twins = find("twins-clea-and-gil");
    const youngster = find("youngster");

    expect(trainerText("trainer.joins", twins, twins.name)).toContain(`${twins.name} ${plural}`);
    expect(trainerText("trainer.joins", youngster, youngster.name)).toContain(singular);
  });

  it.each<[Language, string, string, string]>([
    ["en", "Youngster Joey", "Team Rocket Grunt 2", "Misty"],
    ["es", "Joven Joey", "Recluta del Team Rocket 2", "Misty"],
    ["fr", "Gamin Joey", "Sbire de la Team Rocket 2", "Ondine"],
  ])("names trainers in %s, alone, in a group and in dialogue", (language, joey, grunt, misty) => {
    vi.spyOn(store, "requireAdventure").mockReturnValue(buildTestSave("kanto-fini"));
    setLanguage(language);
    const grunts = trainers.filter(({ site }) => site === "rocket-hideout").slice(0, 2);

    expect(trainerName(find("youngster-joey"))).toBe(joey);
    expect(battleNames(grunts)[1]).toBe(grunt);
    expect(leaderSpeech(find("leader-misty"), "intro")?.name).toBe(misty);
  });

  it("knows every trainer named after two people, in both regions", () => {
    const pairs = trainers.filter(({ name }) => name.includes(" et "));

    expect(pairs).toHaveLength(3);
    expect(trainers.filter(isPlural)).toEqual(pairs);
  });
});
