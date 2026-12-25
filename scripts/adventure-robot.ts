#!/usr/bin/env tsx
/**
 * adventure-robot : joue l'Aventure sans affichage, du starter à la fin de la trame (plan 315).
 *
 *   pnpm adventure:robot                                    # les 3 starters, graine 1
 *   pnpm adventure:robot --starters squirtle --seeds 1,2,3  # une partie par graine
 *   pnpm adventure:robot --region johto --until zephyr-badge # une autre région, jusqu'à un badge
 *   pnpm adventure:robot --write-saves <dossier>            # garde la partie finie de chaque passage
 *   pnpm adventure:robot --region johto --save <partie.json> [--fresh-team] # une partie finie change de région
 *   pnpm adventure:robot --region johto --save <partie.json> --with-starter # le starter rejoint l'ancienne équipe
 *   pnpm adventure:robot --save <partie.json> --no-potions  # la suite d'une partie, sans donner de soin
 *   pnpm adventure:robot --fights <fichier.jsonl>           # chaque combat, une partie par ligne, pour les mesures
 *   pnpm adventure:robot … --trial-obedience none|synced|leader --trial-foes added|squeezed|floor [--trial-experience canon] [--trial-starter]
 *                                                           # règles à l'essai, absentes du jeu (rule-trial.ts)
 *   pnpm adventure:robot … --equilibre essai                # les règles que la page joue avec ?equilibre= (campaign/balance.ts)
 *   pnpm adventure:robot --verbose                          # le journal des étapes et des défaites
 */
import { runAdventureRobot } from "../packages/app/src/testing/adventure-robot/run-adventure-robot";

await runAdventureRobot(process.argv.slice(2));
