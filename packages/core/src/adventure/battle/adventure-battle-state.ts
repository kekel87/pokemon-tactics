import type { AdventureItemId } from "./adventure-item";

/**
 * Ce que le mode Aventure ajoute à un combat (plan 255). Absent dans le Stade de Combat : le moteur
 * se comporte alors exactement comme avant.
 */
export interface AdventureBattleState {
  /** Sac de chaque camp ; un camp sans entrée n'a aucun objet. */
  bags: Partial<Record<string, Partial<Record<AdventureItemId, number>>>>;
  /** Camps sauvages : leurs Pokémon peuvent être capturés. */
  wildPlayerIds: readonly string[];
  /**
   * Dresseurs à terre : tours adverses restant avant leur retour (decision-1214). Décompté à chaque
   * début de tour d'un Pokémon adverse vivant.
   */
  trainerKoCountdown: Record<string, number>;
  /** Pokémon capturés pendant le combat, dans l'ordre. */
  capturedIds: string[];
  /** Pokémon déjà soignés par un objet adverse (un soin par Pokémon et par combat pour l'IA). */
  healedIds: string[];
}

/** Portée d'un objet de soin, en cases (distance de Manhattan). */
export const ITEM_RANGE = 2;
/** Portée d'un lancer de Poké Ball. */
export const BALL_RANGE = 4;
/** Coût en Charge Time d'un objet ou d'un lancer, comme une capacité moyenne. */
export const TRAINER_ACTION_CT_COST = 600;
/** Tours de chaque adversaire vivant avant le retour d'un dresseur à terre. */
export const TRAINER_KO_TURNS_PER_FOE = 3;
/** PV rendus au retour, en fraction des PV max. */
export const TRAINER_RETURN_HP = 0.5;
