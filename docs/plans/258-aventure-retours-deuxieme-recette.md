# Plan 258 : Aventure, retours de la deuxième recette

**Statut : in-progress** · Branche `aventure-jouable` · Suite du plan 255. Retours de l'humain du 2026-12-08
(graphe, entités `retour-aventure-*`), codés en autonomie pendant son absence : chaque choix de design non
évident est rangé sous « À valider par Michaël » au lieu d'une question.

Déjà traités avant ce plan (commits WIP du plan 255) : sauvegardes de test, dialogue de hauteur constante,
objet en combat (orientation, geste, icône).

## Ce que tu verras à l'écran

1. **Carte du monde bloquée** : les lieux encore inaccessibles (au-delà de la tranche jouable ou derrière un
   verrou de la trame) sont assombris ; cliquer dessus dit pourquoi, sans faire partir Red.
2. **Menu de la carte** : un bouton « Menu » remplace « Exporter la sauvegarde » ; il ouvre Équipe, Sac,
   Sauvegarde (exporter) et Retour au titre.
3. **Quêtes** : un point d'exclamation au-dessus du lieu de la prochaine étape de la trame ; à Jadielle, le colis
   se reçoit en ouvrant la Boutique depuis le menu du lieu, plus en arrivant en ville.
4. **Entrée en combat** : contre un sauvage, un flash et une transition, avec la musique de combat qui démarre
   pendant la transition ; contre un dresseur, un « ! » au-dessus de Red puis la transition. Une musique de
   victoire joue sur l'écran de fin.
5. **Capture** : Red lance vraiment une Poké Ball (arc de la main jusqu'au sauvage), à 3 cases au plus ; la ball
   tremble une fois par secousse ; en visant, la chance de capture s'affiche.
6. **Expérience en fin de combat** : l'écran de fin montre l'XP gagnée et les niveaux pris par Pokémon ; une
   nouvelle capacité s'apprend, ou remplace une capacité au choix quand le Pokémon en connaît déjà 4.
7. **Bustes** : l'Infirmière Joëlle au Centre et le vendeur à la Boutique, au lieu de deux dresseurs génériques.

## Lots

| Lot | Retour | Fichiers principaux |
|---|---|---|
| A | `retour-aventure-blocage-carte` | `adventure/story/storyline.ts`, `ui/dom/screens/world-map-screen.ts`, rendu de la carte |
| B | `retour-aventure-menus` | `ui/dom/screens/world-map-screen.ts`, `adventure/story/adventure-panels.ts` |
| C | `retour-aventure-quetes` | `adventure/story/storyline.ts`, `adventure-director.ts`, carte |
| D | `retour-aventure-entree-en-combat` | écran de carte, `audio/`, écran de fin |
| E | `retour-aventure-capture` | `core` (portée), orchestrateur, rendu Babylon |
| F | `retour-aventure-xp-fin-combat` | `adventure/campaign/adventure-combat.ts`, écran de fin |
| G | `retour-aventure-sprites-vendeur-infirmiere` | `scripts/pack-trainer-portraits.ts`, planche des portraits |

Critère de chaque lot : tests et typecheck verts, un commit WIP local, le retour soldé au graphe.

## À valider par Michaël

1. Lot A, ce que veut dire « bloquer la progression sur la map » : compris comme « montrer d'avance où l'on ne
   peut pas aller ». Les lieux injoignables depuis Red (verrous de la trame suivis sur la carte) sont grisés et
   pâlis, leurs étiquettes restent lisibles ; un clic dit le verrou rencontré en premier sur le chemin, sans
   faire partir Red. Les dresseurs ne grisent rien : ils se combattent.
2. Lot G, le vendeur : aucun buste 80×80 du vendeur en tablier bleu n'existe chez Showdown (ses `clerk` sont
   tous la classe Employé en costume) ; le seul vrai vendeur trouvé est un sprite de carte 32×32 en style
   chibi (Bulbapedia, `Poké Mart Clerk OD.png`). Le buste reste l'Employé en attendant un choix : garder,
   prendre le sprite 32×32, ou le fabriquer (`/dresseur` ou `image-locale`).

3. Lot B : la barre de la carte n'a plus qu'un bouton « Menu » (Équipe, Sac, Exporter la sauvegarde, Fermer).
   L'affichage d'Équipe et de Sac est inchangé : « à revoir » sans plus de détail, à préciser.

