import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { CASTER_TILE, damageTo, MockPokemon, playMove } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";

const NEUTRAL = MockPokemon.base.statStages;

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.05);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const announced = (events: readonly BattleEvent[], abilityId: string) =>
  events.filter(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  ).length;

describe("Receveur (receiver)", () => {
  const receiverAt = (x: number, y: number, more: Partial<PokemonInstance> = {}) => ({
    playerId: PlayerId.Player2,
    abilityId: "receiver",
    position: { x, y },
    ...more,
  });
  const fallen = (abilityId: string) => ({ currentHp: 1, abilityId });

  it("takes the talent of a teammate that falls nearby", () => {
    const { events, ally } = playMove("tackle", {
      foe: fallen("moxie"),
      ally: receiverAt(4, 3),
    });

    expect(effectiveAbilityId(ally())).toBe("moxie");
    expect(announced(events, "receiver")).toBe(1);
  });

  it("follows the rule of Osmose: neither takes what is tied to its holder", () => {
    for (const heir of ["receiver", "power-of-alchemy"]) {
      const talentAfter = (abilityId: string) =>
        effectiveAbilityId(
          playMove("tackle", {
            foe: fallen(abilityId),
            ally: receiverAt(4, 3, { abilityId: heir }),
          }).ally(),
        );

      expect(talentAfter("moxie")).toBe("moxie");
      expect(talentAfter("gulp-missile")).toBe("gulp-missile");
      expect(talentAfter("disguise")).toBe(heir);
      expect(talentAfter("wonder-guard")).toBe(heir);
    }
  });

  it("ignores a fall out of reach, a foe's, a talent tied to its holder", () => {
    const abilityOf = (options: Parameters<typeof playMove>[1]) =>
      effectiveAbilityId(playMove("tackle", options).ally());

    expect(abilityOf({ foe: fallen("moxie"), ally: receiverAt(5, 3) })).toBe("receiver");
    expect(
      abilityOf({
        foe: fallen("moxie"),
        ally: { ...receiverAt(4, 3), playerId: PlayerId.Player1 },
      }),
    ).toBe("receiver");
    expect(abilityOf({ foe: fallen("trace"), ally: receiverAt(4, 3) })).toBe("receiver");
  });

  it("keeps its own under Garde-Talent", () => {
    const { ally } = playMove("tackle", {
      foe: fallen("moxie"),
      ally: receiverAt(4, 3, { heldItemId: HeldItemId.AbilityShield }),
    });
    expect(effectiveAbilityId(ally())).toBe("receiver");
  });
});

