import { readStored, removeStored, writeStoredOrHold } from "../app/game-storage";
import { FIRST_VISIT_STORAGE_KEY, STATISTICS_REFUSED_STORAGE_KEY } from "./telemetry-contract";

/**
 * Le joueur accepte-t-il les statistiques anonymes ? Une clé à part des autres réglages : la balise
 * de visite la lit avant que le jeu soit chargé.
 */
export function areStatisticsAllowed(): boolean {
  return readStored(STATISTICS_REFUSED_STORAGE_KEY) === null;
}

/** Refuser efface aussi la date de première visite : plus rien n'est gardé pour les statistiques. */
export function setStatisticsAllowed(isAllowed: boolean): void {
  if (isAllowed) {
    removeStored(STATISTICS_REFUSED_STORAGE_KEY);
    return;
  }
  writeStoredOrHold(STATISTICS_REFUSED_STORAGE_KEY, "1");
  removeStored(FIRST_VISIT_STORAGE_KEY);
}
