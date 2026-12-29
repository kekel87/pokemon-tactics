# Plans d'exécution

## Où sont les plans

**Un plan terminé n'est pas un fichier.** Les 198 plans clos vivent dans le **graphe de mémoire** —
une entité `plan-<numéro>` par plan, reliée par `cite` aux décisions qu'elle mentionne :

```bash
node scripts/memory/query.mjs "mots-clés du sujet"    # quel plan a traité X ?
node scripts/memory/query.mjs --open plan-199         # un plan et ses décisions
node scripts/memory/query.mjs --open index-plans-1    # l'index, par tranches de 40
```

Un plan terminé est de l'**histoire** : ce qu'on a décidé, et ce qu'on a trouvé en le faisant. Il ne
décrit pas le système tel qu'il est — c'est le rôle de `docs/architecture.md` et consorts. Le fichier
d'origine reste dans l'historique git si le détail littéral est nécessaire.

🔴 **Le critère de migration est « travaille-t-on encore dessus ? », pas le statut écrit en en-tête.**
Huit plans portaient `draft` ou `in-progress` avec un dernier commit en avril-juin : un en-tête périmé
n'est pas une raison de garder un fichier.

## Statuts

- **draft** — en cours de rédaction / discussion
- **ready** — validé, prêt à exécuter
- **in-progress** — en cours d'exécution
- **done** / **abandoned** — part au graphe, le fichier est supprimé

## Plans encore sous forme de fichier

Les seuls sur lesquels on travaille.

