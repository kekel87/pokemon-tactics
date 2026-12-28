import {
  BallOutcome,
  type BattleEvent,
  BattleEventType,
  DefensiveKind,
  Direction,
  EntryHazardKind,
  StatName,
  StatusType,
  TerrainType,
} from "@pokemon-tactic/core";
import {
  BattleLogColors,
  type BattleLogContext,
  type BattleLogEntry,
  formatBattleEvent,
} from "@pokemon-tactic/ui-dom";
import { describe, expect, it } from "vitest";
import { translateIn } from ".";
import { Language, type TranslationKey } from "./types";

const frContext: BattleLogContext = {
  getPokemonName: (id) => (id === "pika" ? "Pikachu" : id === "bulba" ? "Bulbizarre" : id),
  getMoveName: (id) => (id === "thunderbolt" ? "Tonnerre" : id),
  getAbilityName: () => null,
  getItemName: () => null,
  language: Language.French,
  translate: (key, params) => translateIn(Language.French, key as TranslationKey, params),
};

const enContext: BattleLogContext = {
  ...frContext,
  getPokemonName: (id) => (id === "pika" ? "Pikachu" : id === "bulba" ? "Bulbasaur" : id),
  getMoveName: (id) => (id === "thunderbolt" ? "Thunderbolt" : id),
  language: Language.English,
  translate: (key, params) => translateIn(Language.English, key as TranslationKey, params),
};

