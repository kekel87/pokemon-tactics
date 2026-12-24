import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { SurvivalGuardKind } from "../enums/survival-guard-kind";
import { Weather } from "../enums/weather";
import {
  endTurnsUntil,
  FOE_TILE,
  foreseenDamage,
  MockPokemon,
  type PlayedMove,
  playMove,
  setupMove,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { cheekPouchHeals } from "./cheek-pouch";
import { setWeather } from "./weather-system";

afterEach(() => vi.restoreAllMocks());

const EVEN_STATS = { hp: 100, attack: 100, defense: 100, spAttack: 100, spDefense: 100, speed: 50 };

describe("Paléosynthèse (protosynthesis)", () => {
  const holder = { abilityId: "protosynthesis", combatStats: { ...EVEN_STATS, defense: 110 } };
  const stages = { ...MockPokemon.base.statStages };

  it("counts the stages as it picks its best stat, and keeps to it from then on", () => {
    const picked = (raised: Partial<typeof stages>) =>
      playMove("sunny-day", {
        caster: { ...holder, statStages: { ...stages, ...raised } },
        at: { x: 2, y: 2 },
      }).caster;
    expect(picked({}).paradoxStat).toBe(StatName.Defense);
    const caster = picked({ [StatName.SpAttack]: 1 });
    expect(caster.paradoxStat).toBe(StatName.SpAttack);
  });

  it("does not move to another stat while the sun lasts", () => {
    const battle = playMove("sunny-day", {
      caster: { ...holder, moveIds: ["sunny-day", "swords-dance"] },
      at: { x: 2, y: 2 },
    });
    const { caster, engine } = battle;
    endTurnsUntil(battle, "caster");
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "swords-dance",
      targetPosition: { x: 2, y: 2 },
    });
    expect(caster.statStages[StatName.Attack]).toBe(2);
    expect(caster.paradoxStat).toBe(StatName.Defense);
  });

  it("guards its Defense from Choc Psy, which strikes it, and not from Psyko", () => {
    const taken = (moveId: string, weather?: Weather) =>
      foreseenDamage(playMove(moveId, { foe: holder, weather }));
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    expect(taken("psyshock", Weather.Sun)).toBeLessThan(taken("psyshock"));
    expect(taken("psychic", Weather.Sun)).toBe(taken("psychic"));
  });
});

describe("Épée du Fléau (sword-of-ruin)", () => {
  it("lowers the Defense Choc Psy strikes, not the Special Defense of Psyko", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const dealt = (moveId: string, abilityId: string) =>
      foreseenDamage(playMove(moveId, { caster: { abilityId } }));
    expect(dealt("psyshock", "sword-of-ruin")).toBeGreaterThan(dealt("psyshock", "overgrow"));
    expect(dealt("psychic", "sword-of-ruin")).toBe(dealt("psychic", "overgrow"));
  });
});

describe("Sans Limite (sheer-force)", () => {
  const struckBy = (abilityId: string, foe: Partial<PokemonInstance>, moveId = "thunder-punch") =>
    playMove(moveId, { caster: { abilityId, heldItemId: "shell-bell", currentHp: 200 }, foe });

  it.each([
    ["berserk", { currentHp: 205 }],
    ["anger-shell", { currentHp: 205 }],
    ["color-change", {}],
    ["pickpocket", {}],
  ])("silences %s, on an attack it strengthens only", (abilityId, foe) => {
    const isAwake = ({ events }: PlayedMove) =>
      events.some((event) => "abilityId" in event && event.abilityId === abilityId);
    expect(isAwake(struckBy("overgrow", { abilityId, ...foe }))).toBe(true);
    expect(isAwake(struckBy("sheer-force", { abilityId, ...foe }))).toBe(false);
    expect(isAwake(struckBy("sheer-force", { abilityId, ...foe }, "karate-chop"))).toBe(true);
  });

  it("silences Baie Éka and Grelot Coque", () => {
    const plain = struckBy("overgrow", { heldItemId: "kee-berry" });
    expect(plain.foe.heldItemId).toBeUndefined();
    expect(plain.caster.currentHp).toBeGreaterThan(200);
    const silenced = struckBy("sheer-force", { heldItemId: "kee-berry" });
    expect(silenced.foe.heldItemId).toBe("kee-berry");
    expect(silenced.caster.currentHp).toBe(200);
  });
});

