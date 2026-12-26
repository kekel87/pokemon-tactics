# Plan 340 : ce qui manque encore au mode Combat

Statut : codé (2026-12-26), à recetter. Branche `manques-combat`, partie de 24c901d6.

## Ce que tu verras à l'écran

- Un porteur de Grosses Bottes marche sur Picots, Pics Toxik, Piège de Roc et Toile Gluante sans rien subir.
- Grosse Racine soigne aussi plus avec Vampigraine, Racines, Anneau Hydro et Vole-Force.
- Garde Magik protège de la tempête de sable, de Malédiction, d'Étreinte et consorts, des pièges, de Boue Noire et de Piquants.
- Envelocape, Voile Sable, Baigne Sable et Force Sable ne souffrent plus de la tempête de sable.
- Regard Vif et Lumiattirance ignorent l'Esquive de la cible ; Benêt résiste à Provoc.
- Absorbe-Volt et Paratonnerre absorbent aussi Cage Éclair, Torche absorbe aussi Feu Follet.
- Téméraire renforce Pied Voltige et Talon Marteau ; Phobique gagne en Vitesse face à Intimidation.
- Un talent comme Vaccin ou Insomnia, reçu en plein combat, guérit le statut déjà là.
- Magnépiège ne retient plus un type Spectre ni un porteur de Carapace Mue.
- Cheniselle Cape Déchet apprend Miroi-Tir. 38 capacités n'affichent plus « ne peut pas être utilisée ».

## Comptes

| | Référence | Jouables avant | Jouables après |
|---|---|---|---|
| Capacités | 850 | 756 | 757 |
| Talents | 315 | 297 | 297 |
| Objets | 996 | 317 | 317 |
| Espèces (stades finaux) | 1025 (575) | 981 (540) | 981 (540) |
| Formes | 308 | 249 | 249 |

Rien d'utile ne manquait en entier, à part Miroi-Tir. Le travail utile était dans l'à moitié codé.
Le détail, une ligne par manque, est dans `~/.cache/pokemon-tactics-brouillons/manques-combat/inventaire.md`.

## Sources

Champions, puis Showdown : `packages/data/.cache`, et les textes et objets publics de Showdown. Les capacités ont été
comparées par script, les talents et les objets codés relus face à leur texte. Aucune décision contraire au graphe.

## Ce qui reste, par raison

- **Sprite absent** : 32 stades finaux, dont 9 présents dans Champions (Flamoutan, Flotoutan, Némélios, Gouroutan,
  M. Glaquette, Hexadron, Tapatoès, Dogrino, Cléopsytra), leurs capacités, leurs talents et des formes.
- **Refusé ou reporté** : Puissance Cachée, Zarbi, Queulorior (`decision-1265`, `decision-1272`), Jus de Baie (plan 256).
- **Hors périmètre** : `decision-422` et plan 314.
- **Absent des jeux récents et appris par personne** : le gros des capacités restantes.
- **Sans effet en combat** : argent, expérience, évolution, objets de sac.

## Choix par défaut, à valider

1. Embargo n'est pas codé : seuls Rattata et Rattatac d'Alola l'apprennent, et il demande un nouvel état affiché.
2. Grosse Racine suit la liste de Showdown ; la `decision-549` ne parlait que des capacités qui drainent.
3. Grosses Bottes : un type Poison qui en porte absorbe toujours les Pics Toxik.

## Écarts vus, non codés (chiffres ou règles existantes)

| Écart | Chez nous | Vrais jeux | Défaut conseillé |
|---|---|---|---|
| Paratonnerre, Lavabo | Atq. Spé. +1 et soin d'un quart | Atq. Spé. +1 seule | suivre les jeux |
| Peau Miracle | précision divisée par deux | précision fixée à 50 % | suivre les jeux |
| Voile Sable, Rideau Neige | un cran d'Esquive | précision ×0,8 | garder |
| Bande Étreinte | dégâts du piège doublés (1/4) | 1/6 | suivre les jeux |
| Poudre Métal | Défense et Déf. Spé. ×1,5 | Défense ×2 | suivre les jeux |
| Dé Pipé | toujours 5 coups | 4 ou 5 coups | garder, plus lisible |
