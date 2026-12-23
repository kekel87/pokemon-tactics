import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { withHeldItemType } from "./held-plate-type";

describe("withHeldItemType", () => {
  const data = loadData();
  const judgment = data.moves.find((move) => move.id === "judgment");
  const tackle = data.moves.find((move) => move.id === "tackle");

  it("gives Jugement the Plate's type", () => {
    const plate = data.itemRegistry.get(HeldItemId.PixiePlate);

    expect(judgment && withHeldItemType(judgment, plate).type).toBe(PokemonType.Fairy);
  });

  it("keeps Normal without a Plate", () => {
    const leftovers = data.itemRegistry.get(HeldItemId.Leftovers);

    expect(judgment && withHeldItemType(judgment, leftovers).type).toBe(PokemonType.Normal);
    expect(judgment && withHeldItemType(judgment, undefined).type).toBe(PokemonType.Normal);
  });

  it("reads Plates for Jugement, Drives for Techno-Buster, never one for the other", () => {
    const technoBlast = data.moves.find((move) => move.id === "techno-blast");
    const plate = data.itemRegistry.get(HeldItemId.FlamePlate);
    const drive = data.itemRegistry.get(HeldItemId.BurnDrive);

    expect(technoBlast && withHeldItemType(technoBlast, drive).type).toBe(PokemonType.Fire);
    expect(technoBlast && withHeldItemType(technoBlast, plate).type).toBe(PokemonType.Normal);
    expect(judgment && withHeldItemType(judgment, drive).type).toBe(PokemonType.Normal);
  });

  it("leaves other moves alone", () => {
    const plate = data.itemRegistry.get(HeldItemId.FlamePlate);

    expect(tackle && withHeldItemType(tackle, plate).type).toBe(PokemonType.Normal);
  });
});
