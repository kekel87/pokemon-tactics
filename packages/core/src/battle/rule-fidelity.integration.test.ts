import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { Nature } from "../enums/nature";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import {
  CASTER_TILE,
  damageTo,
  eventTypes,
  FOE_TILE,
  playMove,
  selectableMoves,
  setupMove,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveWeight } from "./effective-weight";
import { postFieldTerrain } from "./field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Garde Magik (magic-guard) against retaliation", () => {
  it.each([
    ["Peau Dure", "tackle", { abilityId: "rough-skin" }],
    ["Boom Final", "tackle", { abilityId: "aftermath", currentHp: 1 }],
    ["Casque Brut", "tackle", { heldItemId: HeldItemId.RockyHelmet }],
    ["Baie Jaboca", "tackle", { heldItemId: HeldItemId.JabocaBerry }],
    ["Baie Pommo", "swift", { heldItemId: HeldItemId.RowapBerry }],
  ])("shields the attacker from %s", (_label, moveId, foe) => {
    const plain = playMove(moveId, { foe });
    const guarded = playMove(moveId, { caster: { abilityId: "magic-guard" }, foe });

    expect(plain.caster.currentHp).toBeLessThan(400);
    expect(guarded.caster.currentHp).toBe(400);
  });
});

describe("Baie Sitrus (sitrus-berry)", () => {
  it("is eaten at exactly half HP, not above", () => {
    const damage = damageTo(playMove("tackle").events, "foe");
    const landingAt = (hp: number) =>
      playMove("tackle", {
        foe: { currentHp: hp + damage, heldItemId: HeldItemId.SitrusBerry },
      }).foe.currentHp;

    expect(landingAt(200)).toBe(300);
    expect(landingAt(201)).toBe(201);
  });
});

describe("Baie Figuy (figy-berry)", () => {
  it("doesn't confuse a Tempo Perso holder that dislikes it", () => {
    const eat = (abilityId?: string) =>
      playMove("tackle", {
        foe: {
          currentHp: 60,
          nature: Nature.Modest,
          heldItemId: HeldItemId.FigyBerry,
          abilityId,
        },
      }).foe.volatileStatuses.map((status) => status.type);

    expect(eat()).toContain(StatusType.Confused);
    expect(eat("own-tempo")).not.toContain(StatusType.Confused);
  });

  it.each(["the holder hit", "the holder at the end of its turn", "Piqûre"])(
    "doesn't confuse on Champ Brumeux: %s",
    (way) => {
      const berry = { heldItemId: HeldItemId.FigyBerry };
      const eat = (terrain: FieldTerrain) => {
        const isHit = way === "the holder hit";
        const isStolen = way === "Piqûre";
        const { engine, state } = setupMove(isStolen ? "bug-bite" : "tackle", {
          caster: { currentHp: 60, nature: Nature.Modest, ...(isHit || isStolen ? {} : berry) },
          foe: { currentHp: 60, nature: Nature.Modest, ...(isHit || isStolen ? berry : {}) },
        });
        const eater = state.pokemon.get(isHit ? "foe" : "caster");
        if (!eater) {
          throw new Error("no eater");
        }
        postFieldTerrain(state, eater, terrain);
        const turn =
          isHit || isStolen
            ? {
                kind: ActionKind.UseMove,
                moveId: isStolen ? "bug-bite" : "tackle",
                targetPosition: FOE_TILE,
              }
            : { kind: ActionKind.EndTurn, direction: Direction.East };
        const { events } = engine.submitAction(PlayerId.Player1, { ...turn, pokemonId: "caster" });
        return events.some(
          (event) =>
            event.type === BattleEventType.StatusApplied && event.status === StatusType.Confused,
        );
      };

      expect(eat(FieldTerrain.Grassy)).toBe(true);
      expect(eat(FieldTerrain.Misty)).toBe(false);
    },
  );
});

describe("moves called by Métronome", () => {
  it.each(["belch", "fling"])("%s fizzles when its own condition isn't met", (calledMoveId) => {
    // A roll that would miss: the fizzle comes first, so nothing is rolled.
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const { events, foe } = playMove("metronome", {
      caster: { pendingCalledMove: { sourceMoveId: "metronome", calledMoveId, reveal: true } },
    });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(eventTypes(events)).not.toContain(BattleEventType.MoveMissed);
    expect(foe.currentHp).toBe(400);
  });

  const playCalled = (calledMoveId: string, options: Parameters<typeof playMove>[1] = {}) => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    const pendingCalledMove = { sourceMoveId: "metronome", calledMoveId, reveal: true };
    return playMove("metronome", {
      ...options,
      caster: { ...options.caster, pendingCalledMove },
    });
  };

  it.each(["sucker-punch", "dream-eater", "burn-up", "double-shock", "spit-up"])(
    "%s fails for want of what it asks of its user or target",
    (calledMoveId) => {
      const { events, foe } = playCalled(calledMoveId);

      expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
      expect(foe.currentHp).toBe(400);
    },
  );

  it.each(["self-destruct", "mind-blown"])(
    "%s is stopped by Moiteur, at no cost",
    (calledMoveId) => {
      const options = { at: CASTER_TILE, foe: { abilityId: "damp" } };
      const { caster, foe } = playCalled(calledMoveId, options);

      expect([caster.currentHp, foe.currentHp]).toEqual([400, 400]);
    },
  );

  it.each(["self-destruct", "memento", "final-gambit"])(
    "%s costs its user its life",
    (calledMoveId) => {
      const at = calledMoveId === "self-destruct" ? CASTER_TILE : FOE_TILE;

      expect(playCalled(calledMoveId, { at }).caster.currentHp).toBe(0);
    },
  );

  it("Ultralaser leaves its user to recharge", () => {
    expect(playCalled("hyper-beam").caster.recharging).toBe(true);
  });

  it("Écho starts its streak", () => {
    expect(playCalled("echoed-voice").state.echoStreak).toEqual({ [PlayerId.Player1]: 1 });
  });

  it("Colère lasts one turn: its user may not know the move to repeat", () => {
    const { caster, foe } = playCalled("outrage");

    expect(foe.currentHp).toBeLessThan(400);
    expect(caster.lockInMoveId).toBeUndefined();
    expect(caster.volatileStatuses).toEqual([]);
  });
});

