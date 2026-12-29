const MAX_LENGTH = 140;

/** Une extension, un script d'ailleurs, ou un avertissement sans conséquence du navigateur. */
const NOT_THE_GAME = /-extension:\/\/|^Script error\.?$|^ResizeObserver loop/;

/**
 * Une erreur du jeu en une ligne, sans rien qui vienne du joueur : les adresses et tout texte entre
 * guillemets droits sont retirés, parce qu'une erreur de lecture cite le texte qu'elle n'a pas su
 * lire (un nom d'équipe, par exemple). `null` quand l'erreur ne vient pas du jeu.
 */
export function summarizeError(error: unknown): string | null {
  const isError = error instanceof Error;
  const message = isError ? error.message : typeof error === "string" ? error : "erreur sans texte";
  const stack = isError ? (error.stack ?? "") : "";
  if (NOT_THE_GAME.test(message) || NOT_THE_GAME.test(stack)) {
    return null;
  }
  const place = /[\w.-]+\.js:\d+:\d+/.exec(stack)?.[0];
  const text = message
    .replace(/\b[a-z]+:\/\/\S+/gi, "(adresse)")
    // Jusqu'au bout : le texte cité peut contenir des guillemets, et le navigateur le coupe parfois.
    .replace(/".*$/s, "(texte)")
    .replace(/\s+/g, " ")
    .slice(0, MAX_LENGTH);
  return `${isError ? error.name : "Error"}: ${text}${place ? ` @ ${place}` : ""}`;
}
