/**
 * Le verrou de l'éditeur de cartes (plan 344) : `?editeur=1` dans l'adresse ajoute son entrée au menu
 * principal. Pour Michaël d'abord, pas pour les joueurs. Lu une fois au chargement, comme celui de
 * l'Aventure.
 */
const MAP_EDITOR_UNLOCKED = new URLSearchParams(window.location.search).get("editeur") === "1";

export function isMapEditorUnlocked(): boolean {
  return MAP_EDITOR_UNLOCKED;
}