describe("Orbe Vie (life-orb)", () => {
  it("costs its holder when a Clone takes the hit, and Grelot Coque heals nothing there", () => {
    const foe = { substituteHp: 100 };
    const orb = playMove("tackle", { caster: { heldItemId: "life-orb" }, foe });
    expect(orb.foe.currentHp).toBe(400);
    expect(orb.caster.currentHp).toBe(360);
    const bell = playMove("tackle", { caster: { heldItemId: "shell-bell", currentHp: 200 }, foe });
    expect(bell.caster.currentHp).toBe(200);
  });
});

describe("Flora-Voile (flower-veil)", () => {
  const under = (moveId: string, foe: Partial<PokemonInstance>, abilityId = "flower-veil") =>
    playMove(moveId, {
      foe: { typeOverride: [PokemonType.Grass], ...foe },
      ally: { playerId: PlayerId.Player2, position: { x: 4, y: 2 }, abilityId },
    });
  const veiled = ({ events }: PlayedMove) =>
    events.some((event) => "abilityId" in event && event.abilityId === "flower-veil");

  it("keeps major statuses and Bâillement off a Grass-type ally", () => {
    const wave = under("thunder-wave", {});
    expect(wave.foe.statusEffects).toEqual([]);
    expect(veiled(wave)).toBe(true);
    expect(under("yawn", {}).foe.drowsyTurns).toBeUndefined();
    expect(under("yawn", {}, "overgrow").foe.drowsyTurns).toBe(1);
  });

  it("leaves the other types and confusion alone", () => {
    const normal = under("thunder-wave", { typeOverride: [PokemonType.Normal] });
    expect(normal.foe.statusEffects).toHaveLength(1);
    expect(under("confuse-ray", {}).foe.volatileStatuses).toHaveLength(1);
  });

  it("says nothing on a Pokémon that already has a status", () => {
    const paralyzed = [{ type: StatusType.Paralyzed, remainingTurns: null }];
    expect(veiled(under("thunder-wave", { statusEffects: paralyzed }))).toBe(false);
  });

  it("stops the added effect of an attack without a word", () => {
    const { foe, events } = under("nuzzle", {});
    expect(foe.statusEffects).toEqual([]);
    expect(events.some((event) => "abilityId" in event)).toBe(false);
  });
});

describe("Semencier (seed-sower)", () => {
  it("leaves the Champ Herbu it stands in as it is", () => {
    const zone = {
      casterId: "caster",
      kind: FieldTerrain.Grassy,
      anchor: { x: 3, y: 2 },
      radius: 2,
      tiles: [{ x: 3, y: 2 }],
      remainingTurns: 2,
    };
    const { state, engine } = setupMove("tackle", { foe: { abilityId: "seed-sower" } });
    state.fieldTerrains.push(zone);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "tackle",
      targetPosition: FOE_TILE,
    });
    expect(state.fieldTerrains).toEqual([zone]);
  });
});

describe("Vaccin (immunity)", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(["poison-touch", "toxic-chain"])("stops %s", (abilityId) => {
    const caster = { abilityId };
    expect(playMove("tackle", { caster }).foe.statusEffects).toHaveLength(1);
    const { foe } = playMove("tackle", { caster, foe: { abilityId: "immunity" } });
    expect(foe.statusEffects).toEqual([]);
  });
});

describe("Chien de Garde (guard-dog)", () => {
  it("gives its boost back when it leaves the Intimidation, and never piles it up", () => {
    const { state, engine } = setupMove("splash", {
      caster: { abilityId: "guard-dog" },
      foe: { abilityId: "intimidate" },
    });
    const dog = state.pokemon.get("caster");
    expect(dog?.statStages.attack).toBe(1);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    expect(dog?.statStages.attack).toBe(0);
  });
});

