# Plan 309 : Aventure, l'écran du Pokédex

**Réuni avec les plans 308, 310 et 311 sur la branche `aventure-lots`**, d'où se fait la recette.

**Statut : codé, recette à faire** · Branche `aventure-pokedex` · Suite du plan 259 (« Pokédex vus / capturés »).

## Ce que tu verras à l'écran

- Une fois le Pokédex reçu du Prof. Chen, le Menu de la carte propose « Pokédex » entre « Sac » et
  « Exporter la sauvegarde ».
- Un panneau au style de Équipe et Sac : en tête le titre, « N vus, M capturés sur 151 » et « Fermer », qui
  restent en place pendant que la liste défile.
- Une case par espèce de Kanto, de 001 à 151 : inconnue, son numéro et « ??? » ; vue, son portrait et son
  nom ; capturée, en plus « ✓ Capturé » et un cadre clair plus épais.
- Le Sac ne montre plus ni la ligne de comptage ni l'objet rare « Pokédex ».
- À la manette, Start ouvre le Menu de la carte (X garde le menu du lieu) ; la légende le dit.
- Le bouton « Menu » est en haut à droite, à côté du zoom : au milieu, il cachait le nom du lieu au nord de Red.
- Un panneau ouvert (Menu, Équipe, Sac, Pokédex, Boutique) garde les flèches et la croix.
- Une évolution en chaîne (Chenipan vers Papilusion) inscrit aussi la forme traversée (Chrysacier).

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
- La commande « menu » (Start, la même qu'en combat) ouvre le Menu et non plus le menu du lieu, qui reste
  sur la cible suivante (Tab, X). Elle n'a pas de touche clavier par défaut et aucune n'est ajoutée : au
  clavier, Maj+Tab mène au bouton « Menu », Entrée l'ouvre. La ligne « Menu » de la légende ne s'affiche au
  clavier que si le joueur lui a lié une touche.
- Une évolution de 2e génération (Nostenfer, Leuphorie) n'a pas de case : le Pokédex s'arrête à 151.
- Une partie d'avant le Pokédex se remplit au chargement avec l'équipe et le PC ; les formes d'avant leurs
  évolutions passées ne se retrouvent pas.
- Les sauvegardes de test créent les Pokémon déjà évolués : `azuria` montre Reptincel capturé et Salamèche
  inconnu. En partie réelle, le starter s'inscrit dès qu'il est choisi.

## Vérification

- Tests : `adventure/campaign/pokedex.test.ts` (151 entrées, inconnue, vue, capturée) et
  `adventure/story/adventure-panels.test.ts` (entrée absente sans Pokédex, Sac sans Pokédex, les trois états à
  l'écran, flèches retenues dans le panneau, fermeture), sur un faux DOM minimal (`testing/dom-stub.ts`) ;
  `adventure/world-map/world-map-commands.test.ts` (commande menu) ; évolution en chaîne et ancienne partie
  dans `adventure-combat.test.ts` et `adventure-store.test.ts`.
- Manette simulée en 568 × 320 et 1920 × 1080 : X, Start, B, puis Équipe, Sac et Pokédex parcourus à la croix
  sans que le focus sorte du panneau ; au clavier, Maj+Tab puis Entrée ouvre le Menu.
- Navigateur sans fenêtre, sauvegarde `azuria` complétée de quelques espèces vues, en 568 × 320 (tactile),
  1920 × 1080 et 2560 × 1440 : aucun débordement horizontal, « Fermer » de 30 px de haut en tactile, défilement
  au doigt et à la molette, flèches ligne par ligne, Échap, croix et B d'une manette simulée.
- Pas de gate complet ni d'e2e (consigne pour les lots Aventure).

## Laissé de côté

- Refonte visuelle des panneaux Menu, Équipe, Sac et Pokédex (autre carte).
- Manette physique, téléphone réel et lisibilité 4K à l'œil.

## Recette

Serveur de dev du worktree (port 5224), puis « Aventure ».

1. **Avant et après le colis** : `?aventure=1&sauvegarde=apres-labo` : le Menu n'a pas de « Pokédex ».
   `?aventure=1&sauvegarde=azuria` : il l'a ; le Sac n'en parle plus.
2. **Lire et parcourir** (`azuria`) : ouvrir le Pokédex, repérer une capturée et une inconnue, défiler à la
   molette, aux flèches, à la manette et au doigt, fermer par « Fermer », Échap et B. Gagner ensuite un combat
   sauvage contre une espèce nouvelle : « vus » augmente.
3. **Tout à la manette** (`azuria`) : Start ouvre le Menu, A entre dans Équipe, Sac puis Pokédex ; la croix
   ne sort pas du panneau, haut depuis la première rangée arrive sur « Fermer » ; B ferme ; X ouvre toujours
   le menu du lieu.
