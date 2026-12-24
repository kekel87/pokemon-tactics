import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import {
  battleFormTraits,
  endTurnsUntil,
  FOE_TILE,
  foreseenDamage,
  type PlayedMove,
  playMove,
  selectableMoves,
  setupMove,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";
import { disposableCopy } from "./disposable-copy";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function formsShown(events: readonly BattleEvent[]): string[] {
  return events.flatMap((event) =>
    event.type === BattleEventType.FormChanged ? [event.formId] : [],
  );
}

function endTurn({ engine, state }: Pick<PlayedMove, "engine" | "state">): BattleEvent[] {
  const active = state.pokemon.get(state.activePokemonId);
  if (!active) {
    throw new Error("nobody's turn");
  }
  return engine.submitAction(active.playerId, {
    kind: ActionKind.EndTurn,
    pokemonId: active.id,
    direction: active.orientation,
  }).events;
}

function useMove(battle: Pick<PlayedMove, "engine">, moveId: string, at = FOE_TILE) {
  const result = battle.engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: at,
  });
  expect(result.success).toBe(true);
  return result.events;
}

describe("Déclic Tactique (stance-change)", () => {
  const blade = { form: "aegislash-blade" };

  it("draws the blade before an attack, and the forecast knows it", () => {
    const drawn = playMove("iron-head", { caster: battleFormTraits("aegislash") });
    const already = playMove("iron-head", { caster: battleFormTraits("aegislash", blade) });

    expect(drawn.caster.definitionId).toBe("aegislash-blade");
    expect(foreseenDamage(drawn)).toBe(foreseenDamage(already));
    expect(drawn.forecast).toEqual(already.forecast);
    const types = drawn.events.map((event) => event.type);
    expect(types.indexOf(BattleEventType.FormChanged)).toBeLessThan(
      types.indexOf(BattleEventType.MoveStarted),
    );
    expect(formsShown(already.events)).toEqual([]);
  });

  it("the forecast leaves the real mon in its Shield Forme", () => {
    const { engine, state } = setupMove("iron-head", { caster: battleFormTraits("aegislash") });
    const before = JSON.stringify(state.pokemon.get("caster"));

    engine.previewMove("caster", "iron-head", "foe", FOE_TILE);

    expect(JSON.stringify(state.pokemon.get("caster"))).toBe(before);
  });

  it("raises the shield for Bouclier Royal alone", () => {
    const at = { x: 2, y: 2 };
    const guarded = playMove("kings-shield", { caster: battleFormTraits("aegislash", blade), at });
    expect(guarded.caster.definitionId).toBe("aegislash");
    expect(guarded.caster.activeDefense?.kind).toBe(DefensiveKind.KingsShield);
    for (const form of ["aegislash", "aegislash-blade"]) {
      const danced = playMove("swords-dance", {
        caster: battleFormTraits("aegislash", { form }),
        at,
      });
      expect(danced.caster.definitionId).toBe(form);
    }
  });

  it("needs the talent, and Exagide", () => {
    const other = battleFormTraits("aegislash", { abilityId: "overgrow" });
    expect(playMove("iron-head", { caster: other }).caster.definitionId).toBe("aegislash");
    expect(
      formsShown(playMove("iron-head", { caster: { abilityId: "stance-change" } }).events),
    ).toEqual([]);
  });
});