describe("damage forecast of a called move", () => {
  it("is empty when the move is about to fizzle", () => {
    const forecast = (ateBerryThisBattle: boolean) =>
      setupMove("metronome", {
        caster: {
          ateBerryThisBattle,
          pendingCalledMove: { sourceMoveId: "metronome", calledMoveId: "belch", reveal: true },
        },
      }).engine.estimateDamage("caster", "metronome", "foe");

    expect(forecast(true)?.max).toBeGreaterThan(0);
    expect(forecast(false)).toBeNull();
  });
});

describe("Balle Fer (iron-ball)", () => {
  it("still lets its holder use Pied Voltige, unlike Anti-Air", () => {
    const usable = (caster: Parameters<typeof setupMove>[1]) =>
      selectableMoves(setupMove("high-jump-kick", caster)).has("high-jump-kick");

    expect(usable({ caster: { heldItemId: HeldItemId.IronBall } })).toBe(true);
    expect(usable({ caster: { smackedDown: true } })).toBe(false);
  });
});

describe("Normalise (normalize)", () => {
  const moveType = (moveId: string, caster: Partial<PokemonInstance> = {}) => {
    const { engine } = setupMove(moveId, { caster: { abilityId: "normalize", ...caster } });
    return engine.getEffectiveMove("caster", moveId)?.type;
  };

  it("turns an ordinary move Normal-type", () => {
    expect(moveType("water-gun")).toBe(PokemonType.Normal);
  });

  it("leaves Jugement the type of its Plate", () => {
    expect(moveType("judgment", { heldItemId: HeldItemId.SplashPlate })).toBe(PokemonType.Water);
  });

  it.each(["weather-ball", "terrain-pulse"])("gives %s no power bonus either", (moveId) => {
    const damage = (abilityId?: string) =>
      damageTo(playMove(moveId, { caster: { abilityId } }).events, "foe");

    expect(damage("normalize")).toBe(damage());
  });

  it("leaves Ball'Météo its weather type", () => {
    const damageUnderSun = (abilityId?: string) => {
      const { engine, state } = setupMove("weather-ball", {
        caster: { abilityId },
        foe: { typeOverride: [PokemonType.Grass] },
      });
      state.weather = Weather.Sun;
      state.weatherTurnsRemaining = 5;
      const result = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "weather-ball",
        targetPosition: FOE_TILE,
      });
      return damageTo(result.events, "foe");
    };

    expect(damageUnderSun("normalize")).toBe(damageUnderSun());
  });
});

describe("abilities Imitation and Échange can't move", () => {
  it.each([
    ["role-play", "multitype"],
    ["skill-swap", "multitype"],
    ["skill-swap", "wonder-guard"],
  ])("%s fails when its user holds %s", (moveId, abilityId) => {
    const { events, caster } = playMove(moveId, {
      caster: { abilityId },
      foe: { abilityId: "torrent" },
    });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(caster.abilityIdOverride).toBeUndefined();
  });

  it.each(["forecast", "flower-gift", "imposter", "trace"])(
    "Imitation can't take %s",
    (abilityId) => {
      // Set after the battle start, where Calque and Imposteur would already have copied the caster.
      const { engine, state } = setupMove("role-play", { caster: { abilityId: "torrent" } });
      const foe = state.pokemon.get("foe");
      if (foe) {
        foe.abilityId = abilityId;
      }
      const { events } = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "role-play",
        targetPosition: FOE_TILE,
      });

      expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    },
  );

  it.each(["multitype", "wonder-guard"])("%s stays on its holder", (abilityId) => {
    for (const moveId of ["role-play", "skill-swap"]) {
      const { events, caster, foe } = playMove(moveId, {
        caster: { abilityId: "torrent" },
        foe: { abilityId },
      });

      expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
      expect(caster.abilityIdOverride).toBeUndefined();
      expect(foe.abilityIdOverride).toBeUndefined();
    }
  });
});

describe("Nœud Destin (destiny-knot)", () => {
  const infatuatedCaster = (caster: Parameters<typeof playMove>[1]) =>
    playMove("attract", {
      caster: { gender: PokemonGender.Male, ...caster?.caster },
      foe: { gender: PokemonGender.Female, heldItemId: HeldItemId.DestinyKnot },
    }).caster.volatileStatuses.some((status) => status.type === StatusType.Infatuated);

  it("infatuates the source back, except Benêt or with an Herbe Mentale", () => {
    expect(infatuatedCaster({})).toBe(true);
    expect(infatuatedCaster({ caster: { abilityId: "oblivious" } })).toBe(false);
    expect(infatuatedCaster({ caster: { heldItemId: HeldItemId.MentalHerb } })).toBe(false);
  });
});

describe("Morphing (transform) on a Light Metal holder", () => {
  it("halves the weight once", () => {
    const { caster } = playMove("transform", { foe: { weight: 100, abilityId: "light-metal" } });

    expect(effectiveWeight(caster)).toBe(50);
  });
});
