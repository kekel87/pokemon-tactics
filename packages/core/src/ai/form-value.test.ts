import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { battleFormMon, battleFormTraits, CASTER_TILE, FOE_TILE, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { foeFormWorth, healedFormWorth, ownFormWorth } from "./form-value";

type Mon = Partial<PokemonInstance>;

const registry = new Map(loadData().moves.map((move) => [move.id, move]));

function board(moveId: string, caster: Mon, foe: Mon) {
  const { engine, state } = setupMove(moveId, { caster, foe });
  const user = state.pokemon.get("caster");
  const target = state.pokemon.get("foe");
  const move = registry.get(moveId);
  if (!user || !target || !move) {
    throw new Error("incomplete board");
  }
  const readerWith = (capabilities = HARD_PROFILE.capabilities) => ({
    foes: [target],
    bystanders: [target],
    moveRegistry: registry,
    engine,
    capabilities,
  });
  return { engine, state, user, target, move, readerWith };
}

function score(moveId: string, caster: Mon, foe: Mon, at: Position = FOE_TILE): number {
  const { engine, state } = board(moveId, caster, foe);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: at },
    state,
    registry,
    engine,
    HARD_PROFILE,
  );
}

const attacker: Mon = { moveIds: ["tackle"] };

describe("the worth of its own forms", () => {
  const own = (moveId: string, caster: Mon, foe: Mon = attacker) => {
    const { user, move, readerWith } = board(moveId, caster, foe);
    return ownFormWorth(user, move, readerWith());
  };

  it("Eau Revoir is worth more than its damage until Superdofin is a hero", () => {
    const moveIds = ["flip-turn", "close-combat"];
    expect(own("flip-turn", battleFormTraits("palafin", { moveIds }))).toBeGreaterThan(0.05);
    expect(own("flip-turn", battleFormTraits("palafin", { form: "palafin-hero", moveIds }))).toBe(
      0,
    );
  });

  it("Bouclier Royal is worth more to an Exagide with its blade out", () => {
    const shield = (form: string) =>
      score(
        "kings-shield",
        battleFormTraits("aegislash", { form, moveIds: ["kings-shield"] }),
        { moveIds: ["shadow-ball"] },
        CASTER_TILE,
      );
    expect(shield("aegislash-blade")).toBeGreaterThan(shield("aegislash"));
    expect(shield("aegislash")).toBeGreaterThan(0);
  });

  it("an Exagide thinks twice before it draws in front of a blow only its shield stops", () => {
    const strike = (currentHp: number) =>
      own("iron-head", battleFormTraits("aegislash", { currentHp }), { moveIds: ["shadow-ball"] });
    expect(strike(135)).toBe(0);
    expect(strike(40)).toBeLessThan(0);
  });

  it("Chant Antique counts the form that suits the other moves", () => {
    const moveIds = ["relic-song", "close-combat"];
    expect(own("relic-song", battleFormTraits("meloetta", { moveIds }))).toBeGreaterThan(
      own("relic-song", battleFormTraits("meloetta", { form: "meloetta-pirouette", moveIds })),
    );
  });

  it("a heal that gathers the school of Froussardine is worth more than its HP", () => {
    const solo = battleFormTraits("wishiwashi", { currentHp: 10, moveIds: ["surf"] });
    const { user, readerWith } = board("recover", solo, attacker);
    expect(user.definitionId).toBe("wishiwashi");
    expect(healedFormWorth(user, 60, readerWith())).toBeGreaterThan(0);
    expect(healedFormWorth(user, 5, readerWith())).toBe(0);
  });
});

