# Plan 346 : les dresseurs refaits avec PixelLab

> Statut : ready, attend l'abonnement de Michaël
> Date : 2026-12-29. Carte : TACHE-65.

## Ce que tu verras à l'écran

- Tous les dresseurs passent au style du Red de PixelLab : grosse tête, contour foncé, visage lisible.
- Les mêmes personnages se battent sur les routes et s'assoient dans les gradins.
- Kanto d'abord, en entier ; les autres régions gardent leurs dessins actuels en attendant.

## Comment faire un personnage

1. Partir du portrait officiel (`assets-src/sprites/trainer-portraits/<portrait>.png`), jamais d'un texte seul :
   `create_character` en mode `pro` avec `concept_image_url`. 10 générations, 40×40, 8 directions.
2. Regarder les 8 directions à côté du portrait avant d'animer : un raté se refait ici, pas après.
3. Animer 5 directions (sud, sud-est, est, nord-est, nord) en `pixminimax`, 8 images, 1 génération par direction ;
   les 3 autres en miroir. Un personnage asymétrique se dessine dans les 8.
4. Attente : tirée du dessin fixe (buste d'un pixel, genoux immobiles), aucune génération.
5. Convertir vers le format des atlas actuels (`Idle`, `Walk`, `Throw`...), pieds et ombre calés comme aujourd'hui.

Le jeu demande : `Walk`, `Throw`, `Command`, `Item`, `Celebrate`, `Hop`, `Hurt`, `Faint`, `Sit`, `Sitcheer`.
`Hop` et `Hurt` peuvent se tirer du dessin fixe. Les autres se génèrent ou se regroupent dans un même clip.

## Journée d'essai (30/12), avant toute série

Quatre personnages : Red (déjà dessiné, dossier `pokemon-tactics` chez PixelLab), Ondine, le Gamin (petit) et le
Montagnard (large, sac à dos). Rien d'autre n'est lancé avant l'accord de Michaël.

1. **Compte** : lire `get_balance` (5000 générations, 10 travaux en parallèle attendus). Noter le solde avant et
   après chaque étape : c'est le coût réel qui sert à la suite.
2. **Gestes, sur Red, une seule direction (sud-est)**, trois méthodes côte à côte :
   - A : un clip `pixminimax` de 8 images par geste, 1 génération chacun ;
   - B : un clip `pixminimax` de 16 images avec deux gestes, coût à lire sur le reçu ;
   - C : `skeleton-v3` avec les mouvements tout prêts (`sit_seat`, `cheer`, `throw`, `point`, `fall_back`),
     3 générations. L'aide de PixelLab le dit plus sûr que B pour enchaîner deux gestes, sans rien garantir.
   Demander une main vide au lancer : sinon une balle est dessinée dans la main et en vol, en plus de celle du jeu
   (vu sur la planche de Red du 29/12).
   Assis et bras levés : repartir de la dernière image assise (`custom_start_frame_url`), pas du dessin debout.
3. **Red complet** avec la meilleure méthode par geste, 5 directions, puis `mirror_animation` (gratuit) pour
   l'ouest, le nord-ouest et le sud-ouest.
4. **Les trois autres** : `create_character` en `pro` avec l'artwork (`concept_image_url`) ET Red comme modèle de
   style (`style_character_id`). Les deux se combinent ; la taille de tête identique n'est pas garantie, on la mesure.
5. **Convertisseur** vers l'atlas du jeu, contrôles automatiques (pieds à la même hauteur, tête de même taille,
   couleurs stables, aucune image vide), planche animée, puis les quatre dans le jeu, debout et dans les gradins.
6. **Bilan pour Michaël** : planche, coût réel par dresseur, taux de ratés, nombre de dresseurs possibles.

Série ensuite : une file qui garde 10 travaux en cours, télécharge, contrôle, refait une fois un raté, puis le met
de côté. Une planche par lot de dix à regarder, pas une par personnage.

## Ce que ça coûte

Mesuré : 10 pour créer Red, 1 par geste et par direction. Hypothèse à vérifier dès le premier jour : un clip plus
long qui enchaîne deux gestes (s'asseoir puis lever les bras) ne coûte pas plus cher.

| Par dresseur | Générations | Dresseurs pour 2000 |
|---|---|---|
| 6 clips en 5 directions | 40 | 50 |
| 3 clips qui regroupent les gestes | 25 | 80 |

Le jeu a 311 personnages (306 portraits). Le compte complet demande donc, à 2000 par mois, 4 à 7 mois, ratés non compris.

Michaël envisage le tiers 2, un seul mois, 5000 générations : 125 dresseurs à 40, 200 à 25. Kanto (43), Johto (24) et
Hoenn (48) font 115 personnages, soit 4600 générations à 40.

## Ordre

1. **Journée d'essai** ci-dessus.
2. **Kanto, 43 personnages qui paraissent sur une carte de combat** : Red, Blue, Pierre, Ondine, Major Bob, Erika,
   Koga, Morgane, Auguste, Giovanni, Olga, Aldo, Agatha, Peter, puis les classes de route de la plus fréquente à la
   plus rare. Elles forment aussi le public.
3. **Johto**, puis les régions suivantes, selon ce qu'il reste de générations.

Les personnages vus seulement en portrait (Professeur Chen, Maman, Infirmière, Vendeur, Léo, M. Fuji) ne sont pas faits.

## Risques

- Deux styles côte à côte tant qu'une région n'est pas finie : basculer région par région, public compris.
- Pose assise ratée au premier essai sur Red (jambes croisées en l'air) : à régler sur Red avant la série.
- Taille du paquet : la mesurer après Kanto, les dessins actuels pèsent 46 Mo avec les Pokémon.
- L'aide de PixelLab dit que les personnages restent après l'abonnement ; les télécharger au fur et à mesure quand même.

## Critères

- Red, Ondine, le Gamin et le Montagnard validés en jeu par Michaël.
- Chaque personnage de Kanto a tous les gestes demandés par le jeu, sans repli sur Red.
- Gate complet vert.
