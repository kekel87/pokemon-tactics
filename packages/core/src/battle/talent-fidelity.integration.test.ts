import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import {
  CASTER_TILE,
  endActiveTurn,
  eventTypes,
  FOE_TILE,
  playMove,
  setupMove,
  ZERO_STAT_STAGES,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postAura } from "./aura-system";
import { postEntryHazard } from "./entry-hazard-system";
import { postFieldTerrain } from "./field-terrain-system";

type Mon = Partial<PokemonInstance>;

const damageOf = (moveId: string, foe: Mon, caster: Mon = {}) =>
  400 - playMove(moveId, { caster, foe }).foe.currentHp;

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Aroma-Voile (aroma-veil)", () => {
  it("keeps Tourmente away, as it does Provoc", () => {
    const tormented = (foe: Mon) =>
      playMove("torment", { foe }).foe.volatileStatuses.some(
        ({ type }) => type === StatusType.Tormented,
      );

    expect(tormented({})).toBe(true);
    expect(tormented({ abilityId: "aroma-veil" })).toBe(false);
  });
});

describe("Toison Épaisse (fur-coat)", () => {
  it.each(["tackle", "psyshock", "secret-sword"])("halves %s, which hits Defense", (moveId) => {
    const plain = damageOf(moveId, {});
    const coated = damageOf(moveId, { abilityId: "fur-coat" });

    expect(coated).toBeLessThanOrEqual(Math.ceil(plain / 2));
    expect(coated).toBeGreaterThan(0);
    expect(
      setupMove(moveId, { foe: { abilityId: "fur-coat" } }).engine.estimateDamage(
        "caster",
        moveId,
        "foe",
      )?.max,
    ).toBeLessThan(plain);
  });

  it("leaves a special blow alone", () => {
    expect(damageOf("ember", { abilityId: "fur-coat" })).toBe(damageOf("ember", {}));
  });
});

describe("Longue Portée (long-reach)", () => {
  const archer = { abilityId: "long-reach" };

  it("its blows are no contact at all: Boule de Poils does not soften them", () => {
    const { engine } = setupMove("tackle", { caster: archer });

    expect(engine.getEffectiveMove("caster", "tackle")?.flags?.contact).not.toBe(true);
    expect(damageOf("tackle", { abilityId: "fluffy" }, archer)).toBe(
      damageOf("tackle", {}, archer),
    );
    expect(damageOf("tackle", { abilityId: "fluffy" })).toBeLessThan(damageOf("tackle", {}));
  });

  it("neither Pico-Défense nor Peau Dure hurts the holder", () => {
    expect(
      playMove("tackle", { caster: archer, foe: { abilityId: "rough-skin" } }).caster.currentHp,
    ).toBe(400);
    const { engine, state } = setupMove("tackle", { caster: archer });
    const target = state.pokemon.get("foe") as PokemonInstance;
    expect(engine.suffersContactRetaliation("caster", "tackle", target)).toBe(false);
  });

  it("the AI does not fear Statik with it", () => {
    const provokes = (caster: Mon) => {
      const { engine, state } = setupMove("tackle", { caster, foe: { abilityId: "static" } });
      const striker = state.pokemon.get("caster");
      const target = state.pokemon.get("foe");
      const move = engine.getEffectiveMove("caster", "tackle");
      if (!striker || !target || !move) {
        throw new Error("missing");
      }
      return engine.provokes(striker, target, { ...move, flags: { contact: true } });
    };

    expect(provokes({})).toBe(true);
    expect(provokes(archer)).toBe(false);
  });
});

function monOf(state: BattleState, id: string): PokemonInstance {
  const mon = state.pokemon.get(id);
  if (!mon) {
    throw new Error(`no ${id}`);
  }
  return mon;
}

/** Plays `moveId` once `prepare` has set the board. */
function playOn(
  moveId: string,
  options: NonNullable<Parameters<typeof setupMove>[1]>,
  prepare: (state: BattleState) => unknown,
  at = FOE_TILE,
) {
  const { engine, state } = setupMove(moveId, options);
  prepare(state);
  const { events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: at,
  });
  return { engine, state, events, caster: monOf(state, "caster"), foe: monOf(state, "foe") };
}

const indexOf = (events: readonly BattleEvent[], matches: (event: BattleEvent) => boolean) =>
  events.findIndex(matches);

