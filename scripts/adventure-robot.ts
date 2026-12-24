#!/usr/bin/env tsx
/**
 * adventure-robot : joue l'Aventure de Kanto sans affichage, du starter à Mewtwo (plan 315).
 *
 *   pnpm adventure:robot                                    # les 3 starters, graine 1
 *   pnpm adventure:robot --starters squirtle --seeds 1,2,3  # une partie par graine
 *   pnpm adventure:robot --verbose                          # le journal des étapes et des défaites
 */
import { runAdventureRobot } from "../packages/app/src/testing/adventure-robot/run-adventure-robot";

await runAdventureRobot(process.argv.slice(2));
