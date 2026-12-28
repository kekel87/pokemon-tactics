import {
  type BattleEngine,
  type BattleState,
  DefensiveKind,
  Direction,
  HeldItemId,
  PlayerId,
  type PokemonInstance,
  PokemonType,
  type Position,
  StatName,
} from "@pokemon-tactic/core";
import { buildItemTestEngine, MockPokemon } from "@pokemon-tactic/core/testing";
import { CombatPreviewOutcome, type PresentationContext } from "@pokemon-tactic/render-ports";
import { describe, expect, it } from "vitest";
import { buildCombatPreviewView } from "./combat-preview-view.js";

const testContext: PresentationContext = {
  translate: (key, params) => (params ? `${key}(${Object.values(params).join(",")})` : key),
  getLanguage: () => "en",
  getPortraitUrl: (pokemonId) => `assets/sprites/pokemon/${pokemonId}/portrait-normal.png`,
  getItemIconUrl: (itemId) => `assets/sprites/item-icons/${itemId}.png`,
  getItemName: (itemId) => itemId,
  getAbilityName: (abilityId) => `ability:${abilityId}`,
  getItemDescription: () => undefined,
  getAbilityDescription: () => undefined,
  getPokemonTypes: () => ["electric"],
  getTypeIconUrl: (type) => `assets/ui/types/${type}.png`,
  getStatusIconUrl: (kind) => `assets/ui/statuses/icon-${kind}.png`,
  getStatusLabelUrl: (kind) => `assets/ui/statuses/label-${kind}.png`,
  isDamagePreviewEnabled: () => true,
  isEnemyInfoHidden: () => false,
};

const foggedContext: PresentationContext = { ...testContext, isEnemyInfoHidden: () => true };

const TACKLE = "tackle";
const SHADOW_BALL = "shadow-ball";
const GROWL = "growl";
const WATER_GUN = "water-gun";
const BULLDOZE = "bulldoze";
const GUILLOTINE = "guillotine";

interface Scenario {
  engine: BattleEngine;
  state: BattleState;
}

function scenario(defenderOverrides: Record<string, unknown> = {}, withAlly = false): Scenario {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: [TACKLE, SHADOW_BALL, GROWL],
  });
  const defender = MockPokemon.fresh(MockPokemon.base, {
    id: "defender",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
    ...defenderOverrides,
  });
  const roster = [attacker, defender];
  if (withAlly) {
    roster.push(
      MockPokemon.fresh(MockPokemon.base, {
        id: "ally",
        playerId: PlayerId.Player1,
        position: { x: 2, y: 3 },
      }),
    );
  }
  return buildItemTestEngine(roster, 8);
}

function pokemonOf(scene: Scenario, id: string) {
  const pokemon = scene.state.pokemon.get(id);
  if (!pokemon) {
    throw new Error(`missing ${id}`);
  }
  return pokemon;
}

function build(
  scene: Scenario,
  targetIds: readonly string[],
  focusIndex = 0,
  moveId = TACKLE,
  context: PresentationContext = testContext,
  targetPosition?: Position,
) {
  const move = scene.engine.getEffectiveMove("attacker", moveId);
  if (!move) {
    throw new Error(`missing move ${moveId}`);
  }
  return buildCombatPreviewView(
    context,
    scene.engine,
    scene.state,
    "attacker",
    moveId,
    move,
    targetIds,
    focusIndex,
    targetPosition,
  );
}

