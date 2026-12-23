import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import {
  ALLY_TILE,
  CASTER_TILE,
  damageTo,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  playMove,
  setupMove,
  volatile,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { effectiveAbilityId } from "./effective-ability";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isHeld = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Trapped);
const binding = {
  volatileStatuses: [{ type: StatusType.Trapped, remainingTurns: 9, damagePerTurn: 1 / 8 }],
};
const defensesOf = ({ statStages }: PokemonInstance) => [
  statStages[StatName.Defense],
  statStages[StatName.SpDefense],
];

describe("links broken by a move that carries its user away", () => {
  it.each([
    ["teleport", { x: 0, y: 5 }, undefined],
    ["u-turn", CASTER_TILE, { x: 5, y: 2 }],
  ] as [string, Position, Position | undefined][])(
    "%s breaks Croque Fort at once",
    (moveId, targetPosition, retreatPosition) => {
      const battle = playMove("jaw-lock", { foe: { moveIds: [moveId] } });
      endTurnsUntil(battle, "foe");
      const { success, events } = battle.engine.submitAction(PlayerId.Player2, {
        kind: ActionKind.UseMove,
        pokemonId: "foe",
        moveId,
        targetPosition,
        ...(retreatPosition === undefined ? {} : { retreatPosition }),
      });

      expect(success).toBe(true);
      expect(battle.foe.position).not.toEqual(FOE_TILE);
      expect(isHeld(battle.caster)).toBe(false);
      expect(isHeld(battle.foe)).toBe(false);
      expect(
        eventTypes(events).filter((type) => type === BattleEventType.StatusRemoved),
      ).toHaveLength(2);
    },
  );
});

describe("Lame Puissante (mighty-cleave) against Garde Large", () => {
  it("wounds the one who holds it", () => {
    const { events } = playMove("mighty-cleave", {
      foe: { activeDefense: { kind: DefensiveKind.WideGuard, appliedAtAction: 0 } },
    });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });
});

describe("Croque Fort (jaw-lock): both or none", () => {
  it("holds nobody when one is a Ghost or already held", () => {
    const situations: { caster?: Partial<PokemonInstance>; foe?: Partial<PokemonInstance> }[] = [
      { caster: { typeOverride: [PokemonType.Ghost] } },
      { foe: { typeOverride: [PokemonType.Dragon, PokemonType.Ghost] } },
      { caster: volatile(StatusType.Trapped) },
      { foe: volatile(StatusType.Trapped) },
    ];
    for (const situation of situations) {
      const { events } = playMove("jaw-lock", situation);
      expect(damageTo(events, "foe")).toBeGreaterThan(0);
      expect(eventTypes(events)).not.toContain(BattleEventType.StatusApplied);
    }
  });

  it("still holds both when one suffers from Étreinte", () => {
    const { caster, foe } = playMove("jaw-lock", { foe: binding });
    expect(isHeld(caster)).toBe(true);
    expect(foe.volatileStatuses).toHaveLength(2);
  });

  it("holds the foe of a Carapace Mue holder, who stays free", () => {
    const { caster, foe } = playMove("jaw-lock", { caster: { heldItemId: HeldItemId.ShedShell } });
    expect(isHeld(caster)).toBe(false);
    expect(isHeld(foe)).toBe(true);
  });

  it("tells nothing of a hold when Peau Dure fells its user", () => {
    const { caster, foe, events } = playMove("jaw-lock", {
      caster: { currentHp: 5 },
      foe: { abilityId: "rough-skin" },
    });
    expect(caster.currentHp).toBe(0);
    expect(isHeld(foe)).toBe(false);
    expect(eventTypes(events)).not.toContain(BattleEventType.StatusApplied);
  });
});

describe("a binding that hurts beside a hold", () => {
  it("does not keep Octoprise from wearing its target down", () => {
    const battle = playMove("octolock", { foe: binding });
    endTurnsUntil(battle, "foe");
    endTurnsUntil(battle, "foe");
    expect(defensesOf(battle.foe)).toEqual([-1, -1]);
  });

  it("does not keep Ultime Bastion from rooting its user", () => {
    const { caster } = playMove("no-retreat", {
      at: CASTER_TILE,
      caster: { ...binding, moveIds: ["no-retreat"] },
    });
    expect(caster.volatileStatuses).toContainEqual(
      expect.objectContaining({ type: StatusType.Trapped, remainingTurns: -1 }),
    );
  });

  it("fails out loud when the target is already in the same hold", () => {
    const battle = playMove("octolock", {
      foe: {
        volatileStatuses: [
          {
            type: StatusType.Trapped,
            remainingTurns: -1,
            sourceId: "caster",
            dropsPerTurn: [{ stat: StatName.Defense, stages: -1 }],
          },
        ],
      },
    });
    expect(battle.foe.volatileStatuses).toHaveLength(1);
    expect(eventTypes(battle.events)).toContain(BattleEventType.MoveFailed);
  });
});

