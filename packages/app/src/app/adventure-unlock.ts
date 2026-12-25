import { isBalanceName, useBalance } from "../adventure/campaign/balance";

/**
 * Le verrou du mode Aventure (plan 251, décision #1227) : le mode se développe dans `main`, lot par lot,
 * fermé aux joueurs. `?aventure=1` dans l'adresse l'ouvre pour l'humain et les testeurs, y compris en
 * production : c'est le « lien caché », sans réglage visible qui révélerait le mode.
 *
 * Lu une fois au chargement : l'adresse ne change pas sans recharger la page.
 */
const PARAMS = new URLSearchParams(window.location.search);
const ADVENTURE_UNLOCKED = PARAMS.get("aventure") === "1";

/** `?equilibre=<nom>` : les règles d'équilibre à l'essai ; sans lui, cette branche joue l'essai. */
const BALANCE = PARAMS.get("equilibre") ?? "essai";
useBalance(isBalanceName(BALANCE) ? BALANCE : "essai");

export function isAdventureUnlocked(): boolean {
  return ADVENTURE_UNLOCKED;
}

/**
 * La sauvegarde de test demandée par `&sauvegarde=<nom>` (et `&starter=<espèce>`), seulement avec le
 * verrou ouvert ; lue une fois : revenir à l'écran Aventure ne l'impose plus.
 */
let testSaveConsumed = false;

export function takeTestSaveRequest(): { name: string; starter: string | null } | null {
  const name = PARAMS.get("sauvegarde");
  if (!ADVENTURE_UNLOCKED || name === null || testSaveConsumed) {
    return null;
  }
  testSaveConsumed = true;
  return { name, starter: PARAMS.get("starter") };
}