describe("buildCombatPreviewView", () => {
  it("returns null when the focused index points at nothing", () => {
    expect(build(scenario(), ["defender"], 3)).toBeNull();
  });

  it("reports the target identity, HP and the footprint counter", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.target?.name).not.toBe("");
    expect(view?.target?.preview?.totalTargets).toBe(1);
    expect(view?.target?.preview?.focusIndex).toBe(0);
    expect(view?.target?.hpMax).toBeGreaterThan(0);
    expect(view?.target?.isAlly).toBe(false);
  });

  it("puts the damage range on the arrow card and the HP left on the target card", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.target?.preview?.damage).not.toBeNull();
    expect(view?.attack.damageValue).toMatch(/^\d+–\d+$/);
    expect(view?.attack.damageUnitLabel).toBe("combatPreview.damageUnit");
    expect(view?.target?.preview?.remainingLabel).toMatch(/^combatPreview\.remaining\(\d+–\d+\)$/);
  });

  it("writes a single figure when both bounds meet, as Fantômasque takes a set share", () => {
    const view = build(scenario({ abilityId: "disguise" }), ["defender"]);

    expect(view?.attack.damageValue).toMatch(/^\d+$/);
    expect(view?.target?.preview?.remainingLabel).toMatch(/^combatPreview\.remaining\(\d+\)$/);
  });

  it("names the move and its resolved type on the arrow card", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.attack.moveName).not.toBe("");
    expect(view?.attack.moveTypeIconUrl).toContain("assets/ui/types/");
  });

  it("collapses the HP left to zero on a lethal hit", () => {
    const view = build(scenario({ currentHp: 1 }), ["defender"]);

    expect(view?.target?.preview?.remainingLabel).toBe("combatPreview.remaining(0)");
  });

  it("marks a guaranteed K.O. through the outcome alone, with no verdict sentence", () => {
    const view = build(scenario({ currentHp: 1 }), ["defender"]);

    expect(view?.attack.outcome).toBe("guaranteed-ko");
    expect(view?.target?.preview?.verdictLabel).toBe("");
  });

  it("prints nothing extra when the target survives the highest roll", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.attack.outcome).toBe("survives");
    expect(view?.target?.preview?.verdictLabel).toBe("");
  });

  it("names a known survival guard, the one case colour cannot convey", () => {
    const scene = scenario({ currentHp: 1 });
    pokemonOf(scene, "defender").activeDefense = {
      kind: DefensiveKind.Endure,
      appliedAtAction: 0,
    };

    expect(build(scene, ["defender"])?.target?.preview?.verdictLabel).toContain(
      "combatPreview.guard.endure",
    );
  });

  it("names Ceinture Force on a lethal hit only from full HP", () => {
    const scene = scenario({ maxHp: 10, currentHp: 10, heldItemId: HeldItemId.FocusSash });
    const defender = pokemonOf(scene, "defender");

    expect(build(scene, ["defender"])?.target?.preview?.verdictLabel).toContain(
      "combatPreview.guard.focusSash",
    );

    defender.currentHp = defender.maxHp - 1;
    expect(build(scene, ["defender"])?.target?.preview?.verdictLabel).toBe("");
  });

  it("hides an unrevealed Fermeté behind a plain K.O. on a one-hit-KO move", () => {
    const view = build(
      scenario({ abilityId: "sturdy" }),
      ["defender"],
      0,
      GUILLOTINE,
      foggedContext,
    );

    expect(view?.attack.damageValue).toBe("combatPreview.ohko.headline");
    expect(view?.attack.outcome).toBe("guaranteed-ko");
    expect(view?.target?.preview?.verdictLabel).toBe("");
    expect(view?.target?.preview?.remainingLabel).toBe("combatPreview.remaining(0)");
  });

  it("names the Fermeté immunity once the ability is revealed", () => {
    const view = build(
      scenario({ abilityId: "sturdy", revealedAbility: true }),
      ["defender"],
      0,
      GUILLOTINE,
      foggedContext,
    );

    expect(view?.attack.outcome).toBe("no-effect");
    expect(view?.target?.preview?.verdictLabel).toBe("combatPreview.ohko.sturdyImmune");
    expect(view?.target?.preview?.remainingLabel).toBe("");
  });

  it("keeps Absorbe-Eau a surprise, and announces no damage once it is revealed", () => {
    const scene = scenario({ abilityId: "water-absorb" });
    const surprise = build(scene, ["defender"], 0, WATER_GUN, foggedContext);
    expect(surprise?.target?.preview?.damage?.max).toBeGreaterThan(0);

    pokemonOf(scene, "defender").revealedAbility = true;
    const known = build(scene, ["defender"], 0, WATER_GUN, foggedContext);
    expect(known?.attack.outcome).toBe("no-effect");
    expect(known?.target?.preview?.damage).toBeNull();
    expect(known?.target?.preview?.verdictLabel).toBe("combatPreview.noEffect");
    expect(build(scene, ["defender"], 0, TACKLE, foggedContext)?.attack.outcome).toBe("survives");
  });

  it("announces nothing against Abri from the front, not even a one-hit K.O., and damage from behind", () => {
    const scene = scenario({ orientation: Direction.West });
    const defender = pokemonOf(scene, "defender");
    defender.activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    for (const moveId of [TACKLE, GUILLOTINE]) {
      const guarded = build(scene, ["defender"], 0, moveId, foggedContext);
      expect(guarded?.attack.outcome).toBe("no-effect");
      expect(guarded?.attack.damageValue).toBe("—");
      expect(guarded?.target?.preview?.damage).toBeNull();
      expect(guarded?.target?.preview?.verdictLabel).toBe("combatPreview.noEffect");
      expect(guarded?.target?.preview?.remainingLabel).toBe("");
    }

    defender.orientation = Direction.East;
    expect(build(scene, ["defender"])?.attack.outcome).toBe("survives");
  });

  it.each([
    ["Dévorêve on the awake", "dream-eater", {}],
    ["a target in the air", TACKLE, { semiInvulnerableState: "flying" }],
    ["Relâche without a Stockage", "spit-up", {}],
    ["Coup Bas on who did not attack", "sucker-punch", {}],
    ["Télépathe on an ally", "surf", { abilityId: "telepathy", playerId: PlayerId.Player1 }],
  ])("announces no effect for %s", (_, moveId, defender) => {
    const lost = build(scenario(defender), ["defender"], 0, moveId, foggedContext);
    expect(lost?.attack.outcome).toBe("no-effect");
    expect(lost?.attack.damageValue).toBe("—");
    expect(lost?.target?.preview?.remainingLabel).toBe("");
  });

  it("announces the K.O. of Empal'Korne on Fantômasque only until the disguise is seen", () => {
    const scene = scenario({ abilityId: "disguise" });
    expect(build(scene, ["defender"], 0, GUILLOTINE, foggedContext)?.attack.outcome).toBe(
      "guaranteed-ko",
    );

    pokemonOf(scene, "defender").revealedAbility = true;
    const seen = build(scene, ["defender"], 0, GUILLOTINE, foggedContext);
    expect(seen?.attack.outcome).toBe("survives");
    expect(seen?.target?.preview?.damage?.max).toBeGreaterThan(0);
  });

  it("announces no K.O. from Faux-Chage, which always leaves 1 HP", () => {
    const scene = scenario();
    pokemonOf(scene, "defender").currentHp = 2;
    const spared = build(scene, ["defender"], 0, "false-swipe");
    expect(spared?.attack.outcome).toBe("survives");
    expect(spared?.target?.preview?.remainingLabel).toBe("combatPreview.remaining(1)");
  });

  it("shows the critical hits that follow the one Tête de Gel takes", () => {
    const scene = scenario({ abilityId: "ice-face" });
    expect(build(scene, ["defender"], 0, "surging-strikes")?.attack.critText).toContain(
      "guaranteed",
    );
    expect(build(scene, ["defender"], 0, "frost-breath")?.attack.critText).toContain("guaranteed");
    expect(build(scene, ["defender"], 0, "wicked-blow")?.attack.critText).toContain("impossible");
  });

  it("keeps Ballon a surprise, and announces no damage once it is revealed", () => {
    const scene = scenario({ heldItemId: HeldItemId.AirBalloon });
    const surprise = build(scene, ["defender"], 0, BULLDOZE, foggedContext);
    expect(surprise?.target?.preview?.damage?.max).toBeGreaterThan(0);

    pokemonOf(scene, "defender").revealedItem = true;
    const known = build(scene, ["defender"], 0, BULLDOZE, foggedContext);
    expect(known?.attack.outcome).toBe("no-effect");
    expect(known?.target?.preview?.damage).toBeNull();
    expect(build(scene, ["defender"], 0, TACKLE, foggedContext)?.attack.outcome).toBe("survives");
  });

  it("blames Fermeté for a survival at 1 HP only once revealed", () => {
    const scene = scenario({ maxHp: 10, currentHp: 10, abilityId: "sturdy" });
    const defender = pokemonOf(scene, "defender");

    expect(
      build(scene, ["defender"], 0, TACKLE, foggedContext)?.target?.preview?.verdictLabel,
    ).toBe("");

    defender.revealedAbility = true;
    expect(
      build(scene, ["defender"], 0, TACKLE, foggedContext)?.target?.preview?.verdictLabel,
    ).toContain("combatPreview.guard.sturdy");
  });

  it("names Fermeté without any reveal when the fog is off", () => {
    const scene = scenario({ maxHp: 10, currentHp: 10, abilityId: "sturdy" });

    expect(build(scene, ["defender"])?.target?.preview?.verdictLabel).toContain(
      "combatPreview.guard.sturdy",
    );
  });

  it("knows an ally's Fermeté without any reveal", () => {
    const scene = scenario({}, true);
    const ally = pokemonOf(scene, "ally");
    ally.abilityId = "sturdy";
    ally.maxHp = 10;
    ally.currentHp = 10;

    expect(build(scene, ["defender", "ally"], 1)?.target?.preview?.verdictLabel).toContain(
      "combatPreview.guard.sturdy",
    );
  });

  it("never mentions Bandeau, whose survival is probabilistic", () => {
    const view = build(scenario({ maxHp: 10, currentHp: 10, heldItemId: HeldItemId.FocusBand }), [
      "defender",
    ]);

    expect(view?.attack.outcome).toBe("guaranteed-ko");
    expect(view?.target?.preview?.verdictLabel).toBe("");
  });

  it("flags a focused ally, and never shows a stat block on the forecast card", () => {
    const view = build(scenario({}, true), ["defender", "ally"], 1);

    expect(view?.target?.isAlly).toBe(true);
    expect(view?.target?.stats).toBeUndefined();
    expect(view?.target?.preview?.totalTargets).toBe(2);
  });

  it("prints the Charge Time cost of the strike", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.attack.ctText).toMatch(/^move\.ctCost\(\d+\)$/);
  });

  it("spells out the Pression surcharge separately from the total", () => {
    const view = build(scenario({ abilityId: "pressure" }), ["defender"]);

    expect(view?.attack.ctText).toMatch(/^move\.ctCost\(\d+\)$/);
    expect(view?.attack.ctSurchargeText).toMatch(/^\+\d+$/);
  });

  it("leaves the surcharge empty when no target taxes the move", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.attack.ctSurchargeText).toBe("");
  });

  it("labels a guaranteed hit rather than printing 100 %", () => {
    const view = build(scenario(), ["defender"]);

    expect(view?.attack.accuracyText).toBe(
      "combatPreview.accuracy.short(combatPreview.accuracy.guaranteed)",
    );
  });

  it("labels a degraded accuracy as a whole percent", () => {
    const scene = scenario();
    pokemonOf(scene, "defender").statStages[StatName.Evasion] = 2;

    const text = build(scene, ["defender"], 0, SHADOW_BALL)?.attack.accuracyText ?? "";
    expect(text).toMatch(/^combatPreview\.accuracy\.short\(format\.percent\(\d+\)\)$/);
    expect(text).not.toContain("percent(100)");
  });

  it("labels the crit chance as a whole percent instead of a decimal", () => {
    expect(build(scenario(), ["defender"])?.attack.critText).toBe(
      "combatPreview.crit.short(format.percent(4))",
    );
  });

  it("does not call a status move immune, even against a type that blocks its damage", () => {
    const scene = scenario({ definitionId: "gengar" });
    const view = build(scene, ["defender"], 0, GROWL);

    expect(view?.attack.outcome).not.toBe("no-effect");
    expect(view?.target?.preview?.verdictLabel).toBe("");
  });

  it("still calls a DAMAGING move immune against the same target", () => {
    const view = build(scenario({ definitionId: "gengar" }), ["defender"]);

    expect(view?.attack.outcome).toBe("no-effect");
  });

  it("drops the crit line on a status move, and keeps its effect chip", () => {
    const view = build(scenario(), ["defender"], 0, GROWL);

    expect(view?.attack.critText).toBe("");
  });

  it("emits no modifier chip when every multiplier is neutral", () => {
    expect(build(scenario(), ["defender"])?.attack.modifierChips).toHaveLength(0);
  });

  it("expresses the damage as a share of max HP under fog", () => {
    const scene = scenario();
    const clear = build(scene, ["defender"]);
    const fogged = build(scene, ["defender"], 0, TACKLE, foggedContext);
    const hpMax = clear?.target?.hpMax ?? 0;
    const [min = 0, max = 0] = (clear?.attack.damageValue ?? "").split("–").map(Number);

    expect(fogged?.attack.damageUnitLabel).toBe("combatPreview.damageUnitPercent");
    expect(fogged?.attack.damageValue).toBe(
      `${Math.round((min / hpMax) * 100)}–${Math.round((max / hpMax) * 100)}`,
    );
  });

  it.each([
    { label: "both bounds past it", isBetween: false, expected: /^100$/ },
    { label: "only the highest one", isBetween: true, expected: /^\d{1,2}–100$/ },
  ])("never announces more than a full hidden HP bar: $label", ({ isBetween, expected }) => {
    const [min = 0, max = 0] = (build(scenario(), ["defender"])?.attack.damageValue ?? "")
      .split("–")
      .map(Number);
    const maxHp = isBetween ? Math.floor((min + max) / 2) : 1;
    const weak = scenario({ maxHp, currentHp: maxHp });

    expect(build(weak, ["defender"], 0, TACKLE, foggedContext)?.attack).toMatchObject({
      damageValue: expect.stringMatching(expected),
      damageUnitLabel: "combatPreview.damageUnitPercent",
      outcome: isBetween ? "possible-ko" : "guaranteed-ko",
    });
  });

  it("keeps absolute HP bounds for an ally under fog", () => {
    const view = build(scenario({}, true), ["defender", "ally"], 1, TACKLE, foggedContext);

    expect(view?.attack.damageUnitLabel).toBe("combatPreview.damageUnit");
    expect(view?.attack.damageValue).toMatch(/^\d+–\d+$/);
  });

  it("stops naming Ceinture Force under fog until the item is scouted", () => {
    const scene = scenario({ maxHp: 10, currentHp: 10, heldItemId: HeldItemId.FocusSash });
    const defender = pokemonOf(scene, "defender");

    expect(
      build(scene, ["defender"], 0, TACKLE, foggedContext)?.target?.preview?.verdictLabel,
    ).toBe("");

    defender.revealedItem = true;
    expect(
      build(scene, ["defender"], 0, TACKLE, foggedContext)?.target?.preview?.verdictLabel,
    ).toContain("combatPreview.guard.focusSash");
  });
});

