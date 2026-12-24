# Plan 311 : Aventure, tout l'après-combat sur l'écran de combat

**Réuni avec les plans 308, 309 et 310 sur la branche `aventure-lots`**, d'où se fait la recette.

**Statut : codé, recette à faire** · Branche `aventure-apres-combat` (partie d'`aventure-placement`) · TACHE-26,
retour de recette du 2026-12-11 (combat contre Pierre).

## Ce que tu verras à l'écran

1. Le dernier adversaire tombe : le combat se voile et la boîte de dialogue s'ouvre dessus. « Tu as gagné ! », la
   réplique du champion avec son portrait, puis « Tu obtiens le Badge Roche ! ».
2. Le panneau de fin s'ouvre ensuite, comme avant : expérience, argent, niveaux.
3. « Continuer » pose, toujours sur le combat, la question des capacités : « Laquelle oublier ? ».
4. La carte ne revient qu'après. Elle ne raconte plus le combat.

Page fermée avant d'avoir répondu : la carte repose la question à la prochaine ouverture de la partie. Le bandeau
« À vous » disparaît dès la fin du combat.

Souris, doigt, clavier et manette se comportent comme dans les dialogues de la carte : c'est la même boîte. Échap et B
ne quittent rien au milieu d'une phrase.

## Choix par défaut, à contester en recette

1. Ordre : dialogues, panneau, capacités, carte. « Tu as gagné ! » et « Tu as perdu… » restent la première ligne,
   même si le panneau le redit : aucun texte n'a changé.
2. Une capture (« … rejoint ton équipe ! ») et l'argent perdu dans une défaite se disent aussi avant le panneau.
3. L'évolution reste sur la carte. Un Pokémon qui apprend et évolue dans le même combat choisit donc d'abord sa
   capacité, sous son ancien nom, puis évolue : le même ordre qu'avant. Avec plusieurs Pokémon, toutes les capacités
   passent avant toutes les évolutions.
4. « Plus loin, un autre dresseur t'attend » (Arène, Océane, Ligue…) reste sur la carte : c'est le combat suivant qui
   commence, pas la fin du précédent.
5. Combat abandonné contre un dresseur : pas de panneau, mais les dialogues se jouent aussi sur le combat, et ils
   disent l'expérience et les niveaux que le panneau aurait montrés. Fuir un Pokémon sauvage sans rien avoir gagné
   ramène droit à la carte.
6. Le résultat s'écrit dans la sauvegarde dès la fin du combat, juste avant la première réplique. Avant, il
   s'écrivait au retour sur la carte : fermer la page sur le panneau annulait le combat, défaite comprise. Maintenant,
   il compte.
7. Au doigt, les boutons de la boîte de dialogue font 30 px de haut au moins, sur la carte aussi (24 avant).
8. Une capacité proposée attend dans la sauvegarde jusqu'à la réponse, et se redemande sur la carte autant de fois
   que la page se ferme. Refuser est une réponse : elle ne revient plus.
9. Le Pokémon rangé au PC entre-temps garde sa question ; elle tombe sans un mot s'il n'est plus là ou s'il connaît
   déjà la capacité. Sur la carte, il porte son nom d'après l'évolution.
10. « Continuer » est sourd 250 ms après l'ouverture du panneau, et ne répond jamais à une touche tenue ; les boutons
    des dialogues non plus. Le mode Combat ne change pas.
11. Un abandon contre un dresseur baisse la musique comme une défaite.
12. Toucher ou cliquer n'importe où dans la boîte de dialogue vaut « ▶ ». Pendant un choix, il faut toucher un bouton.
    La carte ignore les appuis pendant 250 ms après la fermeture de la boîte.
13. La boîte a la même taille de texte et de boutons sur le combat que sur la carte.
14. Le panneau de fin s'ouvre sur son titre, « Continuer » restant visible en bas. En 568 × 320, trois Pokémon
    tiennent sans défiler ; au-delà, la liste ne défile qu'au doigt ou à la molette.

## Comment c'est fait

- `adventure/story/after-battle.ts` : `AfterBattle` mène les étapes et écrit le résultat une seule fois. Aucun DOM,
  donc testé sans navigateur.
- `adventure/story/after-battle-layer.ts` pose la boîte de dialogue de la carte (`DialogueBox`) sur l'écran de combat.
  Il se charge sous le voile de chargement d'un combat d'Aventure : le mode Combat n'en paie pas le poids. S'il ne se
  charge pas, retour sur la carte, combat pas commencé.
- `AdventureSave.pendingMoves` : écrit avec le résultat, vidé réponse par réponse par `askPendingMoves`, que l'écran de
  combat et la carte partagent. Champ sans migration : une sauvegarde d'avant s'ouvre avec une liste vide.
- `guardPress` (`ui-dom/src/press-guard.ts`) : la même protection pour « Continuer » et pour la boîte de dialogue.
- `AdventureDirector.playReturn` ne garde que l'évolution et l'adversaire suivant.

## Vérification

- `adventure/story/after-battle.test.ts` : ordre des étapes contre Pierre (réplique, badge, panneau, capacités,
  carte), capacité apprise et refusée, défaites contre le rival et contre un champion, capture, fuite, abandon,
  récompense d'un lieu, résultat écrit une fois même si on redemande, page fermée sur la première ligne et sur le
  choix d'une capacité.
- Le même fichier : question reposée sur la carte après deux fermetures, Pokémon au PC, parti, ou capacité déjà connue.
- `ui-dom/src/victory-dialog.test.ts` : appui martelé, touche tenue, mode Combat inchangé, bandeau caché.
- `adventure/story/adventure-director.test.ts` : l'enchaînement de l'Océane et de la Ligue passe par les deux écrans.
- Navigateur sans fenêtre, combat contre Pierre fini par forfait de l'adversaire : clavier (1920 × 1080), doigt simulé
  (568 × 320), manette simulée (1280 × 800), souris (1024 × 768) avec page rechargée pendant le choix : victoire et
  badge gardés, une seule fois ; abandon contre Pierre (1280 × 800). Entrée tenue deux secondes et trois clics en
  160 ms sur le panneau : il reste ouvert ; question reposée après deux fermetures, puis plus après la réponse. Capture et fuite ne sont vérifiées que par les
  tests.

## Laissé de côté

- Fermer la page pendant la réplique du dresseur qui te bat à la Ligue garde les victoires déjà acquises (la remise à
  zéro s'écrit après la réplique) : c'était déjà le cas, noté dans `.claude/deferred-findings.md`.
- Pas de test e2e (consigne de l'Aventure) ; les pages e2e n'ont pas eu à changer.

## Scénarios de recette

1. `?aventure=1&sauvegarde=argenta`, « Arène » : battre le Campeur Liam, « L'affronter », puis Pierre. Sa réplique et le
   Badge Roche arrivent sur le combat, puis le panneau, puis la carte, qui ne répète rien.
2. `?aventure=1&sauvegarde=parmanie`, « Arène » : battre les trois élèves puis Koga, Roucarnage encore debout. Après
   le Badge Âme et le panneau, « Roucarnage veut apprendre Hâte » se demande sur le combat. Choisir une capacité à
   oublier, puis vérifier dans Menu, Équipe. À refaire au téléphone ou à la manette.
3. `?aventure=1&sauvegarde=argenta`, « Arène » : ouvrir le menu du combat contre le Campeur Liam et « Abandonner ».
   « Tu as perdu… » et l'argent perdu se disent sur le combat, sans panneau, puis la carte. Recharger la page pendant
   ces phrases, puis « Continuer » : la défaite compte une fois.