describe("Tête de Gel (ice-face)", () => {
  const eiscue = (overrides: Parameters<typeof battleFormTraits>[1] = {}) =>
    battleFormTraits("eiscue", overrides);

  it("breaks on a physical hit, for nothing, and bares the fast head", () => {
    const { foe, events } = playMove("tackle", { foe: eiscue() });
    expect(foe).toMatchObject({ definitionId: "eiscue-noice", iceFaceBroken: true });
    expect(foe.currentHp).toBe(foe.maxHp);
    expect(foe.baseStats).toMatchObject({ defense: 70, spDefense: 50, speed: 130 });
    expect(formsShown(events)).toEqual(["eiscue-noice"]);
  });

  it("takes special hits without breaking", () => {
    const { foe } = playMove("swift", { foe: eiscue() });
    expect(foe.definitionId).toBe("eiscue");
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
  });

  it("the next hits of the same move meet the bare head, as foreseen", () => {
    const struck = playMove("double-kick", { foe: eiscue() });
    const single = playMove("double-kick", {
      foe: eiscue({ form: "eiscue-noice", iceFaceBroken: true }),
    });
    expect(foreseenDamage(struck)).toBe(foreseenDamage(single) / 2);
  });

  it("comes back when snow starts, not under the snow it broke in", () => {
    const snowed = playMove("tackle", { foe: eiscue(), weather: Weather.Snow });
    endTurnsUntil(snowed, "caster");
    useMove(snowed, "tackle");
    expect(snowed.foe).toMatchObject({ definitionId: "eiscue-noice", iceFaceBroken: true });

    const broken = playMove("tackle", { foe: eiscue({ moveIds: ["snowscape"] }) });
    endTurn(broken);
    expect(broken.state.activePokemonId).toBe("foe");
    const { events } = broken.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "snowscape",
      targetPosition: FOE_TILE,
    });
    expect(formsShown(events)).toEqual(["eiscue"]);
    expect(broken.foe.iceFaceBroken).toBeUndefined();
    expect(foreseenDamage(playMove("tackle", { foe: disposableCopy(broken.foe) }))).toBe(0);
  });

  it("Chute de Neige makes it whole as it is played", () => {
    const { caster, events } = playMove("snowscape", {
      caster: eiscue({ form: "eiscue-noice", iceFaceBroken: true, awaitsSnow: true }),
      at: { x: 2, y: 2 },
    });
    expect(caster.definitionId).toBe("eiscue");
    expect(formsShown(events)).toEqual(["eiscue"]);
  });
});

describe("Fantômasque (disguise)", () => {
  it("tears for 1/8 of its HP and stays torn", () => {
    const { foe, events } = playMove("water-gun", { foe: battleFormTraits("mimikyu") });
    expect(foe.definitionId).toBe("mimikyu-busted");
    expect(foe.maxHp - foe.currentHp).toBe(Math.floor(foe.maxHp / 8));
    expect(formsShown(events)).toEqual(["mimikyu-busted"]);
  });

  it("Brise Moule goes through it", () => {
    const { foe } = playMove("earthquake", {
      caster: { abilityId: "mold-breaker" },
      foe: battleFormTraits("mimikyu"),
    });
    expect(foe.definitionId).toBe("mimikyu");
  });
});

describe("Chant Antique (relic-song)", () => {
  it("turns Meloetta once it touches, and back the next time", () => {
    const sung = playMove("relic-song", { caster: battleFormTraits("meloetta") });
    expect(sung.caster.definitionId).toBe("meloetta-pirouette");
    expect(sung.engine.getPokemonTypes("caster")).toEqual([
      PokemonType.Normal,
      PokemonType.Fighting,
    ]);
    foreseenDamage(sung);
    endTurnsUntil(sung, "caster");
    expect(formsShown(useMove(sung, "relic-song"))).toEqual(["meloetta"]);
  });

  it("does nothing to a Meloetta nobody heard, nor to another singer", () => {
    const caster = battleFormTraits("meloetta");
    expect(
      playMove("relic-song", { caster, foe: { position: { x: 5, y: 5 } } }).caster,
    ).toMatchObject({ definitionId: "meloetta" });
    expect(
      playMove("relic-song", { caster, foe: { definitionId: "gengar" } }).caster,
    ).toMatchObject({
      definitionId: "meloetta",
    });
    expect(formsShown(playMove("relic-song").events)).toEqual([]);
  });
});

