import { describe, expect, it } from "vitest";
import { LOCALES } from "./locales";

describe("a colon in French", () => {
  it("takes a space before it, unlike in English and Spanish", () => {
    const glued = Object.entries(LOCALES.fr).filter(([, text]) => /\p{L}: /u.test(text));

    expect(glued).toEqual([]);
  });
});
