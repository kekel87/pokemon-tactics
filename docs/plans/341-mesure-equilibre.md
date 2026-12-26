# Plan 341 : mesurer l'équilibre du mode Combat

**Statut : mesure faite, aucun chiffre du jeu changé, lecture à valider** · Branche `mesure-equilibre` · Les
résultats vivent hors du dépôt (ils périment à chaque changement de données) ; ce plan dit comment les refaire.

## Ce qui est joué

- Le mode Combat par défaut : deux camps de six, niveau 50, placement alterné automatique, à parts égales sur les
  cartes de `MAPS_REGISTRY`.
- La même IA Difficile des deux côtés. Elle ne tire rien au hasard : seule la graine du combat varie.
- Le vivier des équipes aléatoires du jeu : les derniers stades qui ont au moins un set. Les Pokémon qui évoluent
  encore et les derniers stades sans set ne sont pas mesurés.
- Chaque paire d'équipes joue deux fois, camps échangés, avec la même carte et la même graine.

| Série | Équipes | Sert à |
|---|---|---|
| `roster` | les sets du jeu, chaque espèce une fois par tour | force de chaque Pokémon |
| `varied` | pareil, avec un talent, un objet ou une capacité légale changé au hasard sur chaque Pokémon | talents, objets et capacités à Pokémon égal |
| `status` | les sets du jeu, un Pokémon au moins par équipe connaît une capacité de statut | duel de deux IA (plan 342) |
| `carriers` | les sets du jeu, un Pokémon par équipe reçoit les capacités de `--moves` | capacités trop rares (plan 343) |
| `trials` | les mêmes équipes avec et sans un changement écrit dans un fichier | vérifier un cas précis (Méga-Gemme, capacité de statut imposée) |

## Commande

`pnpm balance:bench --series roster --rounds 1-100 --out <fichier.jsonl>` ; les options sont en tête de
`scripts/balance-bench.ts`. Un combat par ligne. Un passage s'arrête après `--seconds` et reprend où il en était ;
`--share 1/3` partage le travail. `--replay <clé>/<camp>` rejoue un combat avec tout son journal.

## Comment lire

- **Force d'un Pokémon** : ses chances de gagner dans une équipe moyenne contre une équipe moyenne, coéquipiers et
  adversaires déduits (régression logistique). Elle est ramenée vers 50 % quand les combats manquent. Un Pokémon
  ne fait qu'un sixième de l'équipe : 60 % est déjà beaucoup.
- **À Pokémon égal** : chaque set a son propre niveau, un effet n'entre que par ce qui a été changé au hasard.
- **Retenu** : au plus 5 % de fausses alertes attendues dans une liste (Benjamini-Hochberg).
- **Offerte, utile, jouée** : tours où la capacité est permise, tours où l'IA lui donne une note positive, tours où
  elle la choisit. « Offerte » compte aussi les visées dans le vide.

## Limites

- C'est l'IA qui joue. Un outil faible ici peut être un outil qu'elle joue mal : elle ne s'approche jamais pour poser
  un statut, et un statut vaut dans sa note bien moins qu'un coup (`docs/ai-system.md`).
- Les équipes sont tirées au sort : aucune synergie voulue (météo, distorsion, relais).
- Un seul format, un seul niveau d'IA. Rien n'est dit du 1 contre 1, du chacun pour soi, ni de l'Aventure.
- Un combat déclaré sans fin s'arrête à 3 000 actions et ne compte pour personne.