describe("a talent changed by a move sets off the ground only under a mon it brings down", () => {
  const trapped = (tile: { x: number; y: number }) => (state: BattleState) =>
    postEntryHazard(state, EntryHazardKind.Spikes, tile);

  it.each(["mummy", "lingering-aroma", "wandering-spirit"])(
    "%s: its attacker, already on the ground, is spared",
    (abilityId) => {
      const options = { caster: { abilityId: "run-away" }, foe: { abilityId } };

      expect(playOn("tackle", options, trapped(CASTER_TILE)).caster.currentHp).toBe(400);
    },
  );

  it.each(["worry-seed", "skill-swap"])("%s spares a mon already on the ground", (moveId) => {
    const options = { caster: { abilityId: "run-away" }, foe: { abilityId: "overgrow" } };

    expect(playOn(moveId, options, trapped(FOE_TILE)).foe.currentHp).toBe(400);
  });

  it("Momie brings a Lévitation holder down onto its trap", () => {
    const options = { caster: { abilityId: "levitate" }, foe: { abilityId: "mummy" } };

    expect(playOn("tackle", options, trapped(CASTER_TILE)).caster.currentHp).toBeLessThan(400);
  });
});

describe("Ailes Bourrasque (gale-wings)", () => {
  it("bills what was announced, even when the blow has cost the holder HP", () => {
    const billed = (heldItemId?: HeldItemId) => {
      const { engine, state } = setupMove("wing-attack", {
        caster: { abilityId: "gale-wings" },
        foe: heldItemId === undefined ? {} : { heldItemId },
      });
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "wing-attack",
        targetPosition: FOE_TILE,
      });
      const hp = monOf(state, "caster").currentHp;
      endActiveTurn(engine);
      return { hp, ct: state.ctSnapshot?.caster };
    };
    const plain = billed();
    const hurt = billed(HeldItemId.RockyHelmet);

    expect(hurt.hp).toBeLessThan(plain.hp);
    expect(hurt.ct).toBe(plain.ct);
  });
});

describe("Magicien (magician)", () => {
  const thief = { abilityId: "magician" };

  it("steals once the item has answered the blow: Casque Brut hurts, then changes hands", () => {
    const { caster, foe } = playMove("tackle", {
      caster: thief,
      foe: { heldItemId: HeldItemId.RockyHelmet },
    });

    expect(caster.currentHp).toBeLessThan(400);
    expect(caster.heldItemId).toBe(HeldItemId.RockyHelmet);
    expect(foe.heldItemId).toBeUndefined();
  });

  it("finds nothing left of a berry the blow made its holder eat", () => {
    const { caster, events } = playMove("tackle", {
      caster: thief,
      foe: { currentHp: 210, heldItemId: HeldItemId.SitrusBerry },
    });

    expect(eventTypes(events)).toContain(BattleEventType.HeldItemConsumed);
    expect(caster.heldItemId).toBeUndefined();
  });

  it("steals after the added effects of the move", () => {
    const { events } = playMove("icy-wind", {
      caster: thief,
      foe: { heldItemId: HeldItemId.Leftovers },
    });
    const lowered = indexOf(events, ({ type }) => type === BattleEventType.StatChanged);
    const stolen = indexOf(events, ({ type }) => type === BattleEventType.ItemStolen);

    expect(lowered).toBeGreaterThanOrEqual(0);
    expect(stolen).toBeGreaterThan(lowered);
  });

  it("takes one item from an area, the fastest target's", () => {
    const leftovers = { heldItemId: HeldItemId.Leftovers };
    const fast = { combatStats: { ...fresh().combatStats, speed: 300 } };
    const stolenFrom = (foe: Mon, ally: Mon) => {
      const { events } = playMove("surf", {
        caster: thief,
        foe: { ...leftovers, ...foe },
        ally: { ...leftovers, ...ally },
        at: CASTER_TILE,
      });
      return events.flatMap((event) =>
        event.type === BattleEventType.ItemStolen ? [event.victimId] : [],
      );
    };

    expect(stolenFrom(fast, {})).toEqual(["foe"]);
    expect(stolenFrom({}, fast)).toEqual(["ally"]);
  });

  it("Glu, a Clone, or an item already in hand stop it", () => {
    const leftovers = { heldItemId: HeldItemId.Leftovers };
    const kept = (caster: Mon, foe: Mon) =>
      playMove("tackle", { caster: { ...thief, ...caster }, foe: { ...leftovers, ...foe } }).foe
        .heldItemId === HeldItemId.Leftovers;

    expect(kept({}, {})).toBe(false);
    expect(kept({}, { abilityId: "sticky-hold" })).toBe(true);
    expect(kept({}, { substituteHp: 300 })).toBe(true);
    expect(kept({ heldItemId: HeldItemId.NormalGem }, {})).toBe(true);
  });
});

function fresh(): PokemonInstance {
  return monOf(setupMove("tackle").state, "caster");
}

