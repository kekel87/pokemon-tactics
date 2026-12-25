export const balanceOverrides: Record<string, Record<string, unknown>> = {
  // Dégâts égaux au niveau : cette puissance ne sert qu'au coût en temps et au coup d'œil de l'IA Facile.
  "seismic-toss": { power: 40 },
  "night-shade": { power: 50 },
  // La plus fréquente du tirage (`MAGNITUDE_POWERS`), pour le même usage.
  magnitude: { power: 70 },
  roar: { accuracy: 100 },
  // Plan 256 : pas de bonheur dans le jeu, puissance fixe.
  frustration: { power: 102 },
  return: { power: 102 },
};
