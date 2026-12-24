import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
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