describe("Repos (rest)", () => {
  const hurt = { currentHp: 60 };
  const rest = (caster: Mon, prepare: (state: BattleState) => unknown = () => undefined) =>
    playOn("rest", { caster: { ...hurt, ...caster } }, prepare, CASTER_TILE);

  it("heals a hurt mon and puts it to sleep, in place of the status it had", () => {
    const { caster, events } = rest({
      statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
    });

    expect(caster.currentHp).toBe(400);
    expect(caster.statusEffects.map(({ type }) => type)).toEqual([StatusType.Asleep]);
    expect(events).toContainEqual({
      type: BattleEventType.StatusRemoved,
      targetId: "caster",
      status: StatusType.Burned,
    });
  });

  it.each(["sweet-veil", "comatose", "purifying-salt", "insomnia", "vital-spirit"])(
    "fails without healing under %s",
    (abilityId) => {
      const { caster, events } = rest({ abilityId });

      expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
      expect(caster.currentHp).toBe(60);
      expect(caster.statusEffects).toEqual([]);
    },
  );

  it.each([FieldTerrain.Electric, FieldTerrain.Misty])("fails on a %s terrain", (terrain) => {
    const { caster } = rest({}, (state) =>
      postFieldTerrain(state, monOf(state, "caster"), terrain),
    );

    expect(caster.currentHp).toBe(60);
  });

  it("fails at full HP, works under Rune Protect", () => {
    expect(eventTypes(rest({ currentHp: 400 }).events)).toContain(BattleEventType.MoveFailed);
    expect(
      rest({}, (state) => postAura(state, monOf(state, "caster"), AuraKind.Safeguard)).caster
        .currentHp,
    ).toBe(400);
  });
});

describe("Bajoues (cheek-pouch)", () => {
  it("heals the moment the berry is eaten, before the next hit", () => {
    const { events } = playMove("double-kick", {
      foe: {
        abilityId: "cheek-pouch",
        currentHp: 210,
        heldItemId: HeldItemId.SitrusBerry,
        typeOverride: [PokemonType.Water],
      },
    });
    const pouch = indexOf(
      events,
      (event) =>
        event.type === BattleEventType.AbilityActivated && event.abilityId === "cheek-pouch",
    );
    const lastHit = events
      .map((event) => event.type === BattleEventType.DamageDealt && event.targetId === "foe")
      .lastIndexOf(true);

    expect(pouch).toBeGreaterThan(0);
    expect(pouch).toBeLessThan(lastHit);
    expect(
      events.filter(
        (event) =>
          event.type === BattleEventType.AbilityActivated && event.abilityId === "cheek-pouch",
      ),
    ).toHaveLength(1);
  });
});

describe("a Clone against Intimidation and Nectar Mielleux", () => {
  it.each([
    ["intimidate", StatName.Attack],
    ["supersweet-syrup", StatName.Evasion],
  ] as const)("%s does not reach the mon behind it", (abilityId, stat) => {
    const stage = (caster: Mon) =>
      monOf(setupMove("tackle", { caster, foe: { abilityId } }).state, "caster").statStages[stat];

    expect(stage({})).toBe(-1);
    expect(stage({ substituteHp: 100 })).toBe(0);
  });

  it("Orbe Frousse stays in hand", () => {
    const { state } = setupMove("tackle", {
      caster: { substituteHp: 100, heldItemId: HeldItemId.AdrenalineOrb },
      foe: { abilityId: "intimidate" },
    });

    expect(monOf(state, "caster").heldItemId).toBe(HeldItemId.AdrenalineOrb);
  });
});

describe("Armure Miroir (mirror-armor)", () => {
  const mirror = { abilityId: "mirror-armor" };
  const attackOf = (mon: PokemonInstance) => mon.statStages[StatName.Attack];

  it("sends the drop back to a plain attacker", () => {
    const { caster, foe } = playMove("growl", { foe: mirror });

    expect(attackOf(caster)).toBe(-1);
    expect(attackOf(foe)).toBe(0);
  });

  it.each(["clear-body", "hyper-cutter"])("%s protects the attacker", (abilityId) => {
    expect(attackOf(playMove("growl", { caster: { abilityId }, foe: mirror }).caster)).toBe(0);
  });

  it("Brume and Talisman Sain protect the attacker too", () => {
    expect(
      attackOf(
        playOn("growl", { foe: mirror }, (state) =>
          postAura(state, monOf(state, "caster"), AuraKind.Mist),
        ).caster,
      ),
    ).toBe(0);
    expect(
      attackOf(
        playMove("growl", { caster: { heldItemId: HeldItemId.ClearAmulet }, foe: mirror }).caster,
      ),
    ).toBe(0);
  });

  it("wakes the Acharné of the attacker", () => {
    expect(
      attackOf(playMove("growl", { caster: { abilityId: "defiant" }, foe: mirror }).caster),
    ).toBe(1);
  });

  it("two of them do not send the drop back forever", () => {
    const { caster, foe } = playMove("growl", { caster: mirror, foe: mirror });

    expect(attackOf(caster)).toBe(-1);
    expect(attackOf(foe)).toBe(0);
  });

  it("sends nothing back when its own stat is already at the bottom", () => {
    const { caster } = playMove("growl", {
      foe: { ...mirror, statStages: { ...ZERO_STAT_STAGES, [StatName.Attack]: -6 } },
    });

    expect(attackOf(caster)).toBe(0);
  });
});
