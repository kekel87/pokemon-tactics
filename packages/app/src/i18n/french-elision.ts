/** « Ymphect » s'élide, « Yanma » non : devant une voyelle, le y est une consonne. */
const STARTS_WITH_VOWEL = /^(?:[aeiouœæ]|y(?![aeiou]))/;
/**
 * Le h muet ne se devine pas à l'orthographe : ce sont les débuts des noms de Pokémon concernés
 * (Hélédelle, Héricendre, Herbizarre, Hexagel, Hippodocus, Hypnomade). Les autres (Hariyama,
 * Heatran, Ho-Oh, Hoopa, Hurle-Queue) gardent « de ».
 */
const STARTS_WITH_SILENT_H = /^(?:hé|her|hex|hip|hy)/;

/** Whether French writes « d' » rather than « de » before `name`. */
export function takesElision(name: string): boolean {
  const lowered = name.toLowerCase();
  const unaccented = lowered.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return STARTS_WITH_VOWEL.test(unaccented) || STARTS_WITH_SILENT_H.test(lowered.normalize("NFC"));
}

/** Turns « de {param} » into « d'{param} » in a French template when `name` calls for it. */
export function elideBeforeParam(template: string, param: string, name: string): string {
  return takesElision(name)
    ? template.replace(new RegExp(`(?<![\\p{L}])([Dd])e \\{${param}\\}`, "gu"), `$1'{${param}}`)
    : template;
}