describe("Déclic Fringale (hunger-switch)", () => {
  it("changes mode at the end of each of its turns, without a word", () => {
    const battle = setupMove("aura-wheel", { caster: battleFormTraits("morpeko") });
    const events = endTurn(battle);
    expect(formsShown(events)).toEqual(["morpeko-hangry"]);
    expect(events.some((event) => event.type === BattleEventType.AbilityActivated)).toBe(false);
  });

  it("Roue Libre turns Dark with it", () => {
    const wheel = (form: string) =>
      setupMove("aura-wheel", {
        caster: battleFormTraits("morpeko", { form }),
      }).engine.getEffectiveMove("caster", "aura-wheel")?.type;
    expect(wheel("morpeko")).toBe(PokemonType.Electric);
    expect(wheel("morpeko-hangry")).toBe(PokemonType.Dark);
    const hangry = setupMove("aura-wheel", {
      caster: battleFormTraits("morpeko", { form: "morpeko-hangry" }),
    });
    expect(selectableMoves(hangry)).toEqual(new Set(["aura-wheel"]));
  });
});

describe("Supermutation (zero-to-hero)", () => {
  const palafin = (overrides: Parameters<typeof battleFormTraits>[1] = {}) =>
    battleFormTraits("palafin", overrides);

  it("comes back a hero from Eau Revoir", () => {
    const { engine, state } = setupMove("flip-turn", { caster: palafin() });
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "flip-turn",
      targetPosition: FOE_TILE,
      retreatPosition: { x: 0, y: 2 },
    });
    expect(formsShown(events)).toEqual(["palafin-hero"]);
    expect(state.pokemon.get("caster")?.baseStats).toMatchObject({ attack: 160 });
  });

  it("comes back a hero when it is sent home", () => {
    const { foe } = playMove("tackle", {
      foe: palafin({ heldItemId: HeldItemId.EjectButton, spawnPosition: { x: 5, y: 5 } }),
    });
    expect(foe).toMatchObject({ definitionId: "palafin-hero", position: { x: 5, y: 5 } });
  });

  it("walking home takes a turn away first", () => {
    const battle = setupMove("splash", { caster: palafin(), foe: { position: { x: 5, y: 5 } } });
    const mon = battle.state.pokemon.get("caster");
    const walkAndEnd = (y: number) => {
      battle.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.Move,
        pokemonId: "caster",
        path: [{ x: 2, y }],
      });
      endTurnsUntil(battle, "caster");
      return mon?.definitionId;
    };
    endTurnsUntil(battle, "caster");
    expect(mon?.definitionId).toBe("palafin");
    expect(walkAndEnd(3)).toBe("palafin");
    expect(walkAndEnd(2)).toBe("palafin-hero");
    expect(walkAndEnd(3)).toBe("palafin-hero");
  });

  it("a K.O. takes the hero away, and being raised does not bring it back", () => {
    const { ally } = playMove("revival-blessing", {
      ally: palafin({ currentHp: 0 }),
      at: { x: 2, y: 3 },
    });
    expect(ally()).toMatchObject({ definitionId: "palafin" });
    expect(ally().currentHp).toBeGreaterThan(0);
  });
});

