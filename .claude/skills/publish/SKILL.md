---
name: publish
description: Orchestre une release complète — compile changelog, vérifie build, publie GitHub release, watch itch-deploy, génère devlog itch, met le wiki à jour. Délègue à l'agent `publisher`. L'humain valide tag + changelog avant publish.
user-invocable: true
---

Thin wrapper sur l'agent `publisher` (sonnet). Entrée unique pour toute la chaîne release.

## Usage

```
/publish              # auto-bump version depuis dernier tag
/publish v2026.6.1    # version explicite
```

## Pré-requis

- Working tree clean ou changements stagés volontairement (`git status`)
- Dernier tag existe sur GitHub (`gh release list --limit 1`)
- `BUTLER_API_KEY` configurée dans secrets repo (sinon itch-deploy fail mais release OK)

## Ce qui se passe — orchestration 2 phases

Un subagent ne peut ni poser de question à l'humain ni lancer d'autres agents. Le skill (main loop) orchestre :

**Phase 1 — agent `publisher` (préparation)** :
1. **Compile changelog** depuis `git log <last_tag>..HEAD` + plans associés (format joueur : What's New / Improvements / Bug Fixes — **jamais de section « Distribution »**)
   🔴 **Le point de comparaison est la DERNIÈRE RELEASE PUBLIÉE** (`gh release view <last_tag>`), pas
   le code. Ce qui n'existait pas pour le joueur ne peut être ni amélioré, ni refondu, ni corrigé :
   un bug né et corrigé dans le même cycle est invisible et ne va PAS dans Bug Fixes. Une
   fonctionnalité neuve = une ligne, celle de la promesse — pas une ligne par rouage (durées,
   seuils, pixels, filets de sécurité, sous-mécaniques). Doctrine complète et exemples dans
   `.claude/agents/publisher.md`, règles 1 et 2.
2. **CI gate full** (`bash .claude/skills/ci-gate/run.sh full`) — BLOQUANT
3. **Verdict de la suite e2e asynchrone** (`pnpm e2e:status`) — 🔴 **BLOQUANT si rouge.** Depuis le
   2026-09-05 (décisions #924-925), les 531 tests ne tournent plus avant publication : ils tournent
   sur GitHub à chaque `push` vers `main` et chaque nuit, sans bloquer. C'est la contrepartie de les
   avoir sortis du chemin bloquant — leur verdict compte toujours, il se lit juste ici. Rouge → on
   ne publie pas, on corrige d'abord.
4. **Rapporte** tag proposé + changelog + résultat CI + verdict e2e + **chemin du fichier de notes**, puis s'arrête

**Validation (main loop)** : affiche le rapport, `AskUserQuestion` — l'humain confirme/override tag + changelog. Refus → stop.
La question nomme la cible en toutes lettres : « publier la release vX sur le dépôt public
kekel87/pokemon-tactics ? ».

**Publication (main loop, PAS l'agent)** : sur accord, la session principale lance elle-même
`gh release create vX --title "vX" --notes-file <chemin> --target main`. 🔴 Jamais déléguée au
`publisher` : la règle par défaut **« Create Public Surface »** du mode auto refuse `gh release
create` sur un dépôt public dès que l'accord ne vient pas directement de l'humain — une consigne
transmise à un sous-agent ne compte pas, et la règle `allow` du projet n'y change rien. Refusé ainsi
deux releases de suite (v2026.10.2, v2026.10.3).
- 🔴 **LANGUE = ANGLAIS.** Le changelog GitHub ET le devlog itch sont **en anglais** (audience internationale itch/GitHub). NE PAS les traduire en FR. La règle « noms FR officiels » ne concerne QUE la communication chat avec l'humain, PAS les artefacts publiés. Quand tu présentes le changelog pour validation, colle-le **verbatim en anglais** — ne le résume/reformule/traduis pas en FR (une présentation FR a déjà induit une sur-correction erronée).

**Phase 2 — relance du même agent via `SendMessage`** (URL de la release déjà publiée dans le message) :
5. **Watch** workflow `itch-deploy` (`gh run watch`) — report ✅/❌
6. **Génère devlog itch** (markdown ready-to-paste pour dashboard itch.io)
7. **Update refs projet** : le graphe de mémoire (entité `historique`), les cartes du tableau livrées (note de release) et `docs/roadmap.md`
8. **Synthèse finale** : URLs + commit msgs prêts (humain colle) + brief wiki

**Post-publish (main loop)** :
- 🔴 **AFFICHER LE DEVLOG ITCH VERBATIM — OBLIGATOIRE.** Le devlog markdown généré en Phase 2 doit être **collé intégralement en chat dans un bloc de code** (titre, type, date, visibility, puis le body markdown complet). NE JAMAIS le résumer, paraphraser ou renvoyer vers le rapport de l'agent : l'humain doit pouvoir le copier-coller directement dans le dashboard itch.io. Récidive connue (feedback humain répété).
- Met le wiki à jour dans le tour, en suivant `.claude/skills/consigner/wiki.md`, avec le brief de la synthèse (sync Changelog/Mechanics/Home **et Roadmap/Feuille-de-route** EN+FR, alignées sur `docs/roadmap.md` sans sujet interne ni chiffre de télémétrie). La Roadmap manquait à cette liste et est restée figée de v2026.7.2 à v2026.10.2.
- Finir le tour sur le devlog : la release n'est close qu'une fois que l'humain a confirmé le devlog itch publié.
  Aucun autre sujet (axe suivant, `/next`) avant cette confirmation.

## Garanties

- **Jamais** de commit/push automatique. Tous les commits (wiki, refs projet) → msg généré, humain colle.
- **Jamais** de publish sans validation humaine du tag + changelog.
- itch-deploy fail = release reste valide (GitHub Pages OK). Re-run via `gh workflow run itch-deploy.yml -f version=vX.Y.Z`.

## Liens utiles

- Releases : https://github.com/kekel87/pokemon-tactics/releases
- Workflow itch-deploy : https://github.com/kekel87/pokemon-tactics/actions/workflows/itch-deploy.yml
- Dashboard itch devlog : https://itch.io/dashboard/game/4605116/new-devlog
- Wiki repo : https://github.com/kekel87/pokemon-tactics.wiki.git
