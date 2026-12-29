import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import pokemonReference from "../reference/pokemon.json" with { type: "json" };
import { loadData } from "../src";
import type { AbilityEntry, ItemEntry } from "./build-reference";
import {
  ABILITY_DESCRIPTION_OVERRIDES,
  ITEM_DESCRIPTION_OVERRIDES,
  MOVE_DESCRIPTION_OVERRIDES,
} from "./description-overrides";

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = join(SCRIPTS_DIR, "..");

describe("committed reference abilities.json — game-specific descriptions", () => {
  const abilities = JSON.parse(
    readFileSync(join(PACKAGE_ROOT, "reference/abilities.json"), "utf-8"),
  ) as AbilityEntry[];

  it("Cœur Soin (healer) uses the grid description in fr/en/es, short and long", () => {
    const healer = abilities.find((ability) => ability.id === "healer");
    const expected = ABILITY_DESCRIPTION_OVERRIDES.healer;
    expect(expected).toBeDefined();
    expect(healer?.shortDescription).toEqual(expected);
    expect(healer?.longDescription).toEqual(expected);
  });

  it.each(["drizzle", "drought", "sand-stream", "snow-warning"])(
    "%s tells how long its weather lasts, in fr/en/es",
    (id) => {
      const turns = loadData().abilityRegistry.get(id)?.weatherAutoSetter?.turns;
      const text = abilities.find((ability) => ability.id === id)?.shortDescription;
      expect(turns).toBeGreaterThan(0);
      expect(text?.en).toContain(`for ${turns} turns`);
      expect(text?.fr).toContain(`pour ${turns} tours`);
      expect(text?.es).toContain(`durante ${turns} turnos`);
    },
  );

  it("every talent of the game has its text in Spanish", () => {
    const untold = abilities.filter(
      ({ id, shortDescription }) => loadData().abilityRegistry.get(id) && !shortDescription.es,
    );
    expect(untold.map(({ id }) => id)).toEqual([]);
  });

  it("a talent says nothing of an effect it lacks, and does not hide the one it has", () => {
    const said = (id: string) => abilities.find((ability) => ability.id === id)?.shortDescription;
    expect(said("commander")).toEqual(said("ball-fetch"));
    expect(said("rks-system")).not.toEqual(said("ball-fetch"));
    expect(said("supreme-overlord")?.fr).toContain("10 % de dégâts en plus par allié K.O.");
    expect(said("anticipation")?.fr).toContain("talent");
  });

  it.each([
    ["sniper", "2.25×"],
    ["refrigerate", "20%"],
    ["pixilate", "20%"],
  ])("%s tells its real strength in English", (id, strength) => {
    expect(abilities.find((ability) => ability.id === id)?.shortDescription.en).toContain(strength);
  });

  it("an entry talent that a Mega brings says it also acts on Mega Evolving", () => {
    const { abilityRegistry } = loadData();
    const megaAbilityIds = new Set(
      pokemonReference.flatMap((species) =>
        ("forms" in species ? (species.forms ?? []) : [])
          .filter((form) => form.formType === "mega")
          .flatMap((form) => Object.values(form.abilities)),
      ),
    );
    const entryTalents = abilities.filter(({ id }) => {
      const handler = abilityRegistry.get(id);
      return (
        megaAbilityIds.has(id) &&
        (handler?.onBattleStart ?? handler?.weatherAutoSetter ?? handler?.terrainAutoSetter)
      );
    });
    expect(entryTalents.map(({ id }) => id)).toContain("snow-warning");
    // Souffle Delta's text names no moment.
    for (const { id, shortDescription } of entryTalents) {
      if (id === "delta-stream") {
        continue;
      }
      expect(shortDescription.en, id).toContain("Mega Evolves");
      expect(shortDescription.fr, id).toContain("méga-évolue");
      expect(shortDescription.es, id).toContain("megaevoluciona");
    }
  });

  it("every override targets an ability present in the reference", () => {
    const knownIds = new Set(abilities.map((ability) => ability.id));
    expect(Object.keys(ABILITY_DESCRIPTION_OVERRIDES).filter((id) => !knownIds.has(id))).toEqual(
      [],
    );
  });
});