describe("Pickpocket and Glu (sticky-hold)", () => {
  it("announces Glu, and only when there was something to take", () => {
    const glued = (heldItemId: PokemonInstance["heldItemId"]) =>
      playMove("tackle", {
        caster: { abilityId: "sticky-hold", heldItemId },
        foe: { abilityId: "pickpocket" },
      });
    const isAnnounced = ({ events }: PlayedMove) =>
      events.some((event) => "abilityId" in event && event.abilityId === "sticky-hold");
    const kept = glued(HeldItemId.Leftovers);
    expect(kept.caster.heldItemId).toBe(HeldItemId.Leftovers);
    expect(isAnnounced(kept)).toBe(true);
    expect(isAnnounced(glued(undefined))).toBe(false);
  });
});

describe("Bajoues (cheek-pouch)", () => {
  it("counts each berry for its own eater, even two of the same", () => {
    const eater = { ...MockPokemon.base, id: "eater", abilityId: "cheek-pouch", currentHp: 10 };
    const berry = { itemId: HeldItemId.OranBerry };
    const itemRegistry = loadData().itemRegistry;
    const heals = (eatenById?: string) =>
      cheekPouchHeals(
        [eater],
        [
          {
            type: BattleEventType.HeldItemConsumed,
            pokemonId: "eater",
            ...berry,
            ...(eatenById === undefined ? {} : { eatenById }),
          },
          { type: BattleEventType.BerryEaten, eaterId: "other", ...berry },
        ],
        itemRegistry,
      );
    expect(heals()).not.toEqual([]);
    expect(heals("other")).toEqual([]);
  });
});

/** The most the move promises on the foe, once checked that the hit kept the promise. */
function strongest(moveId: string, options: Parameters<typeof playMove>[1]): number {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const played = playMove(moveId, options);
  foreseenDamage(played);
  return played.forecast?.max ?? 0;
}

describe("the real Speed", () => {
  const power = (caster: Partial<PokemonInstance>, foe: Partial<PokemonInstance> = {}) =>
    strongest("electro-ball", { caster, foe, weather: Weather.Sun });

  it("Boule Élek counts Chlorophylle, Mouchoir Choix and Délestage, not Ralentiqueue", () => {
    const plain = power({});
    expect(power({ abilityId: "chlorophyll" })).toBeGreaterThan(plain);
    expect(power({ abilityId: "unburden", unburdenActive: true })).toBeGreaterThan(plain);
    expect(power({}, { heldItemId: HeldItemId.ChoiceScarf })).toBeLessThan(plain);
    expect(power({}, { heldItemId: HeldItemId.LaggingTail })).toBe(plain);
  });

  it("shows on the panel, its item left out", () => {
    const shown = (caster: Partial<PokemonInstance>, weather: Weather = Weather.Sun) => {
      const { engine, state } = setupMove("splash", { caster, weather });
      const mon = state.pokemon.get("caster");
      return mon === undefined ? 0 : engine.getDisplaySpeed(mon);
    };
    const plain = shown({});
    const paralyzed = { statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] };
    expect(shown({ heldItemId: HeldItemId.ChoiceScarf })).toBe(plain);
    expect(shown({ abilityId: "chlorophyll" })).toBe(plain * 2);
    expect(shown({ abilityId: "chlorophyll" }, Weather.None)).toBe(plain);
    expect(shown({ abilityId: "slow-start" })).toBe(Math.floor(plain / 2));
    expect(shown({ unburdenActive: true })).toBe(plain * 2);
    expect(shown(paralyzed)).toBe(Math.floor(plain / 2));
    expect(shown({ ...paralyzed, abilityId: "quick-feet" })).toBe(Math.floor(plain * 1.5));
  });

  it("the war of weathers counts paralysis", () => {
    const rain = (statusEffects: PokemonInstance["statusEffects"]) => {
      const { state, engine } = setupMove("rain-dance", { caster: { statusEffects } });
      setWeather(state, Weather.Sun, 5, "foe");
      const foe = state.pokemon.get("foe");
      const caster = state.pokemon.get("caster");
      if (foe && caster) {
        foe.combatStats = { ...foe.combatStats, speed: caster.combatStats.speed - 10 };
      }
      vi.spyOn(Math, "random").mockReturnValue(0.99);
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "rain-dance",
        targetPosition: { x: 2, y: 2 },
      });
      return state.weather;
    };
    expect(rain([])).toBe(Weather.Sun);
    expect(rain([{ type: StatusType.Paralyzed, remainingTurns: null }])).toBe(Weather.Rain);
  });
});

