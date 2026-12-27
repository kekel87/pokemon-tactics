import { basename } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkCustomMap,
  parseCustomMap,
  stringifyCustomMap,
} from "../../packages/data/src/index.js";
import { mapFiles } from "./catalog.js";
import { buildMap, type MapSheet } from "./map-kit.js";

describe("cartes dessinées par code", () => {
  it.each(mapFiles().map((file) => [basename(file, ".ts"), file]))(
    "%s se construit, se joue et se relit",
    async (id, file) => {
      const { sheet } = (await import(file)) as { sheet: MapSheet };
      expect(sheet.id).toBe(id);
      const { map } = buildMap(sheet);
      expect(checkCustomMap(map).errors).toEqual([]);
      const text = stringifyCustomMap(map);
      const reading = parseCustomMap(text);
      expect(reading.ok && stringifyCustomMap(reading.map)).toBe(text);
    },
  );
});
