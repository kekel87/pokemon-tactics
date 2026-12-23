import { Nature } from "../enums/nature";
import type { TeamSet } from "../team/team-set";
import type { TeamSlot } from "../team/team-slot";

export abstract class MockTeam {
  static readonly baseSlot: TeamSlot = {
    pokemonId: "test",
    ability: "",
    nature: Nature.Hardy,
    moveIds: [],
    statSpread: {},
  };

  static of(...slots: readonly Partial<TeamSlot>[]): TeamSet {
    return {
      id: "team",
      name: "Team",
      slots: slots.map((slot) => ({ ...MockTeam.baseSlot, ...slot })),
      createdAt: 0,
      updatedAt: 0,
    };
  }
}
