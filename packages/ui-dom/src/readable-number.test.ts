import { describe, expect, it } from "vitest";
import { readableNumber } from "./readable-number.js";

describe("readableNumber", () => {
  it("sépare les milliers d'une espace pleine en français : la fine ne se voit pas à l'écran", () => {
    expect(readableNumber(70000, "fr")).toBe("70\u00a0000");
  });

  it("suit la langue", () => {
    expect(readableNumber(18005, "en")).toBe("18,005");
  });
});
