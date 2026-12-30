# CLAUDE.md

## Projet

Pokemon Tactics : combat tactique (Pokemon × FFTA), TypeScript + Babylon.js 9, monorepo pnpm. Core découplé du
rendu. AI-playable.

## Humain

Ne code pas. Directeur créatif, architecte, reviewer ; dev web Angular/TS expérimenté, temps limité. Peut revenir
après un mois : le tableau, le graphe de mémoire et `docs/plans/` restent à jour. Claude est le dev principal,
autonome en implémentation, et valide le design avec l'humain.

## Écrire pour les agents

Tout texte qu'un agent lit (ce fichier, rules, skills, agents, docs) :
- Le texte toujours chargé (ce fichier, `rules/style.md`, les descriptions de skills et d'agents) coûte à chaque
  tour : n'y garder que ce qui change le comportement.
- Une description de skill est un déclencheur : ce qu'il est, puis une phrase par cas qui doit le lancer.
- Un skill se découpe par branche : ce que tout appel utilise reste dans `SKILL.md`, le reste va dans un fichier
  voisin derrière un pointeur qui dit quand le lire.
- Corps = étapes ordonnées, chacune finissant sur un critère vérifiable, puis la référence.
- Écrire le comportement voulu ; une interdiction n'est qu'un garde-fou à côté.
- Source unique : ne jamais répéter un script, une config ou un autre doc ; écrire ce que la lecture du code ne
  montre pas (convention, raison d'un choix, piège).
- Pas de récit d'incident : la raison tient en une proposition, l'histoire va au graphe.
- En français, sans tiret cadratin (hook). Règles de domaine : `.claude/rules/*.md` avec `paths:` en liste YAML.
- Sources : méthode agents de l'humain (`~/Documents/claude-assistant/docs/methode-agents-2026-11-02.md`).

## Où lire quoi

Le reste-à-faire vit dans le tableau Backlog.md, la mémoire des agents dans un graphe SQLite : `STATUS.md`,
`docs/decisions.md`, `docs/next.md`, `docs/backlog*.md`, `docs/implementations.md`, `docs/test-plan.md` n'existent
plus et ne se recréent jamais.

| Où | Quand |
|---|---|
| Tableau : `scripts/backlog …` (jamais `backlog` seul ni le MCP), http://127.0.0.1:6421 | Reprise, quoi faire, retours des joueurs (carte `-l retour` dès qu'il en relaie un), questions à l'humain, recettes en attente. Avant une action dessus : `scripts/backlog instructions overview`, puis le guide de l'action |
| `node scripts/memory/query.mjs "2-4 mots-clés"` (`--open <nom>`, `--type <type>`, `--stats`) | Décisions (anciennes et nouvelles), historique, recettes, plans clos |
| Graphe, entités `réflexion` | Avant un pattern d'attaque |
| Graphe, entités `recette` | Avant de valider un changement de rendu, avant release |
| Graphe, entité `plan-196` | Avant télémétrie, Worker Cloudflare, `pnpm stats` |
| `.claude/deferred-findings.md` | Avant de modifier un fichier ou dossier (grep son chemin) ; y ajouter une ligne pour tout problème laissé de côté |
| `packages/data` | Roster, movesets, moves, talents (source de vérité, jamais recopiée) |
| `docs/game-design.md` | Avant une mécanique de jeu |
| `docs/aventure.md` | Avant de parler du solo, du mode Aventure ou de la carte du monde (arrêté, idées, ouvert, recherches) |
| `docs/architecture.md` | Avant de créer un fichier ou package, de changer la structure |
| `docs/roadmap.md` · `docs/plans/` | Quoi faire ensuite · plan en cours avant de coder |
| `docs/methodology.md` | Workflow, parallélisme des agents |
| `docs/ai-system.md` · `docs/abilities-system.md` | Avant de toucher l'IA · un talent |
| `docs/design-system.md` | Avant couleurs, depths, constantes visuelles |
| `docs/isometric-height-rendering.md` · `docs/babylon/` | Avant rendu iso, picking, multi-niveaux · avant le renderer Babylon |
| `docs/tileset-mapping.md` · `docs/references.md` | Tileset des cartes `.tmj` restantes · comment c'est résolu ailleurs |
| `scripts/maps/METHODE.md` | Avant de dessiner une carte |
| `docs/multiplayer.md` | Avant tout code réseau : P2P, protocole, `NETWORK_VERSION`, déterminisme |

Lire le fichier pertinent au moment pertinent, jamais tout.

## Principes

- Core découplé : zéro dépendance UI (`.claude/rules/core.md`).
- Tests pendant le dev pour la mécanique pure du core seulement ; tout le reste (UI, rendu, IA, e2e) après la
  recette humaine, au menu.
- Petit, incrémental, sans sur-ingénierie ; TypeScript strict, pas de `any` ni de `as` abusif.

## Conventions

- **Noms FR officiels, règle dure** : face à l'humain (texte, tableaux, menus, listes), moves, talents et
  Pokemon portent leur nom FR officiel (`Lame de Roche`, `Provoc`, `Florizarre`), l'ID anglais seulement entre
  parenthèses si besoin. Source : `packages/data/reference/moves.json` (`names.fr`), `packages/data/src/i18n/*.fr.json`.
- Code en anglais, doc en français. Noms sans abréviation (`traversalContext`). Edit plutôt que Write.
- Linter Biome : jamais désactiver une règle sans accord, présenter les options. Zéro code mort.
- Commits : conventional commits, titre seul, court, un scope max sinon aucun. Commit et push directs, sans
  proposer le message, mais seulement au menu de finalisation.
- Plans : `docs/plans/xxx-name.md`, numérotés, statut en en-tête.

## Interdits (hook, `deny` ou `.gitignore`)

- Git destructeur (checkout, reset, restore, clean, rm, mv, branch -d, tag -d, stash drop, merge). Autorisés : `git rebase`
  (intégration worktree → main), `git merge --ff-only`.
- Install global, config nvm/npm.
- Commiter les sources d'assets non libres : seul le paquet empaqueté est commité (`sprites-*.bin`,
  `item-icons.png`, `move-effects.png`).
- Carte ou brouillon au tableau sans accord explicite de l'humain (préfixe `PT_ACCORD=1`), sauf question
  (`-s "Question pour toi"`) ou retour qu'il relaie (`-l retour`). Claude ne passe jamais une carte en « Validé » (aucun garde-fou :
  à tenir soi-même).

