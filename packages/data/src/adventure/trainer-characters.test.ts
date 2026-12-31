import { describe, expect, it } from "vitest";
import { allTrainerDefinitions, trainerCharacterFor } from "./trainer-characters";

describe("trainerCharacterFor", () => {
  it("tells an Ace Trainer's two sprites apart by the French title", () => {
    const base = { classId: "cooltrainer", id: "kanto-cooltrainer-1" };
    expect(trainerCharacterFor({ ...base, name: "Topdresseur Samuel" }).sprite).toBe("topdresseur");
    expect(trainerCharacterFor({ ...base, name: "Topdresseuse Marie" }).sprite).toBe(
      "topdresseuse",
    );
  });

  it("tells the two PokéFans apart by the trainer's id", () => {
    const base = { classId: "pokefan" };
    const sprites = [
      trainerCharacterFor({ ...base, id: "hoenn-isabel-1", name: "Pokéfan Isabel" }).sprite,
      trainerCharacterFor({ ...base, id: "hoenn-kaleb", name: "Pokéfan Kaleb" }).sprite,
    ];
    expect(sprites).toEqual(["pokefan-woman", "pokefan"]);
  });

  it("reads a Gym Leader in the id, whatever the class", () => {
    const misty = { classId: "leader", id: "leader-misty", name: "Ondine" };
    expect(trainerCharacterFor(misty).sprite).toBe("ondine");
  });
});

describe("allTrainerDefinitions", () => {
  it("knows both people of a pair", () => {
    const { sprite, partnerSprite } = trainerCharacterFor({
      classId: "leader",
      id: "leader-tate-and-liza",
      name: "Lévy et Tatia",
    });
    const ids = allTrainerDefinitions().map(({ id }) => id);
    expect(ids).toContain(`trainer-${sprite}`);
    expect(ids).toContain(`trainer-${partnerSprite}`);
  });
});
