import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { withHeldPlateType } from "./held-plate-type";

describe("withHeldPlateType", () => {
  const data = loadData();
  const judgment = data.moves.find((move) => move.id === "judgment");
  const tackle = data.moves.find((move) => move.id === "tackle");

  it("gives Jugement the Plate's type", () => {
    const plate = data.itemRegistry.get(HeldItemId.PixiePlate);

    expect(judgment && withHeldPlateType(judgment, plate).type).toBe(PokemonType.Fairy);
  });

  it("keeps Normal without a Plate", () => {
    const leftovers = data.itemRegistry.get(HeldItemId.Leftovers);

    expect(judgment && withHeldPlateType(judgment, leftovers).type).toBe(PokemonType.Normal);
    expect(judgment && withHeldPlateType(judgment, undefined).type).toBe(PokemonType.Normal);
  });

  it("leaves other moves alone", () => {
    const plate = data.itemRegistry.get(HeldItemId.FlamePlate);

    expect(tackle && withHeldPlateType(tackle, plate).type).toBe(PokemonType.Normal);
  });
});
