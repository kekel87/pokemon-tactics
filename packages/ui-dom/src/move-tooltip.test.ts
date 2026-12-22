import type { MoveDefinition } from "@pokemon-tactic/core";
import {
  Category,
  EffectKind,
  EntryHazardKind,
  PokemonType,
  StatName,
  StatusType,
  TargetingKind,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import type { UiDomConfig } from "./config.js";
import { tagLines } from "./move-tooltip.js";

const config = {
  translate: (key: string, params?: Record<string, string | number>) =>
    params === undefined ? key : `${key}(${Object.values(params).join(",")})`,
  getLanguage: () => "fr",
  getPortraitUrl: () => "",
  getItemIconUrl: () => "",
  getTypeIconUrl: () => "",
  getCategoryIconUrl: () => "",
  getWeatherIconUrl: () => "",
} as unknown as UiDomConfig;

function move(overrides: Partial<MoveDefinition>): MoveDefinition {
  return {
    id: "test-move",
    name: "Test",
    type: PokemonType.Normal,
    category: Category.Physical,
    power: 50,
    accuracy: 100,
    pp: 20,
    targeting: { kind: TargetingKind.Single, range: { min: 1, max: 1 } },
    effects: [],
    ...overrides,
  };
}

describe("tagLines, what binds or bends a move", () => {
  it("names the only Pokémon that may use it", () => {
    expect(tagLines(move({ requiresSpecies: "hoopa-unbound" }), config)).toContain(
      "moveTooltip.tag.requiresSpecies(Hoopa Déchaîné)",
    );
  });

  it("says a move can't be used two turns in a row", () => {
    expect(tagLines(move({ flags: { cantusetwice: true } }), config)).toContain(
      "moveTooltip.tag.cannotRepeat",
    );
  });

  it("warns about a wait longer than any slow move's", () => {
    expect(tagLines(move({ ctCost: 1800 }), config)).toContain("moveTooltip.tag.exhausting");
    expect(tagLines(move({ power: 150, pp: 5 }), config)).toEqual([]);
  });

  it("leaves it to the red line once the move is blocked for it", () => {
    expect(tagLines(move({ flags: { cantusetwice: true } }), config, "repeat")).toEqual([]);
  });

  it("says a move picks its best category", () => {
    expect(tagLines(move({ picksBestCategory: true }), config)).toContain(
      "moveTooltip.tag.picksBestCategory",
    );
  });

  it("says an attack never misses, and keeps quiet for a status move", () => {
    const sure = move({ bypassAccuracy: true });
    expect(tagLines(sure, config)).toContain("moveTooltip.tag.neverMiss");
    expect(tagLines({ ...sure, category: Category.Status }, config)).toEqual([]);
  });
});

describe("tagLines — recoil", () => {
  it("bills a fraction of the damage dealt", () => {
    const lines = tagLines(
      move({
        effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 3 }],
      }),
      config,
    );

    expect(lines).toContain("moveTooltip.tag.recoilFraction(33)");
  });

  it("bills a share of max HP when ofMaxHp is set", () => {
    const lines = tagLines(
      move({
        effects: [
          { kind: EffectKind.Damage },
          { kind: EffectKind.Recoil, fraction: 0.5, ofMaxHp: true },
        ],
      }),
      config,
    );

    expect(lines).toContain("moveTooltip.tag.recoilMaxHp(50)");
    expect(lines).not.toContain("moveTooltip.tag.recoilFraction(50)");
  });

  it("rounds a quarter to 25", () => {
    const lines = tagLines(
      move({
        effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Recoil, fraction: 1 / 4 }],
      }),
      config,
    );

    expect(lines).toContain("moveTooltip.tag.recoilFraction(25)");
  });
});

describe("tagLines — entry hazards", () => {
  const hazard = (hazardKind: EntryHazardKind) =>
    tagLines(move({ effects: [{ kind: EffectKind.PostEntryHazard, hazardKind }] }), config);

  it("warns that a trap sinks, except Piège de Roc", () => {
    expect(hazard(EntryHazardKind.Spikes)).toContain("moveTooltip.tag.hazardSinks");
    expect(hazard(EntryHazardKind.StealthRock)).not.toContain("moveTooltip.tag.hazardSinks");
  });
});

describe("tagLines — drain", () => {
  it("reports the healed share", () => {
    const lines = tagLines(
      move({ effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.5 }] }),
      config,
    );

    expect(lines).toContain("moveTooltip.tag.drain(50)");
  });

  it("reports a three-quarter drain", () => {
    const lines = tagLines(
      move({ effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction: 0.75 }] }),
      config,
    );

    expect(lines).toContain("moveTooltip.tag.drain(75)");
  });
});

describe("tagLines — self-KO family", () => {
  it("marks an explosion as cancellable by Moiteur", () => {
    const lines = tagLines(move({ isExplosion: true }), config);

    expect(lines).toContain("moveTooltip.tag.selfKoExplosion");
  });

  it("marks an unconditional sacrifice", () => {
    const lines = tagLines(move({ selfKo: true }), config);

    expect(lines).toContain("moveTooltip.tag.selfKo");
  });

  it("marks a sacrifice conditional on connecting", () => {
    const lines = tagLines(move({ selfKoOnConnect: true }), config);

    expect(lines).toContain("moveTooltip.tag.selfKoOnConnect");
  });

  it("announces nothing for a move that spares its user", () => {
    const lines = tagLines(move({}), config);

    expect(lines).toEqual([]);
  });
});

describe("tagLines — critical hits", () => {
  it("tells a high crit rate, and only that", () => {
    expect(tagLines(move({ critRatio: 1 }), config)).toContain("moveTooltip.tag.highCrit");
    expect(tagLines(move({}), config)).not.toContain("moveTooltip.tag.highCrit");
  });
});

describe("tagLines — lots 9c and 9f", () => {
  it("bills the HP of Décharnement and lists the stats it buys", () => {
    const lines = tagLines(
      move({
        effects: [
          {
            kind: EffectKind.BellyDrum,
            hpCostFraction: 0.5,
            stats: [StatName.Attack, StatName.Speed],
            stages: 2,
          },
        ],
      }),
      config,
    );

    expect(lines).toEqual([
      "moveTooltip.tag.paysForStats(50,battleLog.stat.attack, battleLog.stat.speed,2)",
    ]);
  });

  it("explains the states that last", () => {
    const tagOf = (status: StatusType) =>
      tagLines(move({ effects: [{ kind: EffectKind.Status, status, chance: 100 }] }), config);

    expect(tagOf(StatusType.SyrupCovered)).toContain("moveTooltip.tag.syrup");
    expect(tagOf(StatusType.Salted)).toContain("moveTooltip.tag.salt");
    expect(tagOf(StatusType.Exposed)).toContain("moveTooltip.tag.exposesUser");
  });
});