describe("a Clone against what an ally gives", () => {
  const clone = { substituteHp: 100 };

  it("stops Nappage, Vantardise, Habanerage and Acupression", () => {
    for (const moveId of ["decorate", "swagger", "spicy-extract", "acupressure"]) {
      const { ally } = playMove(moveId, { at: ALLY_TILE, ally: clone });
      expect(Object.values(ally().statStages)).toEqual(Array(8).fill(0));
    }
  });

  it("lets Coaching, Brume Capiteuse and Grondement through", () => {
    for (const [moveId, stat, at] of [
      ["coaching", StatName.Attack, ALLY_TILE],
      ["aromatic-mist", StatName.SpDefense, ALLY_TILE],
      ["howl", StatName.Attack, CASTER_TILE],
    ] as [string, StatName, Position][]) {
      expect(playMove(moveId, { at, ally: clone }).ally().statStages[stat]).toBe(1);
    }
  });

  it("lets what falls on the whole field through, even from a foe", () => {
    const { foe } = playMove("rototiller", {
      at: CASTER_TILE,
      foe: { ...clone, typeOverride: [PokemonType.Grass] },
    });
    expect(foe.statStages[StatName.Attack]).toBe(1);
  });
});

describe("abilities nobody can copy", () => {
  it.each(["receiver", "hunger-switch", "illusion", "commander", "neutralizing-gas"])(
    "%s resists Imitation and Décalquage",
    (abilityId) => {
      for (const moveId of ["role-play", "doodle"]) {
        const { caster } = playMove(moveId, { foe: { abilityId } });
        expect(effectiveAbilityId(caster)).not.toBe(abilityId);
      }
    },
  );
});

describe("Change-Côté (court-change), aimed at nobody in the games", () => {
  function trade(foe: Partial<PokemonInstance>, thirdCamp = false) {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const { engine, state } = setupMove("court-change", {
      foe,
      ally: thirdCamp ? { playerId: PlayerId.Player3 } : {},
    });
    state.auras = ["foe", "ally"].map((casterPokemonId) => ({
      kind: AuraKind.Reflect,
      casterPokemonId,
      remainingRounds: 3,
      postedAtAction: 0,
    }));
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "court-change",
      targetPosition: FOE_TILE,
    });
    return state.auras.map(({ casterPokemonId }) => casterPokemonId);
  }

  it("never misses, and gets past Corps en Or and Abri", () => {
    const evasive = {
      statStages: {
        ...setupMove("tackle").state.pokemon.get("foe")?.statStages,
        [StatName.Evasion]: 6,
      },
    } as Partial<PokemonInstance>;
    const situations: Partial<PokemonInstance>[] = [
      evasive,
      { abilityId: "good-as-gold" },
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    ];
    for (const foe of situations) {
      expect(trade(foe)).toEqual(["caster", "ally"]);
    }
  });

  it("leaves a third camp its screens", () => {
    expect(trade({}, true)).toEqual(["caster", "ally"]);
  });

  it("does not make Corps en Or drink the tea of Thérémonie", () => {
    const sitrus = { heldItemId: HeldItemId.SitrusBerry, currentHp: 100 };
    const { foe, caster } = playMove("teatime", {
      at: CASTER_TILE,
      caster: sitrus,
      foe: { ...sitrus, abilityId: "good-as-gold" },
    });
    expect(caster.heldItemId).toBeUndefined();
    expect(foe.heldItemId).toBe(HeldItemId.SitrusBerry);
  });
});

describe("Herbe Blanche against Octoprise", () => {
  it("gives the stats back at the end of the turn, once", () => {
    const battle = playMove("octolock", { foe: { heldItemId: HeldItemId.WhiteHerb } });
    endTurnsUntil(battle, "foe");
    endTurnsUntil(battle, "foe");
    expect(defensesOf(battle.foe)).toEqual([0, 0]);
    expect(battle.foe.heldItemId).toBeUndefined();
    endTurnsUntil(battle, "foe");
    expect(defensesOf(battle.foe)).toEqual([-1, -1]);
  });
});

describe("Hache de Pierre (stone-axe) where the ground is odd", () => {
  it.each([
    ["on the edge", { x: 5, y: 2 }, { x: 4, y: 2 }, undefined],
    ["on water", FOE_TILE, CASTER_TILE, "water"],
    ["on deep water", FOE_TILE, CASTER_TILE, "deep_water"],
    ["on an obstacle", FOE_TILE, CASTER_TILE, "obstacle"],
  ] as [string, Position, Position, string | undefined][])(
    "lays its trap under a foe %s",
    (_where, tile, position, terrain) => {
      const { engine, state } = setupMove("stone-axe", {
        caster: { position },
        foe: { position: tile },
      });
      const cell = state.grid[tile.y]?.[tile.x];
      if (cell !== undefined && terrain !== undefined) {
        Object.assign(cell, { terrain });
      }
      const { success } = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "stone-axe",
        targetPosition: tile,
      });
      expect(success).toBe(true);
      expect(state.entryHazards).toEqual([{ kind: EntryHazardKind.StealthRock, tile, layers: 1 }]);
    },
  );
});

describe("a target the hit knocks out", () => {
  it("is not told to lose a stage as well", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { events, foe } = playMove("chilling-water", { foe: { currentHp: 1 } });
    expect(foe.currentHp).toBe(0);
    expect(eventTypes(events)).not.toContain(BattleEventType.StatChanged);
  });
});
