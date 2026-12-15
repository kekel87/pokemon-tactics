---
name: next
description: Reconstitue l'état du projet depuis le tableau Backlog.md, propose 2-3 candidats et une recommandation.
---

**D'abord** : `pnpm e2e:status` — la suite e2e complète tourne en asynchrone sur GitHub et ne
bloque plus rien, donc personne ne voit son verdict si on ne le lit pas. Rouge → tu le dis en
premier, avant le tableau. Détail dans le skill `/e2e-status`.

**Ensuite** : `git fetch origin`, puis compare `main`, `origin/main` et les branches locales.
Origine de cette règle : une session est repartie sur un `main` en retard de 2 commits, a relu des
docs périmées et a commencé à réimplémenter un plan déjà livré.

## L'état vient du tableau

Le reste-à-faire est le tableau Backlog.md (plan 268), lu par `scripts/backlog`, jamais par `backlog` seul ni
par le MCP (ils tomberaient dans le worktree). Une fois par conversation, avant d'y toucher :
`scripts/backlog instructions overview`, puis le guide de l'action (`task-creation`, `task-execution`,
`task-finalization`).

```bash
scripts/backlog task list -s "En cours" --plain
scripts/backlog task list -s "À valider" --plain
scripts/backlog task list -s "Question pour toi" --plain
scripts/backlog task list -s "À faire" --sort priority --plain
scripts/backlog task list -l retour --plain
```

Chaque liste est COMPLÈTE : ne jamais conclure « rien d'ouvert » sur une recherche. `task view <id> --plain`
pour le détail. Le graphe (`node scripts/memory/query.mjs "2-4 mots-clés"`, `--open <nom>`) sert à creuser
un sujet : décisions, historique, plans clos. Ses types `agenda` et `backlog` sont fermés (histoire).

Lis ensuite, seulement si le sujet l'exige : `docs/roadmap.md` (domaines), `docs/plans/README.md` (index des
plans), et le plan lié à une carte « En cours ».

## Présente

**1. À faire maintenant** : 2-3 candidats tirés de « En cours » puis « À faire » (priorité haute d'abord),
croisés avec la roadmap, puis **une recommandation**. Une ligne par candidat, avec l'id de sa carte.

**2. T'attend** : les cartes « À valider » et « Question pour toi », puis une ligne **« Retours ouverts »** :
chaque carte `retour` pas encore « Validé », avec qui et quand. Si rien, le dire.

**3. Fait récemment** : 3 à 5 items. Croiser avec `git log -5` pour repérer les incohérences.

**4. Bloquants** : questions à trancher avant de démarrer, si applicable.

Concis : 10-15 lignes au total.

---

## Après le choix : le workflow à deux arrêts

Ce skill est la source de vérité de tout ce qui suit le choix, jusqu'à l'arrêt 1. L'arrêt 2 vit dans `/menu`.
Entre un choix et la recette, Claude ne s'arrête jamais : un arrêt de plus (fin de phase, « je continue ? »,
« je commit le plan ? ») coûte un aller-retour à l'humain, qui fait autre chose en parallèle.

1. **Le choix.** Que l'humain confirme un candidat directement ou qu'un choix sorte d'une discussion, la suite
   est la même. Ne jamais partir coder après une discussion. Si l'intention reste floue, skill `/restate` d'abord.
2. **Le plan.** La carte choisie passe « En cours » (`scripts/backlog task edit <id> -s "En cours" -a @claude`) ;
   un choix sans carte en reçoit une, au statut « En cours », avec l'accord que vaut le choix (`PT_ACCORD=1`).
   `docs/plans/xxx-name.md`, relié à la carte (`--add-doc`, `--plan "Voir docs/plans/xxx-name.md"`), avec en
   tête « Ce que tu verras à l'écran » : 3 à 5 lignes du résultat
   observable. Afficher ces lignes EN CHAT avec un seul `AskUserQuestion` : `/relire-plan` (toujours coché),
   `game-designer` (coché si mécaniques de jeu). L'humain ne lit jamais le fichier : ces lignes sont son seul
   point de contrôle avant que tout soit codé. Jamais d'option « commiter le plan » : il part avec la feature.
   Critère : l'humain a répondu au menu de plan.
3. **Le dev, d'un trait.** Tout implémenter sans reprendre la parole : pas de phase, pas de point d'étape, pas
   de commit intermédiaire. Pendant le dev : le code, les tests unitaires du core (mécanique pure : dégâts,
   règles, traversée), `typecheck`, la passe multi-entrée mesurée si un contrôle d'interface bouge, puis
   `/simplify` en dernier, avant la recette (ce qu'il réécrit est ainsi couvert par la recette). Pas pendant
   le dev : `/ci-gate`, `pnpm build`, e2e, tests hors core, lint de finition, commits ; ce sont des cases du
   menu. Critère : `typecheck` vert, tests du core verts.
4. **Coupe-circuit de dérive**, seule exception au dev d'un trait : si l'exécution s'écarte sérieusement du
   plan (dépendance nouvelle, fichier hors périmètre, mécanique non prévue, hypothèse démentie par le code),
   s'arrêter et remonter. Une gêne, une idée ou une hésitation de style ne déclenchent rien.
5. **Arrêt 1, la recette.** Lire `arret-1.md` (voisin de ce fichier) : preuves par comportement, confiance
   déduite, profondeur suggérée, puis une seule question `AskUserQuestion` « Tu testes ? » à trois réponses
   (`Approfondie`, `Rapide`, `Sauter`), en nombre de scénarios, jamais une durée. Rien d'autre à cet arrêt.
   Avant la question, la carte passe « À valider », assignée `@michael`, avec ses notes (`--append-notes`).
   `Approfondie` ou `Rapide` : skill `/recette`, jusqu'à validation. Ensuite, ou sur `Sauter` : `/menu`.

Trouvailles en route : besoin d'une décision de l'humain (design, arbitrage, priorité) → en discuter tout de
suite ; sinon (bug évident, nettoyage dans le périmètre) → avancer. Aucun reste à faire ajouté de sa propre
initiative : ni TODO, ni « suites possibles », ni carte au tableau sans accord explicite (hook
`block-backlog-write.py`, préfixe `PT_ACCORD=1` une fois l'accord donné).