describe("committed reference items.json — game-specific descriptions", () => {
  const items = JSON.parse(
    readFileSync(join(PACKAGE_ROOT, "reference/items.json"), "utf-8"),
  ) as ItemEntry[];

  it("every override targets an item present in the reference and lands there, short and long", () => {
    for (const [id, expected] of Object.entries(ITEM_DESCRIPTION_OVERRIDES)) {
      const item = items.find((entry) => entry.id === id);
      expect(item, id).toBeDefined();
      expect(item?.shortDescription).toEqual(expected);
      expect(item?.longDescription).toEqual(expected);
    }
  });

  it.each([
    [
      "charizardite-x",
      "Permet à Dracaufeu de méga-évoluer en Méga-Dracaufeu X. Types : Feu, Dragon. Talent : Griffe Dure.",
      "Allows Charizard to Mega Evolve into Mega Charizard X. Types: Fire, Dragon. Ability: Tough Claws.",
      "Permite a Charizard megaevolucionar en Mega-Charizard X. Tipos: Fuego, Dragón. Habilidad: Garra Dura.",
    ],
    [
      "charizardite-y",
      "Permet à Dracaufeu de méga-évoluer en Méga-Dracaufeu Y. Types : Feu, Vol. Talent : Sécheresse.",
      "Allows Charizard to Mega Evolve into Mega Charizard Y. Types: Fire, Flying. Ability: Drought.",
      "Permite a Charizard megaevolucionar en Mega-Charizard Y. Tipos: Fuego, Volador. Habilidad: Sequía.",
    ],
    [
      "kangaskhanite",
      "Permet à Kangourex de méga-évoluer en Méga-Kangourex. Type : Normal. Talent : Amour Filial.",
      "Allows Kangaskhan to Mega Evolve into Mega Kangaskhan. Type: Normal. Ability: Parental Bond.",
      "Permite a Kangaskhan megaevolucionar en Mega-Kangaskhan. Tipo: Normal. Habilidad: Amor Filial.",
    ],
  ])("%s says what its Mega brings", (id, fr, en, es) => {
    expect(items.find((entry) => entry.id === id)?.shortDescription).toEqual({ fr, en, es });
  });

  it("every item a Pokémon can hold says what it does", () => {
    const { itemRegistry } = loadData();
    const silent = items.filter(
      ({ id, shortDescription }) =>
        itemRegistry.get(id) !== undefined && !(shortDescription.fr && shortDescription.en),
    );
    expect(silent.map(({ id }) => id)).toEqual([]);
  });

  it("no item a Pokémon can hold speaks of evolving, breeding or switching", () => {
    const { itemRegistry } = loadData();
    const speaking = items.filter(
      ({ id, shortDescription }) =>
        itemRegistry.get(id) !== undefined &&
        /evolves into|breed|traded on|switch(?:ed)? out|se retirer|cambiarse/i.test(
          JSON.stringify(shortDescription),
        ),
    );
    expect(speaking.map(({ id }) => id)).toEqual([]);
  });

  it("the stone of a form taken in battle says which one", () => {
    const text = items.find(({ id }) => id === "zygardite")?.shortDescription;
    expect(text?.fr).toContain("Permet à Zygarde (Forme Parfaite) de");
    expect(text?.en).toContain("Allows Zygarde (Complete Forme) to");
    expect(text?.es).toContain("Permite a Zygarde (Forma Completa) ");
  });

  it("no two Mega Stones share a text", () => {
    const texts = items
      .filter(({ category }) => category === "mega-stone")
      .map(({ shortDescription }) => shortDescription.fr);
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe("committed reference moves.json", () => {
  const moves = JSON.parse(readFileSync(join(PACKAGE_ROOT, "reference/moves.json"), "utf-8")) as {
    id: string;
    shortDescription: Record<string, string | null>;
  }[];

  it("every override lands there", () => {
    for (const [id, expected] of Object.entries(MOVE_DESCRIPTION_OVERRIDES)) {
      expect(moves.find((entry) => entry.id === id)?.shortDescription, id).toEqual(expected);
    }
  });

  it("no description shown in the game tells of a mechanic it lacks", () => {
    const { moves: playedMoves, abilityRegistry, itemRegistry } = loadData();
    const played = new Set(playedMoves.map(({ id }) => id));
    const read = (file: string) =>
      JSON.parse(readFileSync(join(PACKAGE_ROOT, `reference/${file}.json`), "utf-8")) as {
        id: string;
        shortDescription: Record<string, string | null>;
      }[];
    const shown = [
      ...moves.filter(({ id }) => played.has(id)),
      ...read("abilities").filter(({ id }) => abilityRegistry.get(id) !== undefined),
      ...read("items").filter(({ id }) => itemRegistry.get(id) !== undefined),
    ];
    const absent =
      /t[ée]racrist|terastal|teracrist|dynamax|dinamax|gigamax|z-move|(?:capacités?|movimientos?) z(?!\p{L})/iu;
    expect(shown.length).toBeGreaterThan(900);
    expect(
      shown
        .filter(({ shortDescription }) => absent.test(JSON.stringify(shortDescription)))
        .map(({ id }) => id),
    ).toEqual([]);
  });
});

describe("Dégommage", () => {
  it.each(["wellspring-mask", "hearthflame-mask", "cornerstone-mask"])(
    "throws %s with a power of 60",
    (itemId) => {
      expect(loadData().itemRegistry.get(itemId)?.flingPower).toBe(60);
    },
  );
});
