# Problèmes laissés pour plus tard

Une ligne par problème : `chemin | quoi | pourquoi laissé | date`. Avant de modifier un fichier ou un dossier,
chercher son chemin ici ; quand une revue ou une implémentation laisse un problème de côté, ajouter sa ligne ;
retirer la ligne une fois le problème réglé.

`packages/data/src/overrides/tactical.ts` | Feu Sacré, Roue de Feu, Boutefeu ne dégèlent pas leur lanceur gelé (canon) : aucune brique de dégel au lancement, le gel ne cède qu'au tirage du tour | même règle pour toutes les capacités de feu, à traiter d'un bloc | 2026-12-08
`packages/core/src/battle/effective-weight.ts` | Light Metal lu sans registre : Brise Moule ne l'ignore pas (canon : cassable) ; Morphing sur un porteur copie le poids déjà divisé puis le talent le redivise | aucun porteur ne croise Brise Moule ou Morphing dans les tests du lot D, écart mineur | 2026-12-08
`packages/core/src/battle/handlers/handle-stat-change.ts` | Contestation n'inverse que les changements passés par `handleStatChange` : ni Intimidation (aura à défaire), ni Cognobidon, Malédiction, Acupression, baies et talents qui écrivent les crans directement | l'inversion d'Intimidation casse le retrait de l'aura, à traiter avec elle | 2026-12-08
`packages/core/src/ai` | L'IA ignore Herbivore (lance Plante dessus), Miroir Magik (lance un statut renvoyé), Télépathe (compte des dégâts alliés qui n'arrivent pas) et le rabais Farceur dans `applyCtWeight` | aucune règle équivalente n'existe pour Absorbe-Eau / Paratonnerre, à traiter d'un bloc | 2026-12-08
`packages/app/public/assets/sprites/sprites.bin` | les sources dresseurs de `assets-src/sprites` (Montagnard, Morgane, Ondine, Pierre, Red…) ne correspondent plus au paquet commité : un `pnpm pack-sprites` complet change leurs atlas | hors périmètre du plan 256, à trancher avec la branche qui a touché les dresseurs | 2026-12-08
`packages/data/src/items/item-definitions.ts` | la Baie Sitrus ne se mange pas à exactement 50 % de PV (canon : à 50 % ou moins), la Baie Oran si (`healBerry`, paramètre `eatenAtExactlyHalf`) | aligner Sitrus change un comportement testé, hors passage de simplification | 2026-12-08
- `packages/app/src/settings/index.test.ts` (« volume appliqué au moteur audio ») : instable, 5 à 11 échecs sur un passage complet de `pnpm test` puis vert à la relance ; probablement un état partagé avec `isolate: false`. Vu le 2026-12-08 sur aventure-jouable et generation-2.
- `packages/renderer` : dossier non suivi par git (seulement un `node_modules`) qui fait planter `biome ci packages/` ; lint lancé paquet par paquet en attendant. Vu le 2026-12-08 sur aventure-jouable.
- `packages/data/src/adventure/kanto-trainers.ts` : les ids `rival-*-vs-<starter>` ne nomment pas le starter du joueur (`rival-oaks-lab-vs-bulbasaur` a Carapuce, contre Salamèche) ; sans effet, la trame choisit le rival par son équipe (`rivalAt`). Vu le 2026-12-08.
