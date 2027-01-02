/**
 * Le verrou du mode Aventure (plan 251, décision #1227) : le mode se développe dans `main`, lot par lot,
 * fermé aux joueurs. `?aventure=1` dans l'adresse l'ouvre pour l'humain et les testeurs, y compris en
 * production : c'est le « lien caché », sans réglage visible qui révélerait le mode.
 */
export function isAdventureUnlocked(): boolean {
  return addressParams().get("aventure") === "1";
}

/** Lus à l'appel : les réglages, chargés aussi sans navigateur par les tests, importent ce fichier. */
function addressParams(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

/**
 * La sauvegarde de test demandée par `&sauvegarde=<nom>` (et `&starter=<espèce>`), seulement avec le
 * verrou ouvert ; lue une fois : revenir à l'écran Aventure ne l'impose plus.
 */
let testSaveConsumed = false;

export function takeTestSaveRequest(): { name: string; starter: string | null } | null {
  const params = addressParams();
  const name = params.get("sauvegarde");
  if (!isAdventureUnlocked() || name === null || testSaveConsumed) {
    return null;
  }
  testSaveConsumed = true;
  return { name, starter: params.get("starter") };
}