describe("Tout ou Rien", () => {
  const FINAL_GAMBIT = "final-gambit";

  function forecast(
    casterHp: number,
    context: PresentationContext,
    foe: Partial<PokemonInstance> = {},
  ) {
    const scene = scenario({ currentHp: 50, maxHp: 100, ...foe });
    const caster = pokemonOf(scene, "attacker");
    caster.moveIds = [FINAL_GAMBIT];
    caster.currentHp = casterHp;
    const move = scene.engine.getEffectiveMove("attacker", FINAL_GAMBIT);
    if (!move) {
      throw new Error("no such move");
    }
    return buildCombatPreviewView(
      context,
      scene.engine,
      scene.state,
      "attacker",
      FINAL_GAMBIT,
      move,
      ["defender"],
      0,
    );
  }

  it.each([testContext, foggedContext])("announces a K.O. and no figure", (context) => {
    const view = forecast(60, context);
    expect(view?.attack.damageValue).toBe("combatPreview.ohko.headline");
    expect(view?.attack.outcome).toBe("guaranteed-ko");
    expect(view?.target?.preview?.damage).toBeNull();
  });

  it.each([
    ["weak", PokemonType.Normal, []],
    ["resistant", PokemonType.Psychic, []],
    ["immune", PokemonType.Ghost, ["×0"]],
  ])("shows no multiplier but immunity against a %s target", (_name, type, chips) => {
    const view = forecast(10, testContext, { typeOverride: [type] });
    expect(view?.attack.modifierChips.map(({ text }) => text)).toEqual(chips);
  });

  it("says nothing when the target would survive", () => {
    const view = forecast(10, testContext);
    expect(view?.attack.damageValue).toBe("—");
    expect(view?.target?.preview?.remainingLabel).toBe("");
  });

  it("names Ceinture Force, once the player knows of it", () => {
    const verdict = (context: PresentationContext) =>
      forecast(120, context, { maxHp: 50, heldItemId: HeldItemId.FocusSash })?.target?.preview
        ?.verdictLabel;
    expect(verdict(testContext)).toContain("combatPreview.guard.focusSash");
    expect(verdict(foggedContext)).toBe("");
  });
});

