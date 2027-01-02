# Plan 350 : la télémétrie de l'Aventure

> **Statut : draft** · attend l'avis de Michaël · à livrer avant l'ouverture du solo · rien n'est codé ni déployé

## Ce que tu verras à l'écran

- Dans le jeu : rien de nouveau. Le refus des statistiques, déjà dans les réglages, vaut aussi pour l'Aventure.
- Dans la page des statistiques : un onglet « Aventure ».
- On y lit jusqu'où vont les joueurs (région, badges, Ligue), marche par marche.
- On y lit ce qui les bloque : les dresseurs qui font le plus perdre, avec l'écart de niveau.
- On y lit avec qui ils jouent : premier Pokémon choisi, première région, équipe au moment de chaque badge.

## Constat

Un combat d'Aventure n'envoie aucune ligne : `beginBattleTelemetry` s'arrête sans `telemetryTeams`, que seul l'écran
de choix des équipes remplit. C'est une bonne chose à garder : les statistiques d'usage du Combat ne doivent pas
se mélanger avec des équipes de niveau 12 attrapées en route.

## Ce qui part

Deux sortes de lignes, jamais une par pas ni une par combat gagné.

| Ligne | Quand | Contenu |
|---|---|---|
| `adventure_milestone` | partie commencée, badge gagné, Ligue gagnée, région quittée pour une autre | région, étape, nombre total de badges, espèces et niveaux de l'équipe, combats et défaites depuis l'étape d'avant |
| `adventure_visit` | la page se ferme après être passée par l'Aventure | région, badges, combats par sorte (sauvage, dresseur, champion, horde) et par issue (gagné, perdu, fui), captures, objets du Sac utilisés, vols, prochaine étape de la trame, et pour chaque défaite contre un dresseur : son identifiant et les deux niveaux moyens |

- Les étapes se comptent sans suivre personne : autant de lignes « badge 3 » que de parties qui l'ont eu. La marche
  où la courbe casse est la marche où l'on abandonne.
- Jamais envoyés : le nom du joueur, les surnoms, la sauvegarde, un identifiant de partie, une date de création.
- Une ancienne partie reprise n'envoie pas ses étapes passées : elles seraient datées du mauvais jour.

## Étapes

1. Le serveur accepte les deux sortes de lignes (`EventKind` de `validate.ts`, qui refuse une sorte inconnue). À
   déployer **avant** le jeu, sinon les lignes sont perdues sans bruit. Critère : `validate.test.ts` et
   `worker.test.ts` verts.
2. Un module pur `analytics/adventure-telemetry.ts` compte en mémoire et bâtit les deux contenus, branché là où le
   résultat d'un combat s'écrit dans la partie. Critère : tests unitaires, dont « ni nom ni surnom » et la taille
   sous `MAX_BODY_BYTES` avec la visite la plus chargée (les défaites se regroupent par dresseur).
3. L'agrégation (`report.ts`) et l'onglet de la page. Critère : page rendue sur des lignes fabriquées, regardée.
4. Un parcours e2e : un badge gagné produit une seule ligne, aucune quand les statistiques sont refusées.
5. La phrase d'information au joueur relue : elle doit couvrir l'Aventure (`decision-1350`, règles CNIL).

Pousser `packages/telemetry-worker/**` sur `main` déploie le serveur : accord de Michaël à ce moment-là.

## Hors du lot

- Le détail des attaques en Aventure : le Combat le mesure déjà, et les niveaux le fausseraient.
- Un suivi joueur par joueur : il demanderait un identifiant durable, écarté depuis le plan 196.
