---
name: cloture
description: Clôt une session : met le tableau Backlog.md à jour (cartes, questions, retours), écrit le journal `historique` au graphe, et signale les documents périmés sans les corriger. À lancer sur « fin », `/status`, la case de fin de session du menu, ou avant un compactage (« note tout », « range avant de compacter »).
user-invocable: true
---

Porte sur l'état de la session. Ce que le lot a produit (décisions, implémentations) se consigne par
`/consigner` au menu, pas ici. Tableau : `scripts/backlog` (guide `scripts/backlog instructions
task-execution`) ; graphe : `scripts/memory/README.md` et `query.mjs --help`.

## Étapes

1. Relire la session depuis la dernière clôture ou le dernier compactage : ce qui est fait (commits,
   `git log --oneline -10`, `git status --porcelain`), décisions et refus de l'humain avec leur raison,
   questions restées sans réponse, travail en cours (onglets, sous-agents), retours de joueurs relayés.
   Critère : une liste de faits, chacun avec sa source (commit, message de l'humain).
2. Ce qui n'est écrit nulle part : une décision ou un refus de l'humain absent du graphe et du plan → le
   signaler pour `/consigner` ; un retour de joueur → carte `-l retour` ; une question ouverte → carte
   `-s "Question pour toi" -a @michael`. Critère : chaque fait de l'étape 1 a sa place nommée (tableau, graphe,
   plan, commit).
3. Où on en est : chaque carte touchée dans la session a le bon statut et une note datée qui dit où elle en
   est et ce qui vient ensuite (`--append-notes`). C'est ce que `/next` lira à la reprise.
   Critère : `scripts/backlog task list -s "En cours" --plain` ne montre que du travail réellement en cours.
4. Une entité `historique-<date>-<sujet>` au graphe : date, ce qui a été fait, ce qui a été décidé en chemin
   (en renvoyant aux entités et aux cartes).
5. Documents périmés (roadmap, architecture, plans, CLAUDE.md) : les lister à l'humain, ne pas les corriger.
6. Rapport en une ligne par écriture (carte ou entité), puis les documents signalés.

## Garde-fous

- Aucune carte nouvelle hors question et retour sans accord explicite de l'humain.
- Jamais une carte en « Validé » : c'est l'humain qui valide.
- Ne documenter que ce qui est fait, chaque note datée.