describe("Dégobage (gulp-missile)", () => {
  const cramorant = (overrides: Parameters<typeof battleFormTraits>[1] = {}) =>
    battleFormTraits("cramorant", { maxHp: 100, currentHp: 100, ...overrides });

  it("Surf that touches fills its beak, by its HP", () => {
    const surf = (currentHp: number) =>
      playMove("surf", { caster: cramorant({ currentHp }), at: { x: 2, y: 2 } }).caster
        .definitionId;
    expect(surf(51)).toBe("cramorant-gulping");
    expect(surf(50)).toBe("cramorant-gorging");
    const alone = playMove("surf", {
      caster: cramorant(),
      foe: { position: { x: 5, y: 5 } },
      at: { x: 2, y: 2 },
    });
    expect(alone.caster.definitionId).toBe("cramorant");
  });

  it("Plongée fills it as it dives, and nothing makes it spit down there", () => {
    const { caster } = playMove("dive", { caster: cramorant(), at: { x: 2, y: 2 } });
    expect(caster).toMatchObject({
      definitionId: "cramorant-gulping",
      semiInvulnerableState: SemiInvulnerableState.Diving,
    });
    const { foe } = playMove("surf", {
      foe: cramorant({
        form: "cramorant-gulping",
        semiInvulnerableState: SemiInvulnerableState.Diving,
      }),
      at: { x: 2, y: 2 },
    });
    expect(foe.currentHp).toBeLessThan(100);
    expect(foe.definitionId).toBe("cramorant-gulping");
  });

  it("spits Arrozard: 1/4 of the attacker's HP and Defense -1, once", () => {
    const { caster, foe } = playMove("swift", { foe: cramorant({ form: "cramorant-gulping" }) });
    expect(caster.currentHp).toBe(300);
    expect(caster.statStages[StatName.Defense]).toBe(-1);
    expect(foe.definitionId).toBe("cramorant");
  });

  it("spits Pikachu: 1/4 of the attacker's HP and paralysis, even as it falls", () => {
    const { caster, foe } = playMove("swift", {
      foe: cramorant({ form: "cramorant-gorging", currentHp: 1 }),
    });
    expect(foe).toMatchObject({ currentHp: 0, definitionId: "cramorant" });
    expect(caster.currentHp).toBe(300);
    expect(caster.statusEffects[0]?.type).toBe(StatusType.Paralyzed);
  });

  it("Imitation gives it to nobody else: Meloetta neither fills a beak nor spits", () => {
    const copycat = { abilityIdOverride: "gulp-missile" };
    const surf = playMove("surf", {
      caster: battleFormTraits("meloetta", copycat),
      at: { x: 2, y: 2 },
    });
    expect(surf.foe.currentHp).toBeLessThan(400);
    expect(surf.caster.definitionId).toBe("meloetta");
    const struck = playMove("swift", {
      foe: battleFormTraits("meloetta", { ...copycat, form: "meloetta-pirouette" }),
    });
    expect(struck.foe.definitionId).toBe("meloetta-pirouette");
    expect(struck.caster.currentHp).toBe(400);
  });

  it("Garde Magik spares the HP, not the rest", () => {
    const { caster } = playMove("swift", {
      caster: { abilityId: "magic-guard" },
      foe: cramorant({ form: "cramorant-gulping" }),
    });
    expect(caster.currentHp).toBe(400);
    expect(caster.statStages[StatName.Defense]).toBe(-1);
  });

  it("can knock its attacker out", () => {
    const { caster, events } = playMove("swift", {
      caster: { currentHp: 50 },
      foe: cramorant({ form: "cramorant-gulping" }),
    });
    expect(caster.currentHp).toBe(0);
    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.PokemonKo, pokemonId: "caster" }),
    );
  });
});

describe("Synergie (battle-bond)", () => {
  it("raises three stats on its first K.O. only", () => {
    const played = playMove("swift", {
      caster: { abilityId: "battle-bond" },
      foe: { currentHp: 1 },
      ally: { playerId: PlayerId.Player2 },
    });
    expect(played.caster.statStages).toMatchObject({ attack: 1, spAttack: 1, speed: 1 });
    const again = playMove("swift", {
      caster: { abilityId: "battle-bond", abilityFirstTriggered: true },
      foe: { currentHp: 1 },
      ally: { playerId: PlayerId.Player2 },
    });
    expect(again.caster.statStages).toMatchObject({ attack: 0, spAttack: 0, speed: 0 });
  });
});

describe("a copy tried out", () => {
  it("never turns the real mon", () => {
    const { engine, state } = setupMove("tackle", {
      foe: battleFormTraits("cramorant", { form: "cramorant-gulping" }),
    });
    const attacker = state.pokemon.get("caster");
    const target = state.pokemon.get("foe");
    const move = engine.getEffectiveMove("caster", "tackle");
    if (!attacker || !target || !move) {
      throw new Error("incomplete board");
    }
    const before = JSON.stringify([attacker, target]);
    engine.provokes(attacker, target, move);
    engine.outcomeOf(disposableCopy(attacker), target, move, () => 0);
    expect(JSON.stringify([attacker, target])).toBe(before);
  });
});
