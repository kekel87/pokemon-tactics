import { describe, expect, it } from "vitest";
import { takesElision } from "./french-elision";
import { Language, translateIn } from "./index";

describe("French elision", () => {
  it.each([
    "Ursaking",
    "Électhor",
    "Évoli",
    "Ymphect",
    "Yveltal",
    "Hypnomade",
    "Hélédelle",
    "Herbizarre",
    "Hippodocus",
  ])("elides before %s", (name) => {
    expect(takesElision(name)).toBe(true);
  });

  it.each(["Pikachu", "Yanma", "Hoopa", "Heatran", "Ho-Oh", "Hariyama", "1"])(
    "keeps « de » before %s",
    (name) => {
      expect(takesElision(name)).toBe(false);
    },
  );

  it("applies to every « de + name » message, in French only", () => {
    const name = "Ursaking Lune Vermeille";
    expect(translateIn(Language.French, "battleLog.turnStarted", { name })).toBe(
      "Tour d'Ursaking Lune Vermeille",
    );
    expect(translateIn(Language.Spanish, "battleLog.turnStarted", { name: "Ursaluna" })).toBe(
      "Turno de Ursaluna",
    );
  });

  it("elides each name of a message on its own", () => {
    expect(
      translateIn(Language.French, "battleLog.itemPassedOn", {
        toName: "Azumarill",
        itemName: "Restes",
        fromName: "Onix",
      }),
    ).toBe("Azumarill récupère l'objet d'Onix : Restes !");
    expect(
      translateIn(Language.French, "battleLog.abilityActivated", {
        abilityName: "Intimidation",
        pokemonName: "Tauros",
      }),
    ).toBe("Intimidation de Tauros s'active !");
  });
});
