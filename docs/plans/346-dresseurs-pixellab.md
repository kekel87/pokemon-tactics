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

1. **Essai de réglage** : Red complet, puis Ondine et le Gamin, montrés en jeu à Michaël. Rien d'autre avant son accord.
2. **Kanto, 43 personnages qui paraissent sur une carte de combat** : Red, Blue, Pierre, Ondine, Major Bob, Erika,
   Koga, Morgane, Auguste, Giovanni, Olga, Aldo, Agatha, Peter, puis les classes de route de la plus fréquente à la
   plus rare. Elles forment aussi le public.
3. **Johto**, puis les régions suivantes, selon ce qu'il reste de générations.

Les personnages vus seulement en portrait (Professeur Chen, Maman, Infirmière, Vendeur, Léo, M. Fuji) ne sont pas faits.

## Risques

- Deux styles côte à côte tant qu'une région n'est pas finie : basculer région par région, public compris.
- Pose assise ratée au premier essai sur Red (jambes croisées en l'air) : à régler sur Red avant la série.
- Taille du paquet : la mesurer après Kanto, les dessins actuels pèsent 46 Mo avec les Pokémon.
- Sauvegarder chaque personnage téléchargé hors de PixelLab : rien ne dit que l'accès reste après l'abonnement.

## Critères

- Red, Ondine et le Gamin validés en jeu par Michaël.
- Chaque personnage de Kanto a tous les gestes demandés par le jeu, sans repli sur Red.
- Gate complet vert.
