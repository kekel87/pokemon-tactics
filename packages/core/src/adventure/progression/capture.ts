export interface CaptureInput {
  maxHp: number;
  currentHp: number;
  /** Taux de capture de l'espèce (3 à 255). */
  catchRate: number;
  /** Multiplicateur de la ball (Poké Ball 1, Super Ball 1,5, Hyper Ball 2). */
  ballBonus: number;
  /** Sommeil ou gel 2, autre statut majeur 1,5, sinon 1. */
  statusBonus: number;
}

/**
 * Probabilité de capture, formule de la 3e génération : `a` modifié, puis quatre secousses qui
 * réussissent chacune avec `b / 65536`. Renvoie une probabilité entre 0 et 1.
 */
export function captureProbability(input: CaptureInput): number {
  const maxHp = Math.max(1, input.maxHp);
  const currentHp = Math.max(1, Math.min(input.currentHp, maxHp));
  const modified =
    (((3 * maxHp - 2 * currentHp) * input.catchRate * input.ballBonus) / (3 * maxHp)) *
    input.statusBonus;
  if (modified >= 255) {
    return 1;
  }
  if (modified <= 0) {
    return 0;
  }
  const shake = 1048560 / Math.sqrt(Math.sqrt(16711680 / modified));
  const ratio = shake / 65536;
  return Math.min(1, ratio * ratio * ratio * ratio);
}