describe("Parapluie Solide (utility-umbrella)", () => {
  it("keeps the rain, not the sand, from weakening Lame Solaire", () => {
    const damage = (weather: Weather, heldItemId?: HeldItemId) =>
      strongest("solar-blade", {
        weather,
        caster: {
          heldItemId,
          chargingMove: { moveId: "solar-blade", targetPosition: FOE_TILE },
          lockedMoveId: "solar-blade",
        },
      });
    expect(damage(Weather.Rain)).toBeLessThan(damage(Weather.None));
    expect(damage(Weather.Rain, HeldItemId.UtilityUmbrella)).toBe(damage(Weather.None));
    expect(damage(Weather.Sandstorm, HeldItemId.UtilityUmbrella)).toBeLessThan(
      damage(Weather.None),
    );
  });
});

describe("Assistance (assist)", () => {
  it("can play every aim offered for the move it draws", () => {
    const build = () =>
      setupMove("assist", {
        foe: { position: { x: 5, y: 5 } },
        ally: { position: { x: 0, y: 5 }, moveIds: ["conversion-2"] },
      }).engine;
    const looking = build();
    looking.prepareCalledMove("caster", "assist");
    for (const targetPosition of looking.legalAimsOf("assist")) {
      const engine = build();
      engine.prepareCalledMove("caster", "assist");
      const { error } = engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "assist",
        targetPosition,
      });
      expect(error).toBeUndefined();
    }
  });

  it("fails and spends the turn when the move it draws has nobody to aim at", () => {
    const { engine, state } = setupMove("assist", {
      foe: { position: { x: 5, y: 5 } },
      ally: { position: { x: 0, y: 5 }, moveIds: ["helping-hand"] },
    });
    expect(engine.prepareCalledMove("caster", "assist")).toEqual({ failed: true });
    expect(engine.legalAimsOf("assist")).toEqual([{ x: 2, y: 2 }]);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "assist",
      targetPosition: { x: 2, y: 2 },
    });
    expect(result.success).toBe(true);
    expect(result.events.map(({ type }) => type)).toContain(BattleEventType.MoveCopyFailed);
    expect(state.pokemon.get("caster")?.pendingCalledMove).toBeUndefined();
  });
});

describe("the forecast of several hits", () => {
  it("follows Armurouillée and Endurance from hit to hit, once they are known", () => {
    const against = (abilityId: string, revealedAbility = true) =>
      strongest("double-kick", { foe: { abilityId, revealedAbility } });
    const plain = against("overgrow");
    expect(against("weak-armor")).toBeGreaterThan(plain);
    expect(against("stamina")).toBeLessThan(plain);
    expect(
      setupMove("double-kick", { foe: { abilityId: "weak-armor" } }).engine.previewMove(
        "caster",
        "double-kick",
        "foe",
      )?.damage?.max,
    ).toBe(plain);
  });

  it("tells Ceinture Force against the only dart of Draco-Flèches it takes", () => {
    const guard = (ally?: Partial<PokemonInstance>) =>
      setupMove("dragon-darts", {
        foe: { heldItemId: HeldItemId.FocusSash },
        ...(ally === undefined ? {} : { ally }),
      }).engine.previewMove("caster", "dragon-darts", "foe", FOE_TILE)?.survivalGuard;
    expect(guard()).toBeNull();
    expect(guard({ playerId: PlayerId.Player2, position: { x: 4, y: 2 } })).toBe(
      SurvivalGuardKind.FocusSash,
    );
  });
});
