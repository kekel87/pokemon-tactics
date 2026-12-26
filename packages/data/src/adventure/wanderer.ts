/** Quelqu'un qui se balade d'étape en étape sur la carte de la région (plan 337). */
export interface Wanderer<Text extends string> {
  readonly id: string;
  /** Le premier rival de la région, avec l'équipe de son dernier combat de la trame. */
  readonly kind: "rival";
  /** Ce qu'il dit à Red qui s'arrête chez lui. */
  readonly line: Text;
  /** Étapes que Red atteint pour qu'il en change une fois. */
  readonly pace: number;
  /** À ce nombre d'étapes de Red ou moins, il s'arrête et l'attend. */
  readonly sight: number;
  /** Étapes que Red atteint avant qu'il reparaisse après un combat. */
  readonly rest: number;
}
