import { describe, expect, it } from "vitest";
import { loadData } from "../src";
import { parseShowdownAbilityFlags } from "./build-reference";

const SHOWDOWN_ABILITIES_FIXTURE = [
  "export const Abilities: { [abilityid: string]: AbilityData } = {",
  "\tnoability: {",
  "\t\tflags: {},",
  "\t},",
  "\tlevitate: {",
  "\t\tflags: { breakable: 1 },",
  "\t},",
  "\tdisguise: {",
  "\t\tonDamage(damage, target, source, effect) {",
  "\t\t\treturn 0;",
  "\t\t},",
  "\t\tflags: {",
  "\t\t\tfailroleplay: 1, noreceiver: 1, notrace: 1, failskillswap: 1, cantsuppress: 1,",
  "\t\t\tbreakable: 1, notransform: 1,",
  "\t\t},",
  "\t},",
  "\tstench: {",
  "\t\tflags: {},",
  "\t},",
  "};",
].join("\n");

describe("parseShowdownAbilityFlags", () => {
  const flags = parseShowdownAbilityFlags(SHOWDOWN_ABILITIES_FIXTURE);

  it("reads flags written on one line", () => {
    expect(flags.get("levitate")).toEqual({ breakable: true });
  });

  it("reads flags spread over several lines", () => {
    expect(flags.get("disguise")).toEqual({
      failroleplay: true,
      noreceiver: true,
      notrace: true,
      failskillswap: true,
      cantsuppress: true,
      breakable: true,
      notransform: true,
    });
  });

  it("leaves out abilities without flags", () => {
    expect([...flags.keys()]).toEqual(["levitate", "disguise"]);
  });
});

describe("Fantômasque and Tête de Gel", () => {
  it.each(["disguise", "ice-face"])("%s is breakable and can't be taken away", (abilityId) => {
    expect(loadData().abilityRegistry.get(abilityId)).toMatchObject({
      breakable: true,
      unsuppressable: true,
    });
  });
});
