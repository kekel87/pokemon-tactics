/** Un nombre dans la langue du joueur ; l'espace fine des milliers se voit à peine dans la police du jeu. */
export function readableNumber(value: number, language: string): string {
  return value.toLocaleString(language).replaceAll("\u202f", "\u00a0");
}
