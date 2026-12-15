# Plan 268 : le reste-à-faire dans un tableau Backlog.md

**Statut** : done (recette rapide validée par Michaël le 2026-12-15 ; decision-1284 à 1287, plan-268)

**Ouvert le** : 2026-12-15, mission validée par Michaël, menée par l'onglet `pokemon-backlog`.
Worktree `tableau-backlog` depuis `main` 06172c85. Outil : Backlog.md 1.57.4 (MIT), même réglage que le
tableau du jeu de la ville (statuts français, dates jj/mm/aaaa, pas de commit ni de réseau automatiques).
**Hors périmètre** : migrer les 1283 décisions du graphe, refondre le graphe, toucher au code du jeu.

## Ce que tu verras à l'écran

Un tableau sur http://127.0.0.1:6421, toujours ouvert comme celui du jeu de la ville, en six colonnes :
Question pour toi, Plus tard, À faire, En cours, À valider, Validé. « Question pour toi » montre les 6
questions ouvertes et les lots C2 et E des générations ; « À valider » les recettes qui t'attendent
(générations 5 à 9, Aventure jusqu'à la Ligue) ; les 10 retours de joueurs sont des cartes étiquetées
`retour`. Le filtre « michael » ne laisse que ce qui t'attend. Les idées sont dans l'onglet Drafts, hors du
tableau. Tu valides en glissant une carte dans « Validé ».

## Décisions de conception

1. **Où vivent les fichiers.** Le dépôt du jeu est public ; le graphe vit déjà dans un dépôt privé
   (`pokemon-tactics-private`, cloné par `memory-git-sync.sh`) parce qu'il contient du personnel. Les
   retours de joueurs et les questions aussi : `backlog/` est donc un lien symbolique, ignoré par git, vers
   `backlog/` dans ce clone privé, sauvegardé et restauré par le même hook. Bonus : un worktree n'a pas de
   `backlog/` (rien n'est versionné côté public), donc il n'existe qu'un seul tableau. Vérifié sur un dépôt
   jetable : la CLI accepte le lien.
2. **Qui écrit, d'où.** Toutes les sessions passent par `scripts/backlog`, qui pose `BACKLOG_CWD` sur le
   checkout principal (déduit de `git rev-parse --git-common-dir`), crée le lien s'il manque, puis lance la
   CLI. Depuis un worktree, la carte s'écrit donc dans le seul tableau. `check_active_branches: false`.
3. **CLI, pas MCP.** L'auteur recommande la CLI par défaut ; le MCP suit le dossier de la session, donc
   tomberait dans le worktree. Le MCP « backlog » échoue aujourd'hui (`env: node` introuvable : la CLI nvm
   passe par node, alors que le vrai programme est un binaire natif). Correctif machine, autorisé par
   Michaël au menu de plan : un lien `~/.local/bin/backlog` vers ce binaire.
4. **Ce qui va où.** Une carte par reste-à-faire vivant (tri de l'agenda : la plupart des 126 entrées sont
   de l'histoire), par retour, par question, par recette en attente. Les idées en brouillons (l'outil
   réserve le tableau au travail engagé), fragments d'un même sujet regroupés. Étiquettes = les 7 domaines
   de la roadmap, plus `retour`. Jalons = les chantiers en cours : Aventure jusqu'à la Ligue, Générations
   5 à 9. Assignation `@michael` (il doit agir) ou `@claude`.
5. **Décisions.** Toutes au graphe, anciennes et nouvelles (une seule source, rappelée aux agents par le
   hook) ; l'onglet Decisions du tableau reste vide. Tranché par Michaël au menu de plan.
6. **Le graphe** reste la mémoire des agents (historique, réflexions, recettes, décisions passées). Les
   entités migrées passent au type `migré-tableau`, avec le numéro de leur carte ; le reste de l'agenda
   reste tel quel, comme histoire.
7. **Accord de Michaël.** Créer une carte ou un brouillon reste soumis à son accord : le hook
   `block-backlog-write.py` refuse `task create` et `draft create` sans le préfixe `PT_ACCORD=1`, sauf une
   carte au statut « Question pour toi » ou étiquetée `retour` (il l'a relayée). Il refuse aussi l'édition
   directe des fichiers de `backlog/` et `backlog init`. Claude ne passe jamais une carte en « Validé ».

## Changement

1. `backlog/config.yml` (dans le clone privé) : copie du modèle du jeu de la ville, préfixe `tache`, port
   6421, statuts de décision en français, étiquettes. Document `doc-1 Mode d'emploi du tableau`.
2. `scripts/backlog` (lanceur) ; `.gitignore` : `/backlog`.
3. `memory-git-sync.sh` : ajoute `backlog/` au commit du clone privé (aujourd'hui il ne regarde que
   `memory.db`).
4. Migration par script : cartes, brouillons, jalons, puis bascule des entités migrées au graphe.
5. `CLAUDE.md` (ligne « backlog jamais recréé », table « Où lire quoi », interdits), hook
   `block-backlog-write.py`, skills `/next`, `/menu`, `/cloture`, `/consigner`, `/recette`.
6. Service utilisateur `backlog-pokemon.service` (port 6421) et lien `~/.local/bin/backlog`, posés par
   Claude (accord de Michaël au menu de plan). L'inventaire machine (`paquets.md` de l'ancien claude-fedora)
   n'existe plus : signalé à l'orchestrateur pour l'espace `machines`.

## Critères

- `scripts/backlog task list --plain`, lancé depuis le checkout principal ET depuis ce worktree, rend la
  même liste.
- Chaque retour, question ouverte, recette en attente et agenda vivant a sa carte ; chaque idée a son
  brouillon ; chaque entité migrée porte au graphe le numéro de sa carte.
- `git status` du dépôt public ne montre rien de `backlog/` ; le clone privé, si.
- Le hook refuse `scripts/backlog task create "x"` et accepte la même commande préfixée `PT_ACCORD=1`
  (sondes rejouées).
- `/next` lit l'état dans le tableau, plus dans l'agenda du graphe.
