# Problèmes laissés pour plus tard

Une ligne par problème : `chemin | quoi | pourquoi laissé | date`. Avant de modifier un fichier ou un dossier,
chercher son chemin ici ; quand une revue ou une implémentation laisse un problème de côté, ajouter sa ligne ;
retirer la ligne une fois le problème réglé.

`packages/data/src/overrides/tactical.ts` | Feu Sacré, Roue de Feu, Boutefeu ne dégèlent pas leur lanceur gelé (canon) : le tour d'un Pokémon gelé est sauté avant qu'il choisisse sa capacité | choix de design, question posée à Michaël au tableau | 2026-12-08
`packages/app/public/assets/sprites/sprites.bin` | les sources dresseurs de `assets-src/sprites` (Montagnard, Morgane, Ondine, Pierre, Red…) ne correspondent plus au paquet commité : un `pnpm pack-sprites` complet change leurs atlas | hors périmètre du plan 256, à trancher avec la branche qui a touché les dresseurs | 2026-12-08
`packages/view-core/src/move-effect-form.ts` | Jugement et Fatal-Foudre n'ont pas d'effet de rayon tombant du ciel (Jugement en projectile, Fatal-Foudre jugé moche par Michaël) ; à traiter avec la personnalisation des effets de capacités | demandé « plus tard » par Michaël en recette 4G | 2026-12-10
`packages/core/src/battle/effect-processor.ts` | l'efficacité de type est recomposée par chaque appelant (`effect-processor`, `damage-context`, `ohko`, `handle-damage`, `handle-final-gambit`) : table, exception, Spectre, ancrage au sol, immunité circonstancielle ; une fonction unique éviterait les oublis | refonte du chemin de dégâts, hors plan 269 | 2026-12-22
`packages/core/src/battle/handlers/handle-damage.ts` | Pico-Défense est repérée dans les événements de blocage ; un deuxième Abri à riposte demandera de porter le recul dans `DefenseResult` | un seul cas aujourd'hui, à faire avec les générations 6 à 9 | 2026-12-22
`packages/ui-dom/src/move-tooltip.ts` | bulles d'aide figées sur une valeur : espèce requise (Darkrai), météo requise (neige), talent imposé (Insomnie ou Simple) | un seul cas chacun aujourd'hui, à paramétrer au suivant | 2026-12-22
`packages/core/src/ai` | l'IA ne note pas les effets nouveaux du plan 269 (Tourmente, Saisie, Reflet Magik, À la Queue, Voile Aurore…) | réglage de l'IA à part | 2026-12-22
`packages/data/src/items/item-definitions.ts` | les baies Figuy, Wiki, Mago, Gowav, Papaya rendent confus même sur Champ Brumeux (canon : bloqué) | le crochet d'objet n'a pas l'état du champ, à router par le moteur | 2026-12-22
`packages/core/src/battle/BattleEngine.ts` | `previewMove` lit les types d'avant Protéen pour la précision de Glaciation (20 % annoncés, 30 % tirés) | seulement avec un Protéen acquis par Échange, aucun porteur n'apprend Glaciation | 2026-12-22
`packages/core/src/battle/flower-gift-system.ts` | identifiants de talent en dur (`"flower-gift"`, `"klutz"` dans `field-global-system.ts`, `"contrary"` et `"simple"` dans `item-definitions.ts`) au lieu de constantes comme `STICKY_HOLD_ABILITY_ID` | cosmétique | 2026-12-09
`packages/core/src/battle/BattleEngine.ts` | la prévision d'un coup multiple ignore la Baie Sitrus mangée entre deux coups : « K.O. garanti » possible à tort sur un porteur très bas | cas étroit, demande de simuler le moment où la baie se mange | 2026-12-22
`packages/core/src/battle/BattleEngine.ts` | la prévision d'une charge compte les auras d'allié (Don Floral, Plus, Garde Amie) depuis la case de départ, le coup depuis la case d'arrivée | écart rare, demande de prévoir la case d'arrivée | 2026-12-22
`packages/core/src/ai/scored-ai.ts` | le repli de l'IA est jugé avec les types d'avant Protéen : il peut finir sur une case mortelle | aucun porteur n'apprend Demi-Tour, Change Éclair ni Eau Revoir, il faut un talent acquis en combat | 2026-12-23
`packages/core/src/ai/action-scorer.ts` | la gêne du marais ignore objets et talents (Grosses Bottes, Baie Pêcha, Soin Poison, Cran, Rage Poison) : l'IA l'évite d'un demi-pas pour rien | effet mesuré faible | 2026-12-23
`packages/core/src/ai/action-scorer.ts` | l'IA joue Explosion avec son dernier Pokémon même si elle perd ou annule ainsi le combat | hors des plans 289 et 290 | 2026-12-23
`packages/data/src/items/item-definitions.ts` | Orbe Vie blesse son porteur même quand Sans Limite renforce l'attaque (canon : non) | le crochet d'objet ne sait pas si le talent a joué | 2026-12-23
`packages/core/src/ai/action-scorer.ts` | la précision des capacités de statut et des effets secondaires n'est pas comptée : Hypnose vaut autant que Spore, même contre une Esquive au plafond | hors du plan 290 | 2026-12-23
`packages/core/src/battle/BattleEngine.ts` | `previewMove` révèle par la précision affichée une Poudre Claire ou un talent d'esquive pas encore révélés, au joueur comme à l'IA Moyenne | demande un choix sur l'information cachée | 2026-12-23
