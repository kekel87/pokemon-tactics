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
  meloetta: ["meloetta-pirouette"],
  aegislash: ["aegislash-blade"],
  mimikyu: ["mimikyu-busted"],
  cramorant: ["cramorant-gulping", "cramorant-gorging"],
  eiscue: ["eiscue-noice"],
  morpeko: ["morpeko-hangry"],
  palafin: ["palafin-hero"],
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
  meloetta: { en: "Aria Forme", fr: "Forme Chant", es: "Forma Lírica" },
  "meloetta-pirouette": { en: "Pirouette Forme", fr: "Forme Danse", es: "Forma Danza" },
  aegislash: { en: "Shield Forme", fr: "Forme Parade", es: "Forma Escudo" },
  "aegislash-blade": { en: "Blade Forme", fr: "Forme Assaut", es: "Forma Filo" },
  mimikyu: { en: "Disguised Form", fr: "Forme Déguisée", es: "Forma Encubierta" },
  "mimikyu-busted": { en: "Busted Form", fr: "Forme Démasquée", es: "Forma Descubierta" },
  cramorant: { en: "Normal Form", fr: "Forme Normale", es: "Forma Normal" },
  "cramorant-gulping": { en: "Gulping Form", fr: "Forme Gobe-Tout", es: "Forma Tragatodo" },
  "cramorant-gorging": { en: "Gorging Form", fr: "Forme Gobe-Chu", es: "Forma Engulletodo" },
  eiscue: { en: "Ice Face", fr: "Tête de Gel", es: "Cara de Hielo" },
  "eiscue-noice": { en: "Noice Face", fr: "Tête Dégel", es: "Cara Deshielo" },
  morpeko: { en: "Full Belly Mode", fr: "Mode Rassasié", es: "Forma Saciada" },
  "morpeko-hangry": { en: "Hangry Mode", fr: "Mode Affamé", es: "Forma Voraz" },
  palafin: { en: "Zero Form", fr: "Forme Ordinaire", es: "Forma Ingenua" },
  "palafin-hero": { en: "Hero Form", fr: "Forme Super", es: "Forma Heroica" },
};

/** `null` for a definition that has no battle form of its own (Ceriflor's sunny look). */
export function getBattleFormName(definitionId: string, language: string): string | null {
  const names = BATTLE_FORM_NAMES[definitionId];
  return names === undefined ? null : (names[language as keyof LocalizedText] ?? names.en);
}
