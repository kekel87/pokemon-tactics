#!/usr/bin/env tsx
/**
 * balance-bench : combats IA Difficile contre IA Difficile, équipes variées, un combat par ligne JSON.
 * Méthode, limites et lecture : docs/plans/341-mesure-equilibre.md.
 *
 *   pnpm balance:bench --series roster --rounds 1-10 --out <fichier.jsonl>   # chaque espèce une fois par tour
 *   pnpm balance:bench --series varied --rounds 1-10 --out <fichier.jsonl>   # un talent, objet ou capacité changé
 *   pnpm balance:bench --series trials --trials <essais.json> --rounds 1-50 --out <fichier.jsonl>
 *   pnpm balance:bench --series status --rival <ancienne-ia.ts> --rounds 1-30 --out <fichier.jsonl>   # duel, plan 342
 *   pnpm balance:bench --series carriers --moves counter,stockpile+swallow --rival … --out <fichier.jsonl>   # plan 343
 *   pnpm balance:bench --series roster --rounds 3 --replay roster-3-12/1     # rejoue un combat, tout le journal
 */
import { runBalanceBench } from "../packages/app/src/testing/balance-bench/run-balance-bench";

await runBalanceBench(process.argv.slice(2));
