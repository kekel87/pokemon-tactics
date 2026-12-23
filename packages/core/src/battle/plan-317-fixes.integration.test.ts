import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scoreAction } from "../ai/action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "../ai/ai-profiles";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { damageTo, FOE_TILE, playMove, setupMove } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.05);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Toxitouche, Pose Spore", () => {
  it("Toxitouche gives a plain poison", () => {
    const { foe } = playMove("tackle", { caster: { abilityId: "poison-touch" } });
    expect(foe.statusEffects.map(({ type }) => type)).toEqual([StatusType.Poisoned]);
  });

  it.each([
    [0.1, StatusType.Asleep],
    [0.11, StatusType.Paralyzed],
    [0.2, StatusType.Paralyzed],
    [0.21, StatusType.Poisoned],
    [0.29, StatusType.Poisoned],
    [0.3, undefined],
  ])("Pose Spore on a roll of %f: %s", (roll, status) => {
    vi.spyOn(Math, "random").mockReturnValue(roll);
    const { caster } = playMove("tackle", {
      foe: { abilityId: "effect-spore" },
      caster: { typeOverride: [PokemonType.Normal] },
    });
    expect(caster.statusEffects[0]?.type).toBe(status);
  });
});

describe("Anti-Air (smack-down)", () => {
  function smack(foe: Partial<PokemonInstance>) {
    const { engine, state } = setupMove("smack-down", { foe });
    state.entryHazards.push({ kind: EntryHazardKind.Spikes, tile: FOE_TILE, layers: 1 });
    return engine
      .submitAction("player-1", {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "smack-down",
        targetPosition: FOE_TILE,
      })
      .events.some(({ type }) => type === BattleEventType.EntryHazardTriggered);
  }

  it("drops a flyer on the spikes of its tile, in mid-Vol too", () => {
    expect(smack({ typeOverride: [PokemonType.Flying] })).toBe(true);
    expect(smack({ semiInvulnerableState: "flying" })).toBe(true);
  });

  it("does not hurt again whoever already stood on them", () => {
    expect(smack({})).toBe(false);
  });
});

describe("moves that write HP themselves, against a Clone", () => {
  const caster = { currentHp: 150 };

  it.each([
    ["super-fang", 200],
    ["endeavor", 250],
    ["final-gambit", 150],
  ])("the Clone takes %s", (moveId, damage) => {
    const normal = { typeOverride: [PokemonType.Dragon] };
    const { foe, events } = playMove(moveId, { caster, foe: { ...normal, substituteHp: 300 } });
    const broken = playMove(moveId, { caster, foe: { ...normal, substituteHp: 50 } });

    expect(foe.currentHp).toBe(400);
    expect(foe.substituteHp).toBe(300 - damage);
    expect(events.some(({ type }) => type === BattleEventType.SubstituteDamaged)).toBe(true);
    expect(broken.foe.currentHp).toBe(400);
    expect(broken.foe.substituteHp).toBeUndefined();
  });

  it("goes through with Infiltration", () => {
    const { foe } = playMove("super-fang", {
      caster: { abilityId: "infiltrator" },
      foe: { substituteHp: 100 },
    });
    expect([foe.currentHp, foe.substituteHp]).toEqual([200, 100]);
  });

  it("Tout ou Rien is not announced as fatal, and still costs its user", () => {
    const options = { foe: { substituteHp: 100, currentHp: 10 } };
    expect(
      setupMove("final-gambit", options).engine.isFatalGambit("caster", "final-gambit", "foe"),
    ).toBe(false);
    expect(playMove("final-gambit", options).caster.currentHp).toBe(0);
  });

  it.each(["super-fang", "endeavor", "final-gambit"])("the AI values %s less", (moveId) => {
    const score = (foe: Partial<PokemonInstance>) => scoreOf(moveId, { ...foe }, MEDIUM_PROFILE);
    expect(score({ substituteHp: 20 })).toBeLessThan(score({}));
  });
});

function scoreOf(moveId: string, foe: Partial<PokemonInstance>, profile: AiProfile): number {
  const { state, engine } = setupMove(moveId, { caster: { currentHp: 200 }, foe, ally: {} });
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: FOE_TILE },
    state,
    new Map(loadData().moves.map((move) => [move.id, move])),
    engine,
    profile,
  );
}

describe("the AI and a disguise it has not seen", () => {
  it.each(["tackle", "earthquake"])("does not read it before %s", (moveId) => {
    const plain = scoreOf(moveId, {}, MEDIUM_PROFILE);

    expect(scoreOf(moveId, { abilityId: "ice-face" }, MEDIUM_PROFILE)).toBe(plain);
    expect(
      scoreOf(moveId, { abilityId: "ice-face", revealedAbility: true }, MEDIUM_PROFILE),
    ).toBeLessThan(plain);
    expect(scoreOf(moveId, { abilityId: "ice-face" }, HARD_PROFILE)).toBeLessThan(
      scoreOf(moveId, {}, HARD_PROFILE),
    );
  });
});

describe("the forecast and a shell nobody has seen", () => {
  it("ignores it until it shows, and leaves the fight as it was", () => {
    const damage = (foe: Partial<PokemonInstance>, isBlind: boolean) => {
      const { engine, state } = setupMove("tackle", { foe });
      const target = state.pokemon.get("foe");
      if (!target) {
        throw new Error("no foe");
      }
      const read = () => engine.previewMove("caster", "tackle", "foe")?.damage?.max;
      const max = isBlind ? engine.withoutUnseenShell(target, read) : read();
      expect(state.pokemon.get("foe")).toBe(target);
      expect(target.iceFaceBroken).toBeUndefined();
      return max;
    };

    expect(damage({ abilityId: "ice-face" }, true)).toBe(damage({}, true));
    expect(damage({ abilityId: "ice-face", revealedAbility: true }, true)).toBe(0);
    expect(damage({ abilityId: "ice-face" }, false)).toBe(0);
  });
});

describe("a hit the shell takes", () => {
  it.each(["disguise", "ice-face"])("costs its Orbe Vie to its user: %s", (abilityId) => {
    const { caster } = playMove("tackle", {
      caster: { heldItemId: HeldItemId.LifeOrb },
      foe: { abilityId },
    });
    expect(caster.currentHp).toBe(360);
  });

  it("feeds no Grelot Coque", () => {
    const { caster } = playMove("tackle", {
      caster: { heldItemId: HeldItemId.ShellBell, currentHp: 100 },
      foe: { abilityId: "disguise" },
    });
    expect(caster.currentHp).toBe(100);
  });

  it.each([
    ["disguise", DefensiveKind.Counter],
    ["ice-face", DefensiveKind.Counter],
    ["disguise", DefensiveKind.MetalBurst],
  ])("leaves 1 HP to send back: %s, %s", (abilityId, kind) => {
    const foe = { activeDefense: { kind, appliedAtAction: 0 } };
    const { events } = playMove("tackle", { foe: { ...foe, abilityId } });

    expect(damageTo(events, "caster")).toBe(1);
    expect(damageTo(playMove("tackle", { foe }).events, "caster")).toBeGreaterThan(1);
  });
});
