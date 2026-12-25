import { type AdventureTrainer, JOHTO_TRAINERS, KANTO_TRAINERS } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Language, setLanguage } from "../../i18n";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { isPlural, trainerText } from "./trainer-text";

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

  it("knows every trainer named after two people, in both regions", () => {
    const pairs = trainers.filter(({ name }) => name.includes(" et "));

    expect(pairs).toHaveLength(3);
    expect(trainers.filter(isPlural)).toEqual(pairs);
  });
});