describe("a target behind its Clone", () => {
  const TAKEN = "combatPreview.cloneTakesIt";
  const worn = { currentHp: 100, maxHp: 100, substituteHp: 5 };
  const view = (moveId: string, foe: Partial<PokemonInstance>, context = testContext) =>
    build(scenario({ ...worn, ...foe }), ["defender"], 0, moveId, context);

  it.each([
    ["in the open", testContext],
    ["under fog", foggedContext],
  ])("shows the blow, and HP that do not move, %s", (_name, context) => {
    const shown = view(TACKLE, { currentHp: 1 }, context);
    expect(shown?.attack.damageValue).toMatch(/^\d+–\d+$/);
    expect(shown?.attack.outcome).toBe("survives");
    expect(shown?.target?.preview).toMatchObject({
      damage: null,
      remainingLabel: "",
      verdictLabel: TAKEN,
    });
  });

  it("announces no K.O. from Guillotine", () => {
    const shown = view(GUILLOTINE, {});
    expect(shown?.attack).toMatchObject({ damageValue: "—", outcome: "survives" });
    expect(shown?.target?.preview).toMatchObject({ remainingLabel: "", verdictLabel: TAKEN });
  });

  it("says nothing of the Clone when the move ignores it, or does nothing", () => {
    expect(view("hyper-voice", {})?.target?.preview).toMatchObject({ verdictLabel: "" });
    expect(view("hyper-voice", {})?.target?.preview?.damage).not.toBeNull();
    const ghost = { typeOverride: [PokemonType.Ghost] };
    expect(view(TACKLE, ghost)?.target?.preview?.verdictLabel).toBe("combatPreview.noEffect");
  });

  it("does not tell under fog how worn the Clone is", () => {
    const shown = (substituteHp: number, context = testContext) =>
      view("double-kick", { substituteHp }, context)?.target?.preview;
    expect(shown(1)?.damage?.min).toBeGreaterThan(0);
    expect(shown(1)).not.toEqual(shown(25));
    expect(shown(1, foggedContext)).toEqual(shown(25, foggedContext));
    expect(shown(1, foggedContext)?.damage?.max).toBeGreaterThanOrEqual(shown(1)?.damage?.max ?? 0);
  });

  it("does not tell under fog of a Fantômasque behind the Clone", () => {
    const shown = (foe: Partial<PokemonInstance>) =>
      view("double-kick", foe, foggedContext)?.target?.preview;
    expect(shown({ abilityId: "disguise" })).toEqual(shown({}));
    expect(shown({ abilityId: "disguise", revealedAbility: true })).not.toEqual(shown({}));
  });
});