4. Lot C : le colis se reçoit en ouvrant la Boutique de Jadielle (plus à l'arrivée en ville) et se remet par
   l'action « Labo » de Bourg Palette. Le « ! » suit la trame : Jadielle, puis Bourg Palette, puis la ville du
   champion du prochain badge ; rien au-delà de la tranche jouable.

5. Lot D, les musiques : contre un sauvage, le thème des sauvages de Noir et Blanc (PokeRogue
   `battle_wild`) ; à la victoire, celui des dresseurs de Noir et Blanc, ou celui des champions contre un
   champion (PokeRogue `bw/victory_*`, bouclés en entier faute de point de boucle). Les trois ne sont
   proposés ni au choix de musique ni au pot-pourri. Durées : 600 ms de flashs, 700 ms de « ! », 450 ms
   de volet.

6. Lot E : la ball est l'icône de l'objet, qui vole en arc (520 ms) et se pose devant le sauvage ; le
   sauvage disparaît dedans, la ball tremble une fois par secousse vue (0 à 3), puis le relâche avec un
   flash ou le garde. La chance de capture s'affiche en pourcentage au-dessus du sauvage visé, à la place
   de l'estimation de dégâts.

7. Lot F : le panneau de fin montre l'XP, l'argent, et pour chaque Pokémon debout sa barre d'XP qui se
   remplit, ses niveaux pris, les capacités apprises et celles qu'il veut apprendre. Le choix de la
   capacité à oublier et les évolutions restent sur la carte, juste après (un panneau qui demande un
   choix par Pokémon serait plus lourd que le dialogue existant). Les CT n'existent pas encore : rien
   à remplacer de ce côté.
8. Lot E, vu en jeu : le texte « La ball a lâché ! » partait avant le lancer ; il part maintenant une
   fois la ball disparue.
9. Lot B, affichage : Équipe en cartes (types, PV en vert, jaune, rouge, fine barre d'XP, capacités
   colorées par type), Sac rangé en Soins, Poké Balls, Objets rares, avec l'effet de chaque objet, et
   une rangée des huit badges de Kanto, en creux tant qu'ils manquent. Le retour ne disait pas quoi
   revoir : c'est une proposition.

## À recetter

Serveur de dev lancé ; `?aventure=1` ouvre le verrou, `&sauvegarde=<nom>` charge une sauvegarde de test
(`apres-labo`, `colis-livre`, `argenta`, `azuria`, `&starter=bulbasaur|squirtle` en option), puis bouton
Aventure.

1. Carte bloquée : `?aventure=1&sauvegarde=argenta`. Les lieux après la Route 3 sont gris ; cliquer dessus
   fait dire pourquoi on ne peut pas encore y aller.
2. Menu : n'importe quelle sauvegarde, bouton « Menu » en haut de la carte : Équipe, Sac, Exporter la
   sauvegarde, Fermer ; aux flèches et à la souris.
3. Quêtes : `?aventure=1&sauvegarde=apres-labo`. Un « ! » au-dessus de Jadielle ; clic droit sur Jadielle,
   Boutique : le vendeur donne le colis ; le « ! » passe à Bourg Palette ; action « Labo » : Chen le prend.
4. Sauvage : sur `apres-labo`, aller sur la Route 1, clic droit, « Chercher des Pokémon » : flashs blancs,
   volet noir, thème des sauvages dès la carte, qui continue dans le combat.
5. Dresseur : Nouvelle partie jusqu'au combat du labo, ou `argenta` puis l'arène : « ! » au-dessus de Red,
   volet, thème du dresseur ou du champion.
6. Victoire : gagner un combat : thème de victoire (celui des champions contre Pierre), panneau avec l'XP,
   la barre qui se remplit, les niveaux et capacités ; la carte ne répète que les choix et évolutions.
7. Capture : sur la Route 1 avec des Poké Balls (en acheter à Jadielle sur `colis-livre`) : en visant, le
   pourcentage au-dessus du sauvage ; portée 3 cases ; la ball part de la main de Red en arc, avale le
   sauvage, tremble, puis « La ball a lâché ! » ou « Capturé ! » une fois retombée.
9. Équipe et Sac : `?aventure=1&sauvegarde=azuria`, Menu, Équipe puis Sac : cartes en deux colonnes,
   survol de la barre d'XP (XP avant le niveau suivant), badges en rangée.
8. Objet : Potion sur un allié blessé : Red se tourne vers lui, fait son geste, l'icône monte au-dessus.

## Avancement

- Lot A fait (commit 8dccd61a) : `lockedNodes` dans `storyline.ts` (testé), abonnement `onAdventureChanged`
  du store, `locked` et `lockedGuard` de la scène, `dimIfLocked` du rendu. Vu sur la sauvegarde `argenta`.
- Lot G à moitié (commit 58df24b4) : Infirmière Joëlle (Showdown `pokemoncenterlady`, kyledove) ; vendeur
  ouvert, voir « À valider » 2.
- Lot B fait : `AdventurePanels.main`, bouton « Menu » de la carte ; vu à la souris et aux flèches.
- Lot C fait : `questAt` et `nextQuestNode` dans `storyline.ts` (testés), colis par la Boutique et remise par
  l'action Labo dans `adventure-director.ts`, `drawQuestMark` du rendu. « ! » vu au-dessus de Jadielle sur la
  sauvegarde `apres-labo`.
- Lot D fait : `encounter-intro.ts` (flashs, « ! » au-dessus de Red, volet), `continueBattleMusic` qui laisse
  le thème lancé sur la carte continuer dans le combat, `victoryMusicOf` (testé) et thème de victoire dans
  `combat-screen.ts`. Vu au navigateur : le « ! » contre le rival, les flashs et le volet contre un Roucool,
  le thème des sauvages chargé. Le thème de victoire n'a pas été entendu en jeu.
- Lot E fait : `BALL_RANGE` à 3 (testé), `ballCaptureChance` exporté du core (testé), `throwBall` du port
  `BoardView` et de la scène Babylon (arc, secousses), lancer et chance de capture dans l'orchestrateur
  (deux tests).
- Lot F fait : `buildOutcomeRewards` (testé) applique le bilan à une copie de la sauvegarde au moment de
  la victoire, `BattleOutcomeRewards` du port, bloc des gains dans `battle-chrome.ts` ; la carte ne
  répète plus l'XP, les niveaux, les capacités apprises ni l'argent. Vu sur une page d'aperçu à 1280 et
  568 de large, pas encore dans un vrai combat gagné.
- Lot B, affichage d'Équipe et de Sac refait (proposition, « À valider » 9).
