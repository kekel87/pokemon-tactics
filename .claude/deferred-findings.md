# Problèmes laissés pour plus tard

Une ligne par problème : `chemin | quoi | pourquoi laissé | date`. Avant de modifier un fichier ou un dossier,
chercher son chemin ici ; quand une revue ou une implémentation laisse un problème de côté, ajouter sa ligne ;
retirer la ligne une fois le problème réglé.

`packages/app/public/assets/sprites/sprites.bin` | les sources dresseurs de `assets-src/sprites` (Montagnard, Morgane, Ondine, Pierre, Red…) ne correspondent plus au paquet commité : un `pnpm pack-sprites` complet change leurs atlas | hors périmètre du plan 256, à trancher avec la branche qui a touché les dresseurs | 2026-12-08
`packages/view-core/src/move-effect-form.ts` | Jugement et Fatal-Foudre n'ont pas d'effet de rayon tombant du ciel (Jugement en projectile, Fatal-Foudre jugé moche par Michaël) ; à traiter avec la personnalisation des effets de capacités | demandé « plus tard » par Michaël en recette 4G | 2026-12-10
`packages/core/src/battle/handlers/handle-damage.ts` | Pico-Défense est repérée dans les événements de blocage ; un deuxième Abri à riposte demandera de porter le recul dans `DefenseResult` | un seul cas aujourd'hui, à faire avec les générations 6 à 9 | 2026-12-22
`packages/ui-dom/src/move-tooltip.ts` | bulles d'aide figées sur une valeur : espèce requise (Darkrai), météo requise (neige), talent imposé (Insomnie ou Simple) | un seul cas chacun aujourd'hui, à paramétrer au suivant | 2026-12-22
`packages/core/src/battle/BattleEngine.ts` | la prévision d'un coup multiple ignore la Baie Sitrus mangée entre deux coups : « K.O. garanti » possible à tort sur un porteur très bas | cas étroit, et l'annoncer révélerait un objet caché : choix de design | 2026-12-22
`packages/core/src/battle/BattleEngine.ts` | `previewMove` révèle par la précision affichée une Poudre Claire ou un talent d'esquive pas encore révélés, au joueur comme à l'IA Moyenne | demande un choix sur l'information cachée | 2026-12-23
`packages/core/src/battle/effect-processor.ts` | le lanceur de Rune Protect ou de Brume mis K.O. par une attaque de zone ne protège plus son allié de l'effet ajouté (statut, baisse) | les effets passent après tous les dégâts, donc sans dépendre des cases ; à trancher avec TACHE-40 | 2026-12-23
`packages/core/src/battle/defense-check.ts` | Garde Large arrête les dégâts d’une attaque de zone mais pas ses effets ajoutés (statut, poussée), contrairement à Abri | hors de la question tranchée par Michaël (TACHE-40) | 2026-12-23
`packages/core/src/battle/BattleEngine.ts` | `estimateDamage` juge le vol (bonus de terrain, champs) sur les types d'avant Protéen, le vrai coup sur les nouveaux | il faut un Protéen acquis par Échange sur un porteur de type Vol | 2026-12-23
`packages/core/src/battle/handlers/terrain-tick-handler.ts` | le marais et le magma donnent leur statut sans consulter le talent : un porteur de Vaccin y est empoisonné | vu à la lecture en codant le plan 306, hors du dossier de l'IA | 2026-12-23
`packages/core/src/ai/action-scorer.ts` | deux Pokémon qui se soignent plus que leurs attaques n'enlèvent (Repos, Atterrissage, Rayon Lune, Restes) ne finissent jamais le combat entre IA : 14 combats sur 240 en Difficile, 10 en Moyenne | cause différente des attaques résistées réglées au plan 306, demande un choix de règle | 2026-12-23