describe("the worth of what a hit does to the form of a foe", () => {
  const against = (foe: Mon, moveId = "swift", capabilities = HARD_PROFILE.capabilities) => {
    const { user, target, move, readerWith } = board(moveId, { moveIds: [moveId] }, foe);
    const before = JSON.stringify([user, target]);
    const worth = foeFormWorth(user, target, move, readerWith(capabilities));
    expect(JSON.stringify([user, target])).toBe(before);
    return worth;
  };

  it("scattering a school is worth it, unless it is left whole", () => {
    const school = (currentHp: number) =>
      battleFormTraits("wishiwashi", { form: "wishiwashi-school", currentHp, moveIds: ["surf"] });
    expect(against(school(35))).toBeGreaterThan(0);
    expect(against(school(105))).toBe(0);
  });

  it("leaving Zygarde just under half its HP is not, once its talent is known", () => {
    const zygarde = (revealedAbility: boolean) => {
      const traits = battleFormTraits("zygarde", {
        abilityId: "power-construct",
        moveIds: ["earthquake"],
        revealedAbility,
      });
      return { ...traits, currentHp: Math.floor((traits.maxHp ?? 0) / 2) + 2 };
    };
    expect(against(zygarde(true))).toBeLessThan(0);
    expect(against(zygarde(false), "swift", MEDIUM_PROFILE.capabilities)).toBe(0);
  });

  it("breaking a known shell is worth something, less so with a blow that would have hit hard", () => {
    const eiscue = battleFormTraits("eiscue");
    const frail = { ...eiscue, maxHp: 60, currentHp: 60 };
    expect(against(eiscue, "quick-attack")).toBeGreaterThan(0);
    expect(against(eiscue, "close-combat")).toBeGreaterThan(against(frail, "close-combat"));
    expect(against(eiscue, "swift")).toBe(0);
    expect(against(eiscue, "quick-attack", MEDIUM_PROFILE.capabilities)).toBe(0);
  });

  it("a blow spent on a shell is weighed against the defences of the bare head", () => {
    const eiscue = battleFormTraits("eiscue", { maxHp: 60, currentHp: 60 });
    const { engine, state, user, target, move, readerWith } = board(
      "close-combat",
      { moveIds: ["close-combat"] },
      eiscue,
    );
    const worth = foeFormWorth(user, target, move, readerWith());
    state.pokemon.set(
      "foe",
      battleFormMon("eiscue", {
        id: "foe",
        position: target.position,
        orientation: target.orientation,
        playerId: target.playerId,
        form: "eiscue-noice",
        iceFaceBroken: true,
        maxHp: 60,
        currentHp: 60,
      }),
    );
    const spent = engine.estimateDamage("caster", "close-combat", "foe")?.likely ?? 0;
    expect(spent).toBeGreaterThan(0);
    expect(worth).toBeCloseTo(Math.min(0.15 * Math.max(0, 1 - spent / 60), (0.4 * spent) / 60));
  });

  it("Meloetta alone finds something in Chant Antique", () => {
    const { user, move, readerWith } = board("relic-song", battleFormTraits("aegislash"), attacker);
    expect(ownFormWorth(user, move, readerWith())).toBe(0);
  });

  it("a full beak makes the hit dearer", () => {
    const hit = (form: string) =>
      score("swift", attacker, battleFormTraits("cramorant", { form, moveIds: ["surf"] }));
    expect(hit("cramorant-gulping")).toBeLessThan(hit("cramorant"));
  });

  it("no status is wasted on the shell of Météno", () => {
    const paralyse = (form: string, currentHp: number) =>
      score(
        "thunder-wave",
        {},
        battleFormTraits("minior", { form, currentHp, revealedAbility: true }),
      );
    expect(paralyse("minior-meteor", 120)).toBeLessThanOrEqual(0);
    expect(paralyse("minior", 40)).toBeGreaterThan(0);
  });
});

describe("the snow", () => {
  it("is worth calling for a Bekaglaçon without its head", () => {
    const snow = (caster: Mon) => score("snowscape", caster, attacker, CASTER_TILE);
    expect(
      snow(battleFormTraits("eiscue", { form: "eiscue-noice", iceFaceBroken: true })),
    ).toBeGreaterThan(snow(battleFormTraits("eiscue")));
  });
});
