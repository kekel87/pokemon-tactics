import { type CustomMap, createFlatMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { groundVariantAt, groundVariantsOf } from "./ground-variants";
import { varyGround } from "./map-editor/map-edits";
import { planTerrainFaces } from "./terrain-faces";
import { loadedMapOf } from "./tiled-map";

const FLAT = createFlatMap({ id: "a", name: "A", width: 32, height: 32, blockId: "grass" });

function variantsOf(map: CustomMap): number[] {
  return planTerrainFaces(loadedMapOf(map)).map(({ variant }) => variant);
}

describe("ground variants", () => {
  it("leaves a map as it was unless it asks for them", () => {
    expect(new Set(variantsOf(FLAT))).toEqual(new Set([0]));
    expect(varyGround(varyGround(FLAT, true), false)).toEqual(FLAT);
  });

  it("scatters every spare picture, the usual one staying the rule", () => {
    const variants = variantsOf(varyGround(FLAT, true));
    for (const variant of groundVariantsOf("herbe")) {
      expect(variants).toContain(variant);
    }
    const tops = Array.from({ length: 1024 }, (_, at) =>
      groundVariantAt("herbe", at % 32, Math.floor(at / 32)),
    );
    expect(tops.filter((variant) => variant === 0).length).toBeGreaterThan(700);
  });

  it("never changes a liquid, nor the bed under it", () => {
    const pond = createFlatMap({ id: "a", name: "A", width: 16, height: 16, blockId: "water" });
    expect(new Set(variantsOf(varyGround(pond, true)))).toEqual(new Set([0]));
  });
});
