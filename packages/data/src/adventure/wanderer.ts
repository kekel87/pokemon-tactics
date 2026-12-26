import type { StoryCondition } from "./region-story";

/** Le premier rival de la région, avec l'équipe de son dernier combat de la trame. */
export interface WanderingRival<Text extends string> {
  readonly id: string;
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

/** Un légendaire qui s'éloigne de Red (plan 339) : on ne le combat qu'en lui coupant la route. */
export interface WanderingLegend {
  readonly id: string;
  readonly kind: "legend";
  /** Le starter de Red → l'espèce qui se balade ; `default` pour les autres. */
  readonly speciesByStarter: Readonly<Record<string, string>> & { readonly default: string };
  readonly level: number;
  readonly needs: StoryCondition;
  /** Étapes que Red atteint pour qu'il en change une fois, tant qu'il ne le voit pas. */
  readonly pace: number;
  /** À ce nombre d'étapes de Red ou moins, il s'éloigne à chaque étape de Red. */
  readonly sight: number;
  /** Étapes que Red atteint avant qu'il reparaisse après un combat perdu ou quitté. */
  readonly rest: number;
}

/** Quelqu'un qui se balade d'étape en étape sur la carte de la région (plan 337). */
export type Wanderer<Text extends string> = WanderingRival<Text> | WanderingLegend;
