import { expect, it } from "vitest";
import spriteManifest from "../../public/assets/sprites/sprites-manifest.json" with {
  type: "json",
};
import { getPlayablePokemon } from "./team-builder-data";

it("every Pokémon and form of the picker has its sprite and its portrait", () => {
  const ids = getPlayablePokemon().map((pokemon) => pokemon.id);

  expect(ids).toContain("rotom-wash");
  expect(ids.filter((id) => !Object.hasOwn(spriteManifest.atlas, id))).toEqual([]);
  expect(ids.filter((id) => !Object.hasOwn(spriteManifest.portraits, id))).toEqual([]);
});
