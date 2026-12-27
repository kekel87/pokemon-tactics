import type { MoveDefinition } from "@pokemon-tactic/core";
import { Category, EffectKind, PokemonType, StatName, TargetingKind } from "@pokemon-tactic/core";
import type { PresentationContext } from "@pokemon-tactic/render-ports";
import { describe, expect, it } from "vitest";
import { buildSecondaryEffectChip } from "./secondary-effect-chip.js";

const context = {
  translate: (key: string, params?: Record<string, string | number>) =>
    params ? `${key}(${Object.values(params).join(",")})` : key,
  getStatusLabelUrl: (kind: string) => `assets/ui/statuses/label-${kind}.png`,
} as unknown as PresentationContext;

function move(effects: MoveDefinition["effects"]): MoveDefinition {
  return {
    id: "test-move",
    name: "Test",
    type: PokemonType.Normal,
    category: Category.Physical,
    power: 50,
    accuracy: 100,
    pp: 20,
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects,
  };
}

describe("buildSecondaryEffectChip", () => {
  it("returns nothing for a move without a chance-based effect", () => {
    expect(buildSecondaryEffectChip(context, move([{ kind: EffectKind.Damage }]))).toBeNull();
  });

  it("ignores an effect that always lands", () => {
    const chip = buildSecondaryEffectChip(
      context,
      move([{ kind: EffectKind.Status, status: "burned", chance: 100 } as never]),
    );

    expect(chip).toBeNull();
  });

  it("uses the status chip art for a status that ships one", () => {
    const chip = buildSecondaryEffectChip(
      context,
      move([{ kind: EffectKind.Status, status: "burned", chance: 10 } as never]),
    );

    expect(chip?.statusLabelUrl).toBe("assets/ui/statuses/label-burned.png");
    expect(chip?.statusLabelAlt).toBe("status.burned");
    expect(chip?.iconUrls).toBeUndefined();
    expect(chip?.text).toBe("format.percent(10)");
  });

  it.each([
    ["confused", "status.confused"],
    ["flinch", "status.flinched"],
  ])("writes out %s, which has no art at all", (status, name) => {
    const chip = buildSecondaryEffectChip(
      context,
      move([{ kind: EffectKind.Status, status, chance: 20 } as never]),
    );

    expect(chip?.statusLabelUrl).toBeUndefined();
    expect(chip?.iconUrls).toBeUndefined();
    expect(chip?.text).toBe(`${name} · format.percent(20)`);
  });

  it("names the stat and its direction for a stat-change effect", () => {
    const chip = buildSecondaryEffectChip(
      context,
      move([
        { kind: EffectKind.StatChange, stat: StatName.Speed, stages: -1, chance: 20 } as never,
      ]),
    );

    expect(chip?.text).toBe("stat.spd 1↓ · format.percent(20)");
    expect(chip?.tone).toBe("danger");
  });

  it("names together the stats rolled together", () => {
    const change = { kind: EffectKind.StatChange, stages: 1, chance: 10, chanceGroup: 1 };
    const chip = buildSecondaryEffectChip(
      context,
      move([
        { ...change, stat: StatName.Attack } as never,
        { ...change, stat: StatName.Defense } as never,
      ]),
    );

    expect(chip?.text).toBe("stat.atk, stat.def 1↑ · format.percent(10)");
  });

  it("names every status the move may pick from", () => {
    const chip = buildSecondaryEffectChip(
      context,
      move([{ kind: EffectKind.Status, statuses: ["paralyzed", "burned"], chance: 20 } as never]),
    );

    expect(chip?.text).toBe("status.paralyzed / status.burned · format.percent(20)");
  });
});