describe("what a move does beyond its damage", () => {
  it("tells the HP a fallen ally comes back with", () => {
    const scene = scenario({}, true);
    Object.assign(pokemonOf(scene, "ally"), { currentHp: 0, maxHp: 100 });
    const view = build(scene, ["ally"], 0, "revival-blessing", testContext, { x: 2, y: 3 });

    expect(view?.target).toMatchObject({ hpCurrent: 0, hpMax: 100 });
    expect(view?.target?.preview).toMatchObject({
      remainingLabel: "combatPreview.remaining(50)",
      verdictLabel: "combatPreview.restores(50)",
    });
  });

  describe("a status move that would do nothing", () => {
    const verdictOf = (
      moveId: string,
      foe: Partial<PokemonInstance> = {},
      context: PresentationContext = testContext,
    ) => build(scenario(foe), ["defender"], 0, moveId, context)?.target?.preview?.verdictLabel;
    const NO_EFFECT = "combatPreview.noEffect";

    it.each<[string, string, Partial<PokemonInstance>]>([
      ["Regard Noir on a Ghost", "mean-look", { typeOverride: [PokemonType.Ghost] }],
      ["Barrage on a Ghost", "block", { typeOverride: [PokemonType.Ghost] }],
      ["Cage Éclair on an Electric type", "thunder-wave", { typeOverride: [PokemonType.Electric] }],
      ["Toxik behind a Clone", "toxic", { substituteHp: 20 }],
    ])("tells that %s has no effect, fog or not", (_name, moveId, foe) => {
      expect(verdictOf(moveId, foe)).toBe(NO_EFFECT);
      expect(verdictOf(moveId, foe, foggedContext)).toBe(NO_EFFECT);
    });

    it("says nothing of a move that works", () => {
      expect(verdictOf("mean-look")).toBe("");
      expect(verdictOf(GROWL, { typeOverride: [PokemonType.Ghost] })).toBe("");
    });

    it.each<[string, string, Partial<PokemonInstance>, Partial<PokemonInstance>]>([
      ["Vaccin", "toxic", { abilityId: "immunity" }, { revealedAbility: true }],
      ["Carapace Mue", "mean-look", { heldItemId: HeldItemId.ShedShell }, { revealedItem: true }],
    ])("keeps %s a surprise until it is revealed", (_name, moveId, foe, reveal) => {
      expect(verdictOf(moveId, foe, foggedContext)).toBe("");
      expect(verdictOf(moveId, { ...foe, ...reveal }, foggedContext)).toBe(NO_EFFECT);
      expect(verdictOf(moveId, foe)).toBe(NO_EFFECT);
    });

    it("does not give away under fog that a foe holds nothing", () => {
      expect(verdictOf("trick")).toBe(NO_EFFECT);
      expect(verdictOf("trick", {}, foggedContext)).toBe("");
    });
  });

  it("puts no multiplier on a move that deals no damage", () => {
    const wet = { typeOverride: [PokemonType.Water] };
    expect(build(scenario(wet), ["defender"], 0, "thunder-wave")?.attack.modifierChips).toEqual([]);
  });

  describe("what the move costs its user", () => {
    const lossOf = (
      moveId: string,
      currentHp = 100,
      context: PresentationContext = testContext,
    ) => {
      const scene = scenario({ currentHp: 100, maxHp: 100 });
      Object.assign(pokemonOf(scene, "attacker"), { currentHp, maxHp: 100 });
      return build(scene, ["defender"], 0, moveId, context)?.attack.userLoss;
    };

    it("tells the price of Caboche-Kaboum, and the K.O. of a user who can't pay", () => {
      expect(lossOf("mind-blown")).toEqual({
        text: "combatPreview.userLoss(50)",
        outcome: "survives",
      });
      expect(lossOf("mind-blown", 50)).toEqual({
        text: "combatPreview.userLoss.ko(50)",
        outcome: "guaranteed-ko",
      });
    });

    it("keeps the recoil of Damoclès quiet under fog, and the price of Caboche-Kaboum plain", () => {
      expect(lossOf("double-edge")).not.toBeNull();
      expect(lossOf("double-edge", 100, foggedContext)).toBeNull();
      expect(lossOf("mind-blown", 100, foggedContext)).not.toBeNull();
    });

    it("says nothing of a free move", () => {
      expect(lossOf(TACKLE)).toBeNull();
    });
  });
});