describe("journal de combat — rendu FR/EN avec les vraies locales", () => {
  it("writes no wrong article before Ultra Ball in English", () => {
    const thrown = {
      type: BattleEventType.BallThrown,
      throwerId: "red",
      itemId: "ultra-ball",
      outcome: BallOutcome.Missed,
    } as BattleEvent;
    expect(formatBattleEvent(thrown, enContext)).toMatchObject({
      message: "red used Ultra Ball on an empty tile: it was lost.",
    });
  });

  it("names a used or recycled item without a participle to agree with it", () => {
    const name = "Baie Sailak";
    expect(translateIn(Language.French, "battle.itemConsumed", { name })).toBe(
      "Utilise Baie Sailak",
    );
    expect(translateIn(Language.French, "battle.itemRecycled", { name })).toBe(
      "Recycle Baie Sailak !",
    );
    expect(translateIn(Language.Spanish, "battle.itemConsumed", { name: "Baya Aslac" })).toBe(
      "Usa Baya Aslac",
    );
    expect(translateIn(Language.Spanish, "battle.itemRecycled", { name: "Baya Aslac" })).toBe(
      "¡Recicla Baya Aslac!",
    );
  });

  describe("TurnStarted", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.TurnStarted, pokemonId: "pika" },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Tour de Pikachu");
      expect(result.color).toBe(BattleLogColors.turn);
      expect(result.pokemonIds).toEqual(["pika"]);
    });

    it("formats in English", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.TurnStarted, pokemonId: "pika" },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu's turn");
    });
  });

  describe("MoveStarted", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.MoveStarted,
          attackerId: "pika",
          moveId: "thunderbolt",
          direction: Direction.North,
          targetPosition: { x: 0, y: 0 },
          affectedTiles: [],
        },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu utilise Tonnerre !");
      expect(result.color).toBe(BattleLogColors.move);
      expect(result.pokemonIds).toEqual(["pika"]);
    });

    it("formats in English", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.MoveStarted,
          attackerId: "pika",
          moveId: "thunderbolt",
          direction: Direction.North,
          targetPosition: { x: 0, y: 0 },
          affectedTiles: [],
        },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu used Thunderbolt!");
    });
  });

  describe("DamageDealt", () => {
    it("formats damage in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 42, effectiveness: 1 },
        frContext,
      ) as BattleLogEntry[];
      expect(result).toHaveLength(1);
      expect(result[0]?.message).toBe("Bulbizarre perd 42 PV !");
      expect(result[0]?.color).toBe(BattleLogColors.damage);
    });

    it("formats damage in English", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 42, effectiveness: 1 },
        enContext,
      ) as BattleLogEntry[];
      expect(result[0]?.message).toBe("Bulbasaur lost 42 HP!");
    });

    it("adds super effective line for effectiveness >= 2", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 80, effectiveness: 2 },
        frContext,
      ) as BattleLogEntry[];
      expect(result).toHaveLength(2);
      expect(result[1]?.message).toContain("Super efficace");
      expect(result[1]?.color).toBe(BattleLogColors.effectiveness);
    });

    it("adds extremely effective line for effectiveness >= 4", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 120, effectiveness: 4 },
        enContext,
      ) as BattleLogEntry[];
      expect(result).toHaveLength(2);
      expect(result[1]?.message).toContain("Extremely effective");
    });

    it("adds not very effective line for effectiveness <= 0.5", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 10, effectiveness: 0.5 },
        frContext,
      ) as BattleLogEntry[];
      expect(result).toHaveLength(2);
      expect(result[1]?.message).toContain("Pas très efficace");
    });

    it("adds barely effective line for effectiveness <= 0.25", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 5, effectiveness: 0.25 },
        enContext,
      ) as BattleLogEntry[];
      expect(result).toHaveLength(2);
      expect(result[1]?.message).toContain("Barely effective");
    });

    it("tells an immune target in one line", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 0, effectiveness: 0 },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Ça n'affecte pas Bulbizarre...");
    });

    it("says nothing of a hit that cost no HP (Tête de Gel)", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 0, effectiveness: 1 },
        frContext,
      );
      expect(result).toBeNull();
    });

    it("adds nothing once a talent has told it", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.DamageDealt,
          targetId: "bulba",
          amount: 0,
          effectiveness: 0,
          isToldByAbility: true,
        },
        frContext,
      );
      expect(result).toBeNull();
    });

    it("does not add effectiveness line for neutral damage", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.DamageDealt, targetId: "bulba", amount: 30, effectiveness: 1 },
        frContext,
      ) as BattleLogEntry[];
      expect(result).toHaveLength(1);
    });
  });

  it.each<[BattleEvent, string]>([
    [
      { type: BattleEventType.ItemBurned, pokemonId: "Exagide", itemId: "x" },
      "L'objet Baie Oran d'Exagide est réduit en cendres !",
    ],
    [
      { type: BattleEventType.ItemStolen, thiefId: "pika", victimId: "Exagide", itemId: "x" },
      "Pikachu vole l'objet Baie Oran d'Exagide !",
    ],
  ])("elides after an item: %j", (event, message) => {
    const result = formatBattleEvent(event, {
      ...frContext,
      getItemName: () => "Baie Oran",
    }) as BattleLogEntry;
    expect(result.message).toBe(message);
  });

  it("elides before the holder of a talent", () => {
    const result = formatBattleEvent(
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: "Exagide",
        abilityId: "stance-change",
        targetIds: [],
      },
      { ...frContext, getAbilityName: () => "Déclic Tactique" },
    ) as BattleLogEntry;
    expect(result.message).toBe("Déclic Tactique d'Exagide s'active !");
  });

  describe("MoveMissed", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.MoveMissed, attackerId: "pika", targetId: "bulba" },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu rate son attaque !");
      expect(result.color).toBe(BattleLogColors.miss);
    });

    it("formats in English", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.MoveMissed, attackerId: "pika", targetId: "bulba" },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu's attack missed!");
    });
  });

  describe("StatusApplied", () => {
    it("formats burn in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusApplied, targetId: "bulba", status: StatusType.Burned },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbizarre est brûlé !");
      expect(result.color).toBe(BattleLogColors.status);
    });

    it("formats sleep in English", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusApplied, targetId: "pika", status: StatusType.Asleep },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu fell asleep!");
    });

    it("formats seeded in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusApplied, targetId: "bulba", status: StatusType.Seeded },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbizarre est infecté par Vampigraine !");
    });
  });

  describe("StatusRemoved", () => {
    it("formats wake up in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusRemoved, targetId: "pika", status: StatusType.Asleep },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu se réveille !");
    });

    it("formats confusion end in English", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusRemoved, targetId: "pika", status: StatusType.Confused },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu snapped out of confusion");
    });
  });

  describe("StatusImmune", () => {
    it("formats in French with the target name", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusImmune, targetId: "pika", status: StatusType.Paralyzed },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Ça n'affecte pas Pikachu...");
      expect(result.color).toBe(BattleLogColors.status);
      expect(result.pokemonIds).toEqual(["pika"]);
    });

    it("formats in English with the target name", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatusImmune, targetId: "bulba", status: StatusType.Poisoned },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("It doesn't affect Bulbasaur...");
    });
  });

  describe("TerrainStatusApplied", () => {
    it("formats swamp poison in French", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.TerrainStatusApplied,
          pokemonId: "pika",
          terrain: TerrainType.Swamp,
          status: StatusType.Poisoned,
        },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu est empoisonné par le marécage !");
      expect(result.color).toBe(BattleLogColors.status);
      expect(result.pokemonIds).toEqual(["pika"]);
    });

    it("formats magma burn in English", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.TerrainStatusApplied,
          pokemonId: "bulba",
          terrain: TerrainType.Magma,
          status: StatusType.Burned,
        },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbasaur was burned by the magma!");
    });
  });

  describe("StatChanged", () => {
    it("formats stat up in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatChanged, targetId: "pika", stat: StatName.Attack, stages: 2 },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Attaque de Pikachu augmente !");
      expect(result.color).toBe(BattleLogColors.statUp);
    });

    it("formats stat down in English", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.StatChanged,
          targetId: "bulba",
          stat: StatName.Defense,
          stages: -1,
        },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbasaur's Defense fell!");
      expect(result.color).toBe(BattleLogColors.statDown);
    });

    it("formats special stats", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.StatChanged, targetId: "pika", stat: StatName.SpAttack, stages: 1 },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toContain("Atq. Spé.");
    });
  });

  describe("PokemonKo", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.PokemonKo, pokemonId: "bulba", countdownStart: 3 },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbizarre est K.O. !");
      expect(result.color).toBe(BattleLogColors.ko);
    });

    it("formats in English", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.PokemonKo, pokemonId: "bulba", countdownStart: 3 },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbasaur fainted!");
    });
  });

  describe("DefenseActivated", () => {
    it("formats Protect in French", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.DefenseActivated,
          pokemonId: "pika",
          defenseKind: DefensiveKind.Protect,
        },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu se protège avec Abri !");
      expect(result.color).toBe(BattleLogColors.defense);
    });

    it("formats Counter in English", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.DefenseActivated,
          pokemonId: "pika",
          defenseKind: DefensiveKind.Counter,
        },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu used Counter!");
    });
  });

  describe("DefenseTriggered", () => {
    it("formats blocked in French", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.DefenseTriggered,
          defenderId: "pika",
          defenseKind: DefensiveKind.Protect,
          blocked: true,
        },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Abri protège Pikachu !");
    });

    it("formats reflected in English", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.DefenseTriggered,
          defenderId: "pika",
          defenseKind: DefensiveKind.Counter,
          blocked: false,
        },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Counter reflected the damage!");
    });
  });

  describe("ConfusionTriggered", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.ConfusionTriggered, pokemonId: "pika" },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu est confus...");
      expect(result.color).toBe(BattleLogColors.status);
    });
  });

  describe("KnockbackApplied", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.KnockbackApplied,
          pokemonId: "bulba",
          from: { x: 0, y: 0 },
          to: { x: 1, y: 0 },
        },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Bulbizarre est repoussé !");
    });
  });

  describe("MultiHitComplete", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.MultiHitComplete,
          attackerId: "pika",
          targetId: "bulba",
          totalHits: 3,
        },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Touché 3 fois !");
    });

    it("formats in English", () => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.MultiHitComplete,
          attackerId: "pika",
          targetId: "bulba",
          totalHits: 5,
        },
        enContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Hit 5 times!");
    });

    it.each([
      [Language.French, "Touché 1 fois !"],
      [Language.English, "Hit 1 time!"],
      [Language.Spanish, "¡Ha golpeado 1 vez!"],
    ])("a single hit reads in the singular (%s)", (language, expected) => {
      const result = formatBattleEvent(
        {
          type: BattleEventType.MultiHitComplete,
          attackerId: "pika",
          targetId: "bulba",
          totalHits: 1,
        },
        {
          ...frContext,
          language,
          translate: (key, params) => translateIn(language, key as TranslationKey, params),
        },
      ) as BattleLogEntry;
      expect(result.message).toBe(expected);
    });
  });

  describe("RechargeStarted", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.RechargeStarted, pokemonId: "pika" },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Pikachu doit se recharger");
      expect(result.color).toBe(BattleLogColors.recharge);
    });
  });

  describe("BattleEnded", () => {
    it("formats in French", () => {
      const result = formatBattleEvent(
        { type: BattleEventType.BattleEnded, winnerId: "player-1" },
        frContext,
      ) as BattleLogEntry;
      expect(result.message).toBe("Le Joueur 1 remporte le combat !");
      expect(result.color).toBe(BattleLogColors.battleEnded);
    });
  });

  describe("EntryHazardPosted", () => {
    const posted = (kind: EntryHazardKind, layers: number, context: BattleLogContext) =>
      formatBattleEvent(
        { type: BattleEventType.EntryHazardPosted, kind, layers, tile: { x: 0, y: 0 } },
        context,
      ) as BattleLogEntry;

    it("accorde la phrase au piège", () => {
      expect(posted(EntryHazardKind.StickyWeb, 1, frContext).message).toBe(
        "Une Toile Gluante est posée au sol",
      );
      expect(posted(EntryHazardKind.Spikes, 1, frContext).message).toBe(
        "Des Picots sont posés au sol",
      );
      expect(posted(EntryHazardKind.ToxicSpikes, 2, frContext).message).toBe(
        "Des Pics Toxik ×2 sont posés au sol",
      );
      expect(posted(EntryHazardKind.StealthRock, 1, enContext).message).toBe(
        "Stealth Rock was set on the ground",
      );
    });
  });

  describe("TailwindSet", () => {
    it.each([
      [Direction.North, "vers le Nord"],
      [Direction.East, "vers l'Est"],
      [Direction.South, "vers le Sud"],
      [Direction.West, "vers l'Ouest"],
    ])("élide l'article devant %s", (direction, expected) => {
      const { message } = formatBattleEvent(
        { type: BattleEventType.TailwindSet, casterId: "pika", direction, turns: 5 },
        frContext,
      ) as BattleLogEntry;
      expect(message).toBe(`Pikachu lève le Vent Arrière ${expected} (5 tours)`);
    });
  });

  describe("StatStagesSwapped", () => {
    it("énumère les stats échangées comme une phrase", () => {
      const swapped = (stats: StatName[]) =>
        formatBattleEvent(
          { type: BattleEventType.StatStagesSwapped, casterId: "pika", targetId: "bulba", stats },
          frContext,
        ) as BattleLogEntry;
      expect(swapped([StatName.Attack, StatName.Defense, StatName.Speed]).message).toBe(
        "Pikachu et Bulbizarre échangent leur Attaque, Défense et Vitesse !",
      );
      expect(swapped([StatName.Attack, StatName.SpAttack]).message).toBe(
        "Pikachu et Bulbizarre échangent leur Attaque et Atq. Spé. !",
      );
    });
  });

  describe("ignored events", () => {
    it("returns null for TurnEnded", () => {
      expect(
        formatBattleEvent({ type: BattleEventType.TurnEnded, pokemonId: "pika" }, frContext),
      ).toBeNull();
    });

    it("returns null for PokemonMoved", () => {
      expect(
        formatBattleEvent(
          { type: BattleEventType.PokemonMoved, pokemonId: "pika", path: [] },
          frContext,
        ),
      ).toBeNull();
    });

    it("returns null for PokemonDashed", () => {
      expect(
        formatBattleEvent(
          { type: BattleEventType.PokemonDashed, pokemonId: "pika", path: [] },
          frContext,
        ),
      ).toBeNull();
    });

    it("returns null for DefenseCleared", () => {
      expect(
        formatBattleEvent(
          {
            type: BattleEventType.DefenseCleared,
            pokemonId: "pika",
            defenseKind: DefensiveKind.Protect,
          },
          frContext,
        ),
      ).toBeNull();
    });

    it("returns null for RechargeEnded", () => {
      expect(
        formatBattleEvent({ type: BattleEventType.RechargeEnded, pokemonId: "pika" }, frContext),
      ).toBeNull();
    });

    it("returns null for ConfusionResisted", () => {
      expect(
        formatBattleEvent(
          { type: BattleEventType.ConfusionResisted, pokemonId: "pika" },
          frContext,
        ),
      ).toBeNull();
    });

    it("returns null for KnockbackBlocked", () => {
      expect(
        formatBattleEvent(
          { type: BattleEventType.KnockbackBlocked, pokemonId: "pika", reason: "wall" },
          frContext,
        ),
      ).toBeNull();
    });
  });

  describe("what costs HP or a turn without a move", () => {
    const line = (event: BattleEvent, context = frContext) =>
      (formatBattleEvent(event, context) as BattleLogEntry | null)?.message;

    it("tells the fall, the shock and the ground", () => {
      const hurt = { pokemonId: "pika", amount: 12 };
      expect(line({ type: BattleEventType.FallDamageDealt, ...hurt, heightDiff: 2 })).toBe(
        "Pikachu se blesse en tombant ! (-12 PV)",
      );
      expect(line({ type: BattleEventType.WallImpactDealt, ...hurt, heightDiff: 2 })).toBe(
        "Pikachu se blesse en heurtant un obstacle ! (-12 PV)",
      );
      expect(
        line({ type: BattleEventType.TerrainDamageDealt, ...hurt, terrain: TerrainType.Magma }),
      ).toBe("Pikachu est blessé par le terrain ! (-12 PV)");
    });

    it("tells why a Pokemon is knocked out by the ground it lands on", () => {
      const lethal = { type: BattleEventType.LethalTerrainKo, pokemonId: "pika" } as const;
      expect(line({ ...lethal, terrain: TerrainType.Lava })).toBe("Pikachu tombe dans la lave !");
      expect(line({ ...lethal, terrain: TerrainType.DeepWater })).toBe("Pikachu se noie !");
    });

    it("tells that love cost the turn", () => {
      const event = {
        type: BattleEventType.InfatuationTriggered,
        pokemonId: "pika",
        sourceId: "bulba",
      } as const;
      expect(line(event)).toBe("L'amour empêche Pikachu d'agir !");
      expect(line(event, enContext)).toBe("Pikachu is immobilized by love!");
    });
  });
});