| # | Plan | Statut |
|---|------|--------|
| 195 | [Plan 195 — Phase 7 « Multijoueur & télémétrie » (plan-cadre)](./195-phase7-multijoueur-telemetrie.md) | done |
| 200 | [Plan 200 — Étape 0 : batterie de restitution (ligne de base)](./200-etape0-restitution.md) | done |
| 200 | [Plan 200 — Méthode de travail et système de mémoire](./200-methode-et-memoire.md) | done |
| 202 | [Plan 202 — Lot B3 : robustesse du multijoueur](./202-lot-b3-robustesse-multijoueur.md) | done |
| 203 | [Plan 203 — Lot B4 : détection de désynchronisation](./203-lot-b4-detection-desync.md) | done |
| 204 | [Plan 204 — Télémétrie : une partie en ligne compte pour une](./204-telemetrie-parties-en-ligne.md) | done |
| 205 | [Plan 205 — Le retour du navigateur remonte d'un écran](./205-retour-navigateur.md) | done |
| 206 | [Plan 206 — Passe tactile : le plancher de 30 px tenu partout](./206-passe-tactile-plancher-30px.md) | done |
| 207 | [Plan 207 — L'écran « Jouer en ligne » rhabillé, et le refus enfin visible](./207-lobby-rhabillage-et-refus.md) | done |
| 208 | [Plan 208 — La carte en modale, et le bandeau de partie](./208-carte-en-modale.md) | done |
| 209 | [Plan 209 — Le FFA en réseau, et la fin du multijoueur](./209-ffa-en-reseau.md) | done |
| 210 | [Plan 210 — Le joueur éliminé, et le mode spectateur](./210-joueur-elimine-et-mode-spectateur.md) | done |
| 211 | [Plan 211 — Le placement à la main, en ligne](./211-placement-simultane-en-ligne.md) | done |
| 212 | [Plan 212 — Mesurer les mécaniques de fin de Phase 7, et les deux trous trouvés en lisant les chiffres](./212-telemetrie-des-mecaniques-de-phase-7.md) | done |
| 213 | [Plan 213 — La dette choisie avant la release](./213-dette-choisie-avant-la-release.md) | done |
| 214 | [Plan 214 — Le niveau de l'IA, choisi place par place](./214-niveau-de-l-ia-par-place.md) | draft |
| 215 | [Plan 215 — Le niveau appartient au Pokemon, le mode le normalise](./215-niveau-par-pokemon.md) | done |
| 216 | [Plan 216 — Le relais qui manquait, et deux correctifs de salon](./216-relais-turn-et-deux-correctifs-de-salon.md) | done |
| 219 | [Plan 219 — Les portées visibles sur l'eau et le marais](./219-portees-visibles-sur-les-liquides.md) | done |
| 220 | [Plan 220 — Le malus de déplacement devient une division](./220-malus-deplacement-en-division.md) | done |
| 221 | [Plan 221 — Changer la langue en plein combat](./221-langue-en-plein-combat.md) | done |
| 222 | [Plan 222 — Le jeu en espagnol](./222-langue-espagnole.md) | done |
| 223 | [Plan 223 — Mise à jour des données Pokémon Champions](./223-mise-a-jour-donnees-champions.md) | done |
| 224 | [Plan 224 — Lecture des abandons : rapport honnête et appareil du joueur](./224-lecture-des-abandons.md) | done |
| 225 | [Plan 225 — Infobulles talents, objets et effets, et le bouton Inspecter](./225-infobulles-et-bouton-inspecter.md) | done |
| 226 | [Plan 226 — Évoluroc selon la règle officielle, et les textes officiels d'abord](./226-evoluroc-et-textes-officiels.md) | done |
| 227 | [Plan 227 — Dépilage du backlog d'octobre](./227-depilage-backlog-octobre.md) | done |
| 228 | [Plan 228 — Modifier son équipe sans quitter l'écran de sélection](./228-editer-equipe-sans-quitter-selection.md) | done |
| 232 | [Plan 232 — Équipes aléatoires : dernier stade avec build seulement](./232-equipes-aleatoires-equilibrees.md) | done |
| 233 | [Plan 233 — VFX lot 1 : le coup tombe au bon moment](./233-vfx-lot1-timing-impact.md) | done |
| 234 | [Plan 234 — VFX lot 2a : un effet pour chaque attaque, par forme × type](./234-vfx-lot2a-effets-generiques.md) | done |
| 238 | [Plan 238 — Son lot 3 : attaques, coups, cris, et les réglages du son](./238-son-lot3-attaques-coups-cris.md) | done |
| 239 | [Plan 239 — Musique de combat et de menu](./239-musique-de-combat.md) | done |
| 240 | [Plan 240 — Sons d'interface et musique de menu](./240-sons-interface-et-musique-de-menu.md) | done |
| 241 | [Plan 241 — Sprite transformé à la reprise et menu en combat spectateur](./241-sprite-transforme-et-menu-en-combat-spectateur.md) | done |
| 242 | [Plan 242 — Replay de combat partageable](./242-replay-partageable.md) | done |
| 243 | [Plan 243 — Les abandons dans le replay](./243-abandons-dans-le-replay.md) | done |
| 244 | [Plan 244 : Replier une partie des sous-agents en skills](./244-repli-sous-agents-en-skills.md) | done |
| 245 | [Plan 245 : appliquer la méthode agents de l'humain](./245-methode-agents.md) | done |
| 246 | [Plan 246 : un replay refusé le dit au joueur](./246-replay-refuse-avec-message.md) | done |
| 247 | [Plan 247 : Zone Magique neutralise aussi Lumargile et Champ'Duit](./247-zone-magique-objets-de-duree.md) | done |
| 248 | [Plan 248 : l'arrêt 1 donne confiance et preuves](./248-arret-1-confiance-et-preuves.md) | done |
| 249 | [Plan 249 : Ballon sous Zone Magique, « en l'air » jugé case par case](./249-ballon-sous-zone-magique.md) | done |
| 250 | [Plan 250 : codes de replay qui survivent aux mises à jour](./250-codes-de-replay-durables.md) | done |
| 251 | [Plan 251 : menu principal Stade de Combat / Aventure](./251-menu-stade-de-combat-et-aventure.md) | done |
| 252 | [Plan 252 : Red sur la grille de combat (preuve visuelle)](./252-dresseur-red-sur-la-grille.md) | done |
| 253 | [Plan 253 : carte du monde de Kanto dans le jeu](./253-carte-du-monde-kanto.md) | done |
| 254 | [Plan 254 : grottes et Forêt de Jade découpées en étapes](./254-grottes-en-etapes.md) | done |
| 268 | [Plan 268 : le reste-à-faire dans un tableau Backlog.md](./268-tableau-backlog.md) | done |
| 346 | [Plan 346 : les dresseurs refaits avec PixelLab](./346-dresseurs-pixellab.md) | ready |
| 347 | [Plan 347 : récompenses par région finie et atelier d'équipe](./347-recompenses-atelier-equipe.md) | draft |