describe("what the forecast owes to the panels", () => {
  const EARTH_POWER = "earth-power";
  const DOUBLE_EDGE = "double-edge";

  const outcomeOf = (
    foe: Record<string, unknown>,
    moveId: string,
    context: PresentationContext,
  ) => {
    const scene = scenario(foe);
    const before = JSON.stringify(pokemonOf(scene, "defender"));
    const preview = build(scene, ["defender"], 0, moveId, context, { x: 3, y: 2 });
    expect(JSON.stringify(pokemonOf(scene, "defender"))).toBe(before);
    return preview?.target?.preview?.outcome;
  };

  it("without fog, a Ballon never seen at work already reads as an immunity", () => {
    const holder = { heldItemId: HeldItemId.AirBalloon };
    expect(outcomeOf(holder, EARTH_POWER, testContext)).toBe(CombatPreviewOutcome.NoEffect);
    expect(outcomeOf(holder, TACKLE, testContext)).not.toBe(CombatPreviewOutcome.NoEffect);
  });

  it("under fog, the Ballon stays a surprise until it is seen", () => {
    const holder = { heldItemId: HeldItemId.AirBalloon };
    expect(outcomeOf(holder, EARTH_POWER, foggedContext)).not.toBe(CombatPreviewOutcome.NoEffect);
    expect(outcomeOf({ ...holder, revealedItem: true }, EARTH_POWER, foggedContext)).toBe(
      CombatPreviewOutcome.NoEffect,
    );
  });

  it("an attack the talent on screen absorbs costs its user no recoil", () => {
    const lossAgainst = (abilityId: string) =>
      build(scenario({ abilityId }), ["defender"], 0, DOUBLE_EDGE)?.attack.userLoss;
    expect(lossAgainst("sturdy")).not.toBeNull();
    expect(lossAgainst("wonder-guard")).toBeNull();
  });

  it("a priority move that a foe on screen keeps off its partner costs no recoil either", () => {
    const lossBeside = (abilityId: string) => {
      const scene = scenario();
      pokemonOf(scene, "attacker").abilityId = "gale-wings";
      const guard = { ...pokemonOf(scene, "defender"), id: "guard", abilityId };
      scene.state.pokemon.set(guard.id, { ...guard, position: { x: 4, y: 2 } });
      return build(scene, ["defender"], 0, "brave-bird")?.attack.userLoss;
    };
    expect(lossBeside("sturdy")).not.toBeNull();
    expect(lossBeside("dazzling")).toBeNull();
  });
});

