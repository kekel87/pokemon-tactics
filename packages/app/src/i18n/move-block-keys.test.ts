import { MoveBlockReason } from "@pokemon-tactic/core";
import { BLOCK_REASON_KEY } from "@pokemon-tactic/ui-dom";
import { describe, expect, it } from "vitest";
import { LOCALES } from "./locales";
import type { TranslationKey } from "./types";

describe("raisons d'une capacité grisée", () => {
  it.each(Object.values(MoveBlockReason))("« %s » a son texte dans chaque langue", (reason) => {
    for (const [language, locale] of Object.entries(LOCALES)) {
      const key = BLOCK_REASON_KEY[reason];
      expect(locale[key as TranslationKey], `absente de ${language}.ts : ${key}`).toBeTruthy();
    }
  });
});
