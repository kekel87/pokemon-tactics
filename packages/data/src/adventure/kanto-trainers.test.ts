import { describe, expect, it } from "vitest";
import { KANTO_TRAINERS } from "./kanto-trainers";

const topLevel = (trainer: (typeof KANTO_TRAINERS)[number]) =>
  Math.max(...trainer.team.map((member) => member.level));

describe("Kanto trainers", () => {
  it("leave the way to Cerulean City open: none stronger than its Gym Leader", () => {
    const misty = KANTO_TRAINERS.find((trainer) => trainer.id === "leader-misty");
    const onTheWay = KANTO_TRAINERS.filter((trainer) =>
      ["route-3-", "mt-moon-", "route-4-"].some((prefix) => trainer.nodeId.startsWith(prefix)),
    );

    expect(misty).toBeDefined();
    expect(
      onTheWay.filter((trainer) => misty !== undefined && topLevel(trainer) > topLevel(misty)),
    ).toEqual([]);
  });
});