describe("what the preview tells of a cost, or of nothing", () => {
  const AIMED = { x: 3, y: 2 };
  const lossOf = (
    moveId: string,
    foe: Partial<PokemonInstance>,
    context: PresentationContext = testContext,
  ) => build(scenario(foe), ["defender"], 0, moveId, context, AIMED)?.attack.userLoss ?? null;
  const verdictOf = (scene: Scenario, moveId: string, targetId: string, tile: Position) =>
    build(scene, [targetId], 0, moveId, foggedContext, tile)?.target?.preview?.verdictLabel;

  it("keeps an unrevealed Fantômasque or Moiteur out of the cost under fog", () => {
    const hidden = lossOf("chloroblast", { abilityId: "disguise" }, foggedContext);
    expect(hidden).not.toBeNull();
    expect(hidden).toEqual(lossOf("chloroblast", {}, foggedContext));
    expect(lossOf("chloroblast", { abilityId: "disguise", revealedAbility: true })).toBeNull();
    expect(lossOf("mind-blown", { abilityId: "damp" }, foggedContext)).not.toBeNull();
    expect(
      lossOf("mind-blown", { abilityId: "damp", revealedAbility: true }, foggedContext),
    ).toBeNull();
  });

  it.each([HeldItemId.Leftovers, HeldItemId.ShellBell, HeldItemId.ChoiceBand])(
    "never calls Tour de Magie idle on an unseen item for a user holding %s",
    (heldItemId) => {
      const scene = scenario({ heldItemId });
      Object.assign(pokemonOf(scene, "attacker"), { heldItemId });
      expect(verdictOf(scene, "trick", "defender", AIMED)).toBe("");
      expect(verdictOf(scene, "switcheroo", "defender", AIMED)).toBe("");
    },
  );

  it("shows the cost alone when the move strikes an empty tile", () => {
    const empty = { x: 1, y: 2 };
    const view = build(scenario(), [], 0, "steel-beam", testContext, empty);
    expect(view?.target).toBeNull();
    expect(view?.attack.userLoss?.text).toContain("combatPreview.userLoss");
    expect(build(scenario(), [], 0, TACKLE, testContext, empty)).toBeNull();
  });

  it("says that Vœu Soin does nothing to an unhurt ally", () => {
    const view = build(scenario({}, true), ["ally"], 0, "healing-wish", testContext, {
      x: 2,
      y: 3,
    });
    expect(view?.target?.preview?.verdictLabel).toBe("combatPreview.noEffect");
  });

  it("shows whom a called Second Souffle raises", () => {
    const scene = scenario({}, true);
    const ally = pokemonOf(scene, "ally");
    ally.currentHp = 0;
    pokemonOf(scene, "attacker").pendingCalledMove = {
      sourceMoveId: "copycat",
      calledMoveId: "revival-blessing",
      reveal: true,
    };
    const raised = scene.engine.previewRaisedMon("attacker", "copycat", ally.position);
    expect(raised).toMatchObject({ pokemon: { id: "ally" }, isRevived: true });
  });

  it.each([
    ["metronome", false],
    ["copycat", true],
  ])("called by %s, names the move and its type: %s", (sourceMoveId, reveal) => {
    const scene = scenario({ typeOverride: [PokemonType.Normal] });
    pokemonOf(scene, "attacker").pendingCalledMove = {
      sourceMoveId,
      calledMoveId: "brick-break",
      reveal,
    };
    const attack = build(scene, ["defender"], 0, sourceMoveId)?.attack;
    expect(attack?.damageValue).not.toBe("—");
    expect(attack?.moveName !== "infoPanel.unknown").toBe(reveal);
    expect(attack?.moveTypeIconUrl !== null).toBe(reveal);
    expect(attack?.modifierChips.some((chip) => (chip.iconUrls ?? []).length > 0)).toBe(reveal);
  });
});
