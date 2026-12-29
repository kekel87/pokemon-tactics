import { describe, expect, it } from "vitest";
import { trainerCharacterFor } from "./trainer-characters";

describe("trainerCharacterFor", () => {
  it("tells an Ace Trainer's two sprites apart by the French title", () => {
    const base = { classId: "cooltrainer", id: "kanto-cooltrainer-1" };
    expect(trainerCharacterFor({ ...base, name: "Topdresseur Samuel" }).sprite).toBe("topdresseur");
    expect(trainerCharacterFor({ ...base, name: "Topdresseuse Marie" }).sprite).toBe(
      "topdresseuse",
    );
  });

  it("reads a Gym Leader in the id, whatever the class", () => {
    const misty = { classId: "leader", id: "leader-misty", name: "Ondine" };
    expect(trainerCharacterFor(misty).sprite).toBe("ondine");
  });
});
