# Plan 309 : Aventure, l'écran du Pokédex

**Statut : codé, recette à faire** · Branche `aventure-pokedex` · Suite du plan 259 (« Pokédex vus / capturés »).

## Ce que tu verras à l'écran

- Une fois le Pokédex reçu du Prof. Chen, le Menu de la carte propose « Pokédex » entre « Sac » et
  « Exporter la sauvegarde ».
- Un panneau au style de Équipe et Sac : en tête le titre, « N vus, M capturés sur 151 » et « Fermer », qui
  restent en place pendant que la liste défile.
- Une case par espèce de Kanto, de 001 à 151 : inconnue, son numéro et « ??? » ; vue, son portrait et son
  nom ; capturée, en plus « ✓ Capturé » et un cadre clair plus épais.
- Le Sac ne montre plus ni la ligne de comptage ni l'objet rare « Pokédex ».

## Choix par défaut

- « La ligne du Sac » couvre les deux lignes : le comptage et l'objet rare sans icône. La sauvegarde ne change
  pas, `pokedex` reste dans `keyItems`.
- Les compteurs comptent les cases de la liste ; une espèce capturée compte aussi comme vue.
- Pas de fiche par espèce, pas de filtre, pas de recherche, pas d'icône.
- Chaque case prend le focus sans rien déclencher : c'est ce qui permet aux flèches et à la manette de
  parcourir la liste.
- La légende des contrôles de la carte se range tant que le Pokédex est ouvert : en 568 × 320 elle passait
  par-dessus la liste.
- Panneau fermé par « Fermer », Échap ou B, comme les autres.

## Vérification

- Tests : `adventure/campaign/pokedex.test.ts` (151 entrées, inconnue, vue, capturée) et
  `adventure/story/adventure-panels.test.ts` (entrée absente sans Pokédex, Sac sans Pokédex, les trois états à
  l'écran, fermeture), sur un faux DOM minimal (`testing/dom-stub.ts`).
- Navigateur sans fenêtre, sauvegarde `azuria` complétée de quelques espèces vues, en 568 × 320 (tactile),
  1920 × 1080 et 2560 × 1440 : aucun débordement horizontal, « Fermer » de 30 px de haut en tactile, défilement
  au doigt et à la molette, flèches ligne par ligne, Échap, croix et B d'une manette simulée.
- Pas de gate complet ni d'e2e (consigne pour les lots Aventure).

## Laissé de côté

- Refonte visuelle des panneaux Menu, Équipe, Sac et Pokédex (autre carte).
- Depuis la première rangée, la flèche haut vise le bouton « Menu » de la carte, derrière le panneau, puis
  « Retour » : la navigation spatiale de la carte ne s'enferme pas dans les panneaux. Vrai aussi des autres.
- Manette physique, téléphone réel et lisibilité 4K à l'œil.

## Recette

Serveur de dev du worktree (port 5224), puis « Aventure ».

1. **Avant et après le colis** : `?aventure=1&sauvegarde=apres-labo` : le Menu n'a pas de « Pokédex ».
   `?aventure=1&sauvegarde=azuria` : il l'a ; le Sac n'en parle plus.
2. **Lire et parcourir** (`azuria`) : ouvrir le Pokédex, repérer une capturée et une inconnue, défiler à la
   molette, aux flèches, à la manette et au doigt, fermer par « Fermer », Échap et B. Gagner ensuite un combat
   sauvage contre une espèce nouvelle : « vus » augmente.
