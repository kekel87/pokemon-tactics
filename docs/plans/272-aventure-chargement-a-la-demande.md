# Plan 272 : écrans Aventure et Carte chargés à l'ouverture

**Statut** : dev fini, à valider par Michaël

**Ouvert le** : 2026-12-22, carte TACHE-30 (critère 1 seulement). Branche `aventure-chargement`, **partie de
`aventure-jouable`** (non fusionnée), locale comme elle.

## Ce que tu verras à l'écran

- Rien de différent : le menu, l'Aventure et la carte s'ouvrent comme avant.
- Si le code de l'Aventure ne se télécharge pas (coupure réseau), le menu reste affiché au lieu d'un écran vide.

## Mesure (construction de production, Ko gzippés chargés au démarrage, hors moteur Babylon)

| | Avant | Après |
|---|---|---|
| Code | 1 097,7 | 1 062,7 |
| Styles | 20,7 | 20,1 |
| Total | 1 118,5 | 1 082,8 |

35,7 Ko de moins, contre 40 à 50 estimés sur la carte : `combat-screen.ts` lit encore six modules de l'Aventure
(récompenses, dresseurs en retrait, aides du labo), qui restent donc au démarrage.

## Choix

- Le gestionnaire d'écrans construit l'écran suivant avant de quitter l'actuel, pour qu'un échec de téléchargement ne
  laisse pas un écran vide.
- `adventure.css` reste au démarrage : l'écran de combat s'en sert, et une reprise de partie y entre sans passer par
  la carte.
