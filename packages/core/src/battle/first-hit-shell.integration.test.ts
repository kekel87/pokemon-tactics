import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scoreAction } from "../ai/action-scorer";
import { MEDIUM_PROFILE } from "../ai/ai-profiles";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { FOE_TILE, playMove, setupMove } from "../testing";
import type { BattleEvent } from "../types/battle-event";

const disguised = { abilityId: "disguise" };
const frozenFace = { abilityId: "ice-face" };
const DISGUISE_LOSS = 50; // 1/8 of the 400 HP every mon of `playMove` has

function broke(events: readonly BattleEvent[], abilityId: string): boolean {
  return events.some(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  );
}

function crits(events: readonly BattleEvent[]): boolean {
  return events.some((event) => event.type === BattleEventType.CriticalHit);
}

describe("the first-hit shells: Fantômasque and Tête de Gel", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([disguised, frozenFace])("Brise Moule goes through %o", (shell) => {
    const plain = playMove("tackle", { caster: { abilityId: "mold-breaker" } });
    const { foe, events } = playMove("tackle", {
      caster: { abilityId: "mold-breaker" },
      foe: shell,
    });

    expect(foe.currentHp).toBe(plain.foe.currentHp);
    expect(broke(events, shell.abilityId)).toBe(false);
  });

  it.each(["gastro-acid", "worry-seed", "skill-swap"])("%s can't take them away", (moveId) => {
    expect(playMove(moveId, { foe: disguised }).foe).toMatchObject(disguised);
    expect(playMove(moveId, { foe: disguised }).foe.abilitySuppressed).not.toBe(true);
  });

  it("Momie does not replace the disguise of its attacker", () => {
    const { caster } = playMove("tackle", { caster: disguised, foe: { abilityId: "mummy" } });

    expect(caster.abilityId).toBe("disguise");
    expect(caster.abilityIdOverride).toBeUndefined();
  });

  it("the broken disguise costs 1/8 of max HP, even under a weaker hit", () => {
    const { foe } = playMove("tackle", {
      caster: { statStages: { ...setupStages(), attack: -6 } },
      foe: disguised,
    });

    expect(foe.currentHp).toBe(400 - DISGUISE_LOSS);
  });

  it.each(["super-fang", "natures-madness", "ruination", "endeavor", "final-gambit"])(
    "Fantômasque takes %s",
    (moveId) => {
      const { foe, events } = playMove(moveId, { caster: { currentHp: 100 }, foe: disguised });

      expect(foe.currentHp).toBe(400 - DISGUISE_LOSS);
      expect(foe.disguiseBroken).toBe(true);
      expect(broke(events, "disguise")).toBe(true);
    },
  );

  it.each(["super-fang", "endeavor"])("Tête de Gel takes %s, which is physical", (moveId) => {
    const { foe, events } = playMove(moveId, { caster: { currentHp: 100 }, foe: frozenFace });

    expect(foe.currentHp).toBe(400);
    expect(foe.iceFaceBroken).toBe(true);
    expect(broke(events, "ice-face")).toBe(true);
  });

  it.each(["natures-madness", "ruination", "final-gambit"])(
    "Tête de Gel lets %s through, which is special",
    (moveId) => {
      const { foe } = playMove(moveId, { caster: { currentHp: 100 }, foe: frozenFace });

      expect(foe.currentHp).toBeLessThan(400);
      expect(foe.iceFaceBroken).not.toBe(true);
    },
  );

  it("Tout ou Rien broken on a disguise is not announced as fatal, and still costs its user", () => {
    const options = {
      caster: { currentHp: 300 },
      foe: { ...disguised, currentHp: 200, typeOverride: [PokemonType.Normal] },
    };
    const { engine } = setupMove("final-gambit", options);
    const { caster, foe } = playMove("final-gambit", options);

    expect(engine.isFatalGambit("caster", "final-gambit", "foe")).toBe(false);
    expect(foe.currentHp).toBe(200 - DISGUISE_LOSS);
    expect(caster.currentHp).toBe(0);
  });

  it("Prescience breaks the disguise, even cast by a Brise Moule holder", () => {
    const battle = playMove("future-sight", {
      caster: { abilityId: "mold-breaker" },
      foe: disguised,
    });
    const events: BattleEvent[] = [];
    for (let turn = 0; turn < 12 && !events.some(isStrike); turn++) {
      const active = battle.state.pokemon.get(battle.state.activePokemonId);
      if (!active) {
        throw new Error("no active mon");
      }
      const { events: turnEvents } = battle.engine.submitAction(active.playerId, {
        kind: ActionKind.EndTurn,
        pokemonId: active.id,
        direction: active.orientation,
      });
      events.push(...turnEvents);
    }

    expect(events.some(isStrike)).toBe(true);
    expect(battle.foe.currentHp).toBe(400 - DISGUISE_LOSS);
    expect(broke(events, "disguise")).toBe(true);
  });

  it.each([disguised, frozenFace])("a hit on %o never crits, and none is foretold", (shell) => {
    const { engine } = setupMove("storm-throw", { foe: shell });

    expect(engine.previewMove("caster", "storm-throw", "foe", FOE_TILE)?.critChance).toBe(0);
    expect(crits(playMove("storm-throw", { foe: shell }).events)).toBe(false);
    expect(crits(playMove("storm-throw", { foe: { ...shell, substituteHp: 90 } }).events)).toBe(
      true,
    );
    expect(
      crits(
        playMove("storm-throw", { foe: { ...shell, disguiseBroken: true, iceFaceBroken: true } })
          .events,
      ),
    ).toBe(true);
  });

  it.each([disguised, frozenFace])("a hit on %o is neither super effective nor weak", (shell) => {
    const foe = { ...shell, typeOverride: [PokemonType.Ice] };
    const { engine } = setupMove("brick-break", { foe });
    const damage = playMove("brick-break", { foe }).events.find(
      (event) => event.type === BattleEventType.DamageDealt && event.targetId === "foe",
    );

    expect(damage).toMatchObject({ effectiveness: 1 });
    expect(engine.estimateDamage("caster", "brick-break", "foe")?.effectiveness).toBe(1);
  });

  it.each([disguised, frozenFace])("the hit %o takes still sets off a Casque Brut", (shell) => {
    const { caster } = playMove("tackle", {
      foe: { ...shell, heldItemId: HeldItemId.RockyHelmet },
    });

    expect(caster.currentHp).toBeLessThan(400);
  });

  it("the hit Tête de Gel takes can still poison through Chaîne Toxique", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { foe } = playMove("tackle", { caster: { abilityId: "toxic-chain" }, foe: frozenFace });

    expect(foe.statusEffects[0]?.type).toBe(StatusType.BadlyPoisoned);
  });

  it.each(["super-fang", "endeavor", "final-gambit"])(
    "the AI values %s less on a disguise, once it has seen it",
    (moveId) => {
      const { state, engine } = setupMove(moveId, {
        caster: { currentHp: 200 },
        foe: { ...disguised, revealedAbility: true },
        ally: {},
      });
      const { moves } = loadData();
      const registry = new Map(moves.map((move) => [move.id, move]));
      const score = () =>
        scoreAction(
          { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: FOE_TILE },
          state,
          registry,
          engine,
          MEDIUM_PROFILE,
        );
      const foe = state.pokemon.get("foe");
      if (!foe) {
        throw new Error("no foe");
      }
      const whole = score();
      foe.revealedAbility = false;
      const unseen = score();
      foe.disguiseBroken = true;
      const broken = score();

      expect(whole).toBeLessThan(broken);
      expect(unseen).toBe(broken);
    },
  );

  it("a draining hit the disguise takes heals nobody", () => {
    const { caster } = playMove("drain-punch", { caster: { currentHp: 100 }, foe: disguised });

    expect(caster.currentHp).toBe(100);
  });
});

function isStrike(event: BattleEvent): boolean {
  return event.type === BattleEventType.FutureSightStruck;
}

function setupStages() {
  const caster = setupMove("tackle").state.pokemon.get("caster");
  if (!caster) {
    throw new Error("no caster");
  }
  return caster.statStages;
}
