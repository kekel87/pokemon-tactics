# Plan 336 : Aventure, la bicyclette pour aller plus vite

**Statut : proposition à l'essai, codée, pas validée** · Branche `bicyclette` · Répond au point 1 de TACHE-4 ·
Contexte : `decision-1248` (une seule vitesse à pied, la course au clavier retirée, ×1,5 jugé trop rapide).

## Ce que tu verras à l'écran

- Une fois la Bicyclette reçue, un bouton « Prendre le vélo » apparaît à côté du Menu de la carte.
- À vélo, Red va deux fois plus vite sur les chemins où il est déjà passé. Ailleurs et sur l'eau, rien ne change.
- Le même bouton devient « Descendre du vélo » ; il marche aussi en plein trajet, au doigt, à la souris, au clavier
  (Maj + Tab) et à la manette (Y).
- Red garde son sprite : seuls ses pas s'accélèrent.
- À pied, la vitesse est celle d'aujourd'hui. On commence à pied : rien ne va plus vite sans que tu le demandes.

## Où on la reçoit

| Région | Lieu | Condition | Source lue |
|---|---|---|---|
| Kanto | Magasin de vélos d'Azuria | le bon du Fan Club Pokémon de Carmin sur Mer | Poképédia, « Bicyclette » |
| Johto | Magasin de vélos de Doublonville | aucune | Bulbapedia, « Goldenrod City » |
| Hoenn | Magasin de vélos de Lavandia | aucune | `pret/pokeemerald`, `MauvilleCity_BikeShop` |
| Sinnoh | Vestigion | immeuble de la Team Galaxie libéré (déjà dans la trame) | Poképédia, « Bicyclette » |
| Unys | Méanville, le vieil homme de la Pension | la Team Plasma battue | Bulbapedia, « Nimbasa City » |
| Kalos | Magasin de vélos de Relifac-le-Haut | aucune | Bulbapedia, « Cyllage City » |
| Galar | Route 5, le cycliste | la Team Yell battue (déjà dans la trame) | plan 332 |
| Alola | aucun vélo : la monture | grande épreuve de Pectorius, qui prête Tauros | Bulbapedia, « Iki Town » |
| Paldea | aucun vélo : la monture | la Chasse aux Trésors, quand le joueur monte Koraidon | Bulbapedia, « Arven » |

Kalos a bien une Bicyclette, en plus des rollers : la leçon de rollers reste écartée (plan 330).

## Règles

- **Un seul mécanisme** : `RIDE_SPEED_FACTOR` (`packages/core/src/adventure/travel-rules.ts`), la seule valeur à
  changer pour aller moins vite.
- **Déjà parcouru** : les deux étapes d'une liaison ont été atteintes (`visited` dans la sauvegarde, par région).
- **Dans les autres régions**, elle suit le joueur ; les magasins ne la proposent plus. À l'arrivée, seule la ville de
  départ est connue : la nouvelle région se découvre à la vitesse de la marche.
- **Un mot par engin** : « vélo » dès qu'on a la Bicyclette, sinon « monture ».
- **Anciennes parties** : celle qui a passé la ville du vélo l'a en s'ouvrant. Elle n'a pas noté ses étapes : toute la
  zone ouverte à ce moment compte comme parcourue, une fois.
- La Bicyclette n'est pas au Sac : elle a son bouton, et le dépôt n'a pas son icône.

## Mesures (navigateur sans fenêtre, 60 images par seconde)

| Trajet | À pied | À vélo |
|---|---|---|
| Azuria à Carmin sur Mer | 2,99 s | 1,49 s |
| Carmin sur Mer à Argenta, 19 étapes | 8,49 s | 4,27 s |
| Unionpolis à la Route 207, téléphone 667 × 375 | 2,33 s | 1,17 s |

La caméra rattrape Red deux fois plus vite à vélo : il reste au même écart du centre qu'à pied (17 px au zoom ×1,
69 px au zoom ×4, le plus fort). Au zoom ×4 il avance de 15 px par image au plus, contre 7 à pied.

## Critères

- [x] Obtenir, rouler, descendre en route, revenir à pied, à 1280 × 720 ; bouton au doigt à 667 × 375 et 568 × 320.
- [x] Un chemin jamais parcouru prend le même temps à vélo qu'à pied.
- [x] Les deux vraies parties anciennes du dépôt s'ouvrent et reçoivent la Bicyclette.
- [x] Robot : mêmes combats qu'avant dans la trame (Kanto, Sinnoh, Kalos).
- [ ] Recette de l'humain : le ×2 est-il agréable, faut-il moins ?

## Pour l'essayer

`?aventure=1&sauvegarde=carmin` : le Fan Club, puis Azuria. `sinnoh-kimera` l'a déjà, `paldea-chasse` a la monture.
