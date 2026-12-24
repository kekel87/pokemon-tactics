import { describe, expect, it } from "vitest";
import { getAllOpSets, OpSetRole } from "./load-op-sets";

describe("roles of the builds", () => {
  it("are all known, so that the editor has a label for each", () => {
    const knownRoles = new Set<string>(Object.values(OpSetRole));

    const unknownRoles = getAllOpSets()
      .filter((opSet) => !knownRoles.has(opSet.role))
      .map((opSet) => `${opSet.id}: ${opSet.role}`);

    expect(unknownRoles).toEqual([]);
  });
});