describe("Danseuse (dancer)", () => {
  const dancer = { abilityId: "dancer" };

  it("plays a foe's Danse Lames for itself", () => {
    const { caster, foe, events } = playMove("swords-dance", { foe: dancer, at: CASTER_TILE });

    expect([caster.statStages.attack, foe.statStages.attack]).toEqual([2, 2]);
    expect(announced(events, "dancer")).toBe(1);
  });

  it("answers Danse Victoire", () => {
    const { foe } = playMove("victory-dance", { foe: dancer, at: CASTER_TILE });

    expect([foe.statStages.attack, foe.statStages.defense, foe.statStages.speed]).toEqual([
      1, 1, 1,
    ]);
  });

  it("gives Danse Éveil its own type, whatever electrified the first dancer", () => {
    const { events } = playMove("revelation-dance", {
      caster: {
        typeOverride: [PokemonType.Water],
        volatileStatuses: [{ type: StatusType.Electrified, remainingTurns: 1 }],
      },
      foe: { ...dancer, typeOverride: [PokemonType.Fire] },
    });
    const answer = events.find(
      (event) => event.type === BattleEventType.DamageDealt && event.targetId === "caster",
    );

    expect(answer).toMatchObject({ effectiveness: 0.5 });
  });

  it("never answers a copied dance", () => {
    const { caster, foe, events } = playMove("swords-dance", {
      caster: dancer,
      foe: dancer,
      at: CASTER_TILE,
    });

    expect([caster.statStages.attack, foe.statStages.attack]).toEqual([2, 2]);
    expect(announced(events, "dancer")).toBe(1);
  });

  it("answers within 3 tiles, and only dances", () => {
    const far = { ...dancer, position: { x: 5, y: 3 } };
    expect(playMove("swords-dance", { foe: far, at: CASTER_TILE }).foe.statStages).toEqual(NEUTRAL);
    expect(playMove("growth", { foe: dancer, at: CASTER_TILE }).foe.statStages).toEqual(NEUTRAL);
  });

  it("strikes the dancer it copies, or the same foe as its teammate", () => {
    const back = playMove("fiery-dance", { foe: dancer });
    expect(damageTo(back.events, "caster")).toBeGreaterThan(0);

    const joined = playMove("fiery-dance", { ally: dancer });
    const alone = playMove("fiery-dance");
    expect(damageTo(joined.events, "caster")).toBe(0);
    expect(damageTo(joined.events, "foe")).toBeGreaterThan(damageTo(alone.events, "foe"));
  });

  it("is not locked by Danse Fleurs, and leaves a failed dance alone", () => {
    const petals = playMove("petal-dance", { foe: dancer });
    expect(damageTo(petals.events, "caster")).toBeGreaterThan(0);
    expect(petals.foe.lockInMoveId).toBeUndefined();

    const stopped = playMove("fiery-dance", { foe: { ...dancer, abilityId: "flash-fire" } });
    expect(announced(stopped.events, "dancer")).toBe(0);
  });

  it("wakes Opportuniste once for each dance", () => {
    const { foe } = playMove("swords-dance", {
      ally: dancer,
      foe: { abilityId: "opportunist" },
      at: CASTER_TILE,
    });
    expect(foe.statStages.attack).toBe(4);
  });

  it.each<[string, Partial<PokemonInstance>]>([
    ["in mid-air", { semiInvulnerableState: "flying" }],
    ["asleep", { statusEffects: [{ type: StatusType.Asleep, remainingTurns: 2 }] }],
    ["frozen", { statusEffects: [{ type: StatusType.Frozen, remainingTurns: null }] }],
  ])("does not dance %s", (_, state) => {
    const { foe, events } = playMove("swords-dance", {
      foe: { ...dancer, ...state },
      at: CASTER_TILE,
    });
    expect(foe.statStages).toEqual(NEUTRAL);
    expect(announced(events, "dancer")).toBe(0);
  });

  it("does not dance once the dance has knocked it out", () => {
    const { foe, events } = playMove("fiery-dance", {
      foe: { ...dancer, currentHp: 1 },
      ally: { playerId: PlayerId.Player2, position: { x: 5, y: 5 } },
    });
    expect(foe.currentHp).toBe(0);
    expect(announced(events, "dancer")).toBe(0);
  });
});

describe("Emprise Toxique (poison-puppeteer)", () => {
  const caster = { abilityId: "poison-puppeteer" };
  const confused = ({ foe }: ReturnType<typeof playMove>) =>
    foe.volatileStatuses.some(({ type }) => type === StatusType.Confused);

  it("confuses whoever its moves poison", () => {
    const toxic = playMove("toxic", { caster });
    const jab = playMove("poison-jab", { caster });

    expect(confused(toxic)).toBe(true);
    expect(announced(toxic.events, "poison-puppeteer")).toBe(1);
    expect(jab.foe.statusEffects).toHaveLength(1);
    expect(confused(jab)).toBe(true);
  });

  it("does nothing without poison", () => {
    expect(confused(playMove("toxic"))).toBe(false);
    expect(confused(playMove("toxic", { caster, foe: { abilityId: "immunity" } }))).toBe(false);
    expect(confused(playMove("thunder-wave", { caster }))).toBe(false);
  });

  it("leaves Tempo Perso alone", () => {
    const { foe } = playMove("toxic", { caster, foe: { abilityId: "own-tempo" } });
    expect(foe.statusEffects).toHaveLength(1);
    expect(foe.volatileStatuses).toEqual([]);
  });
});
