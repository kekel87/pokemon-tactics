import type { LocalizedText } from "@pokemon-tactic/core";

/**
 * Forms taken during the battle, twin of `HELD_ITEM_FORMS`: roster entry → what it may turn into. The
 * talent or move that turns it lives with its handler; `changeBattleForm` (core) does the change.
 */
export const BATTLE_FORMS: Readonly<Record<string, readonly string[]>> = {
  darmanitan: ["darmanitan-zen"],
  "darmanitan-galar": ["darmanitan-galar-zen"],
  zygarde: ["zygarde-complete"],
  "zygarde-10": ["zygarde-complete"],
  wishiwashi: ["wishiwashi-school"],
  minior: ["minior-meteor"],
};

/** What the log and the card call each form, the starting ones included. */
const BATTLE_FORM_NAMES: Readonly<Record<string, LocalizedText>> = {
  darmanitan: { en: "Standard Mode", fr: "Mode Normal", es: "Modo Normal" },
  "darmanitan-zen": { en: "Zen Mode", fr: "Mode Transe", es: "Modo Daruma" },
  "darmanitan-galar": { en: "Standard Mode", fr: "Mode Normal", es: "Modo Normal" },
  "darmanitan-galar-zen": { en: "Zen Mode", fr: "Mode Transe", es: "Modo Daruma" },
  zygarde: { en: "50% Forme", fr: "Forme 50 %", es: "Forma 50 %" },
  "zygarde-10": { en: "10% Forme", fr: "Forme 10 %", es: "Forma 10 %" },
  "zygarde-complete": { en: "Complete Forme", fr: "Forme Parfaite", es: "Forma Completa" },
  wishiwashi: { en: "Solo Form", fr: "Forme Solitaire", es: "Forma Individual" },
  "wishiwashi-school": { en: "School Form", fr: "Forme Banc", es: "Forma Banco" },
  minior: { en: "Core Form", fr: "Forme Noyau", es: "Forma Núcleo" },
  "minior-meteor": { en: "Meteor Form", fr: "Forme Météore", es: "Forma Meteorito" },
};

/** `null` for a definition that has no battle form of its own (Ceriflor's sunny look). */
export function getBattleFormName(definitionId: string, language: string): string | null {
  const names = BATTLE_FORM_NAMES[definitionId];
  return names === undefined ? null : (names[language as keyof LocalizedText] ?? names.en);
}
