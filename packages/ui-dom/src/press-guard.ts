/**
 * Délai avant qu'un bouton fraîchement posé accepte un appui : un clic ou un Entrée martelé tombait
 * sinon sur le contrôle qui venait d'apparaître (starter choisi sans le voir, bilan fermé sans le lire).
 */
export const ARMING_DELAY_MS = 250;
/** Un choix (starter, région, oui/non) attend plus : il engage la partie et doit avoir été lu. */
export const CHOICE_ARMING_DELAY_MS = 800;

/**
 * Protège un bouton qui prend le focus en s'affichant : une touche d'activation restée enfoncée ne le
 * clique plus (le navigateur clique à chaque répétition). Rend le test à faire à chaque clic : faux
 * tant que `delayMs` n'est pas passé.
 */
export function guardPress(button: HTMLButtonElement, delayMs = ARMING_DELAY_MS): () => boolean {
  const armedAt = performance.now() + delayMs;
  button.addEventListener("keydown", (event) => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
    }
  });
  return () => performance.now() >= armedAt;
}
