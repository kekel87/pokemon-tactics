import { describe, expect, it } from "vitest";
import { Language, translateIn } from ".";

describe("noms français des natures", () => {
  // PokeAPI, `nature_names.csv`, langue 5 : les deux noms qu'on croise facilement.
  it("Careful est Prudent, Serious est Sérieux", () => {
    expect(translateIn(Language.French, "teamBuilder.nature.careful")).toBe("Prudent");
    expect(translateIn(Language.French, "teamBuilder.nature.serious")).toBe("Sérieux");
  });
});
