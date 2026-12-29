import { describe, expect, it } from "vitest";
import { summarizeError } from "./error-summary";

function errorWith(message: string, stack: string): Error {
  const error = new TypeError(message);
  error.stack = stack;
  return error;
}

describe("summarizeError", () => {
  it("dit le type, le texte et l'endroit dans le code", () => {
    const error = errorWith("x is undefined", "at f (https://a.io/assets/main-Ab1.js:12:345)");
    expect(summarizeError(error)).toBe("TypeError: x is undefined @ main-Ab1.js:12:345");
  });

  it("🔴 retire ce qui peut venir du joueur : texte cité et adresses", () => {
    const quoted = errorWith(`Unexpected token 'M', "Mon équipe" is not valid JSON`, "");
    expect(summarizeError(quoted)).toBe("TypeError: Unexpected token 'M', (texte)");
    const cut = errorWith(`bad text "Mon équi`, "");
    expect(summarizeError(cut)).toBe("TypeError: bad text (texte)");
    const nested = errorWith(`Unexpected token 'x', "[["Sacha",x]]" is not valid JSON`, "");
    expect(summarizeError(nested)).not.toContain("Sacha");
    expect(summarizeError("échec de https://a.io/?nom=moi ici")).toBe(
      "Error: échec de (adresse) ici",
    );
  });

  it("écarte les extensions du navigateur et les scripts d'ailleurs", () => {
    expect(summarizeError(errorWith("x", "at chrome-extension://abc/a.js:1:2"))).toBeNull();
    expect(summarizeError("Script error.")).toBeNull();
    expect(
      summarizeError("ResizeObserver loop completed with undelivered notifications."),
    ).toBeNull();
  });

  it("borne la longueur", () => {
    expect(summarizeError("a".repeat(5000))?.length).toBeLessThan(160);
  });
});
