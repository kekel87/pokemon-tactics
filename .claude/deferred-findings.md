# Problèmes laissés pour plus tard

Une ligne par problème : `chemin | quoi | pourquoi laissé | date`. Avant de modifier un fichier ou un dossier,
chercher son chemin ici ; quand une revue ou une implémentation laisse un problème de côté, ajouter sa ligne ;
retirer la ligne une fois le problème réglé.

`packages/data/src/overrides/tactical.ts` | Feu Sacré, Roue de Feu, Boutefeu ne dégèlent pas leur lanceur gelé (canon) : aucune brique de dégel au lancement, le gel ne cède qu'au tirage du tour | même règle pour toutes les capacités de feu, à traiter d'un bloc | 2026-12-08
`packages/app/public/assets/sprites/sprites.bin` | les sources dresseurs de `assets-src/sprites` (Montagnard, Morgane, Ondine, Pierre, Red…) ne correspondent plus au paquet commité : un `pnpm pack-sprites` complet change leurs atlas | hors périmètre du plan 256, à trancher avec la branche qui a touché les dresseurs | 2026-12-08
`packages/data/src/abilities/ability-definitions.ts` | Joli Sourire puis Nœud Destin : l'Herbe Mentale de la source renvoyée ne la soigne pas (Attraction, si) | le crochet de talent n'a pas le registre d'objets | 2026-12-09
`packages/view-core/src/move-effect-form.ts` | Jugement et Fatal-Foudre n'ont pas d'effet de rayon tombant du ciel (Jugement en projectile, Fatal-Foudre jugé moche par Michaël) ; à traiter avec la personnalisation des effets de capacités | demandé « plus tard » par Michaël en recette 4G | 2026-12-10
`packages/core/src/battle/effect-processor.ts` | l'efficacité de type est recomposée par chaque appelant (`effect-processor`, `damage-context`, `ohko`, `handle-damage`, `handle-final-gambit`) : table, exception, Spectre, ancrage au sol, immunité circonstancielle ; une fonction unique éviterait les oublis | refonte du chemin de dégâts, hors plan 269 | 2026-12-22
`packages/core/src/battle/handlers/handle-damage.ts` | Pico-Défense est repérée dans les événements de blocage ; un deuxième Abri à riposte demandera de porter le recul dans `DefenseResult` | un seul cas aujourd'hui, à faire avec les générations 6 à 9 | 2026-12-22
`packages/ui-dom/src/move-tooltip.ts` | bulles d'aide figées sur une valeur : espèce requise (Darkrai), météo requise (neige), talent imposé (Insomnie ou Simple) | un seul cas chacun aujourd'hui, à paramétrer au suivant | 2026-12-22
`packages/core/src/ai` | l'IA ne note pas les effets nouveaux du plan 269 (Tourmente, Saisie, Reflet Magik, À la Queue, Voile Aurore…) | réglage de l'IA à part | 2026-12-22
`packages/core/src/battle/BattleEngine.ts` | Normalise ne booste pas les puissances dynamiques (Nœud Herbe), dont la puissance se résout plus loin | écart d'équilibrage mineur | 2026-12-22
`packages/data/src/items/item-definitions.ts` | les baies Figuy, Wiki, Mago, Gowav, Papaya rendent confus même sur Champ Brumeux (canon : bloqué) | le crochet d'objet n'a pas l'état du champ, à router par le moteur | 2026-12-22
`packages/core/src/battle/handlers/handle-damage.ts` | la riposte de la cible (Casque Brut, Peau Dure, Baies Jaboca et Pommo) passe avant le drain du lanceur et avant Picore ou Piqûre (canon : après) : un lanceur bas peut tomber alors que son drain l'aurait sauvé | l'ordre vient de la liste des effets de la capacité, à revoir avec elle | 2026-12-22
`packages/core/src/battle/BattleEngine.ts` | `previewMove` lit les types d'avant Protéen pour la précision de Glaciation (20 % annoncés, 30 % tirés) | seulement avec un Protéen acquis par Échange, aucun porteur n'apprend Glaciation | 2026-12-22
`packages/core/src/battle/flower-gift-system.ts` | identifiants de talent en dur (`"flower-gift"`, `"klutz"` dans `field-global-system.ts`, `"contrary"` et `"simple"` dans `item-definitions.ts`) au lieu de constantes comme `STICKY_HOLD_ABILITY_ID` | cosmétique | 2026-12-09