Avant de toucher tsconfig, module resolution, structure ou dépendances : consulter l'humain. Recherches,
décisions et contexte vont dans le dépôt (graphe, docs), jamais dans la mémoire de Claude.

## Workflow : deux arrêts

`/next` (choix) → plan → dev d'un trait → **arrêt 1** « Tu testes ? » → `/recette` → **arrêt 2** `/menu`.
Aucun autre arrêt, sauf le coupe-circuit de dérive de plan. Détail : skill `/next` jusqu'à l'arrêt 1, skill
`/menu` pour l'arrêt 2 (l'humain peut l'appeler à tout moment par `/menu` ou le mot `menu`).

## Agents

Claude lance les agents sans attendre qu'on le demande : asset → `asset-manager`, données → `data-miner`, tests
→ `test-writer`. Proposer avant : `visual-tester`, `debugger`, `best-practices`, `performance-profiler`,
`publisher`. Chaque délégation nomme son modèle (haiku mécanique, sonnet bien spécifié, opus
raisonnement dur). Un agent long à la fois au premier plan, les autres en arrière-plan. Parallélisme :
`docs/methodology.md`.

Skills : Claude et ses sous-agents choisissent et lancent eux-mêmes les skills (maison et plugins), sans
demander à l'humain ni lui faire taper une commande. Une seule skill par déclencheur : un bug → `bug`, une revue
→ `relire-code` (le `/code-review` intégré et `revise-claude-md` sont refusés dans `.claude/settings.json`).
`claude-md-improver` audite ce fichier selon « Écrire pour les agents », qui prime sur ses modèles.

## Gate et e2e

`/ci-gate fast` pour itérer ; `/ci-gate full` bloquant avant commit si le lot touche du code (règle de
`/commit`). La suite e2e complète tourne sur GitHub après le push et ne bloque jamais : ne jamais l'attendre ;
verdict par `/e2e-status`. Pas de `/publish` sur un rouge.
