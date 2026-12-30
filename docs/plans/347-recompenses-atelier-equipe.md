# Plan 347 : récompenses par région finie, et l'atelier d'équipe en Aventure

> **Statut : en cours** (lots 1 à 6 dans `main` ; les légendaires du lot 5 sur `legendaires-defi`, accord attendu pour `main`) · TACHE-6 · Décisions : `decision-1358` (niveaux), `decision-1360`
> (récompenses). Révise le plan 345 (Méga-Anneau à la première Ligue).

## Ce que tu verras à l'écran

- Dans le menu Équipe, un Pokémon s'ouvre dans l'atelier : le même écran que le constructeur du Stade de Combat.
- Les attaques y sont en onglets : par niveau, par CT, spéciales. On en change quand on veut, hors combat.
- Ce qui n'est pas encore ouvert se voit, grisé, avec ce qui l'ouvre (« après 2 régions finies »).
- Un champion battu donne une CT, réutilisable sans limite.
- Le Méga-Anneau arrive après la troisième Ligue ; avant, on croise des gemmes qui brillent sans pouvoir les prendre.

## Ce qui s'ouvre

Compté en régions finies (Ligue gagnée), jamais selon la région jouée.

| Régions finies | Atelier | Monde |
|---|---|---|
| 0 | Attaques par niveau et par CT obtenue, gratuites | CT des champions, à trouver ou en boutique |
| 1 | Points de stats, petit prix | Revanches : champions, Conseil 4, rivaux, méchants laissés filer |
| 2 | Nature, talent, attaques d'œuf et spéciales, prix moyen | |
| 3 | | Méga-Anneau, gemmes des Pokémon courants |
| 4 | Talent caché, cher | |
| 5 | | Gemmes des plus forts (Dracolosse) |
| 7 | | Gemmes des légendaires, revanches les plus dures |

Pas d'élevage : tout Pokémon capturé peut devenir celui qu'on veut, contre de l'argent.

## Légendaires

- Ceux de l'histoire gardent leur place et un niveau normal : ils ne bloquent personne.
- Les autres deviennent un combat de fin de région, seuls contre l'équipe, d'un niveau qui suit la progression.
- La victoire paie par elle-même (argent, gemme ou CT rare) ; la capture reste possible, jamais nécessaire.

## Lots

1. **Attaques de l'atelier** (codé le 29/12, bouton « Attaques » sur chaque carte de l'Équipe et du PC ; les CT
   se déduisent des badges, sans rien ajouter à la sauvegarde ; table `leader-machines.ts`). La même grande boutique que les pierres d'évolution vend les autres CT (codé le 29/12) : celles du jeu de la région, prix selon la puissance, table `shop-machines.ts`. Une attaque qu'aucune CT ne donne (œuf, événement) est une attaque spéciale : plus rien n'est hors de portée. Onglets par niveau et par CT, sauvegarde des CT obtenues, une CT par champion.
   Fini quand un Pokémon capturé réapprend une attaque oubliée et en reçoit une par CT, à la souris, au clavier, à la
   manette et au doigt.
2. **Compteur de régions finies et verrous** (commencé le 29/12 : `campaign/finished-regions.ts`, le Méga-Anneau de
   Pierre Rochard le lit et arrive à la troisième Ligue ; Kalos inchangé en attendant la réponse au choix 1). Une seule table dit ce qui s'ouvre et quand ; l'atelier, la boutique et
   les lieux la lisent. Fini quand changer une ligne de la table change les trois.
3. **Réglages payants** (codé le 29/12, bouton « Réglages » : points de stats, nature, talent, talent caché ; reste les
   attaques d'œuf et spéciales). Prix d'essai dans `campaign/team-settings.ts` : 200 ₽ le point, 20 000 la nature,
   30 000 le talent, 100 000 le talent caché. Retirer un point ne coûte rien et ne rend rien. Le talent acheté garde sa
   place quand le Pokémon évolue.
4. **Méga-Anneau à la troisième Ligue**, gemmes par paliers, teasing (codé le 29/12). `megaStoneRank` range les gemmes :
   ordinaires avec l'anneau, espèces à 600 de stats de base à 5 régions, légendaires et fabuleux à 7 ; la Boutique suit.
   Dès une région finie, « Regarder la pierre qui brille » là où attend une gemme.
5. **Revanches** (codées le 29/12 pour les champions, le Conseil 4, le Maître et les rivaux : `story/rematches.ts`, `decision-1364`), puis
   **légendaires**. Leur meilleur Pokémon a 5 niveaux de plus que le plus fort Pokémon de Ligue déjà battu, et leur équipe
   a évolué. Giovanni, N, Ghetis et Prof. Olim, partis, n'en ont pas. Les légendaires suivent la même règle de niveau (`decision-1366`). Restent les
   méchants laissés filer que personne ne représente encore.
6. **Prix**, mesurés le 29/12 et gardés : refaire un Pokémon coûte environ 70 000 ₽, 170 000 avec son talent caché ; les dresseurs
   rapportent 222 000 ₽ à Kanto, 990 000 après trois régions, 5,5 millions après neuf.

## Ce qu'on sait du code

- `learnset` sépare déjà `levelUp`, `tm` et `tutor` ; les attaques d'œuf arrivent par `learnset-extensions.ts`, sans
  dire d'où elles viennent. Le lot 3 doit leur donner une origine.
- `getLegalMoves` réunit tout sans origine : l'atelier a besoin de la liste par origine, préévolutions comprises.
- `OwnedPokemon` garde la nature et les attaques, pas le talent ni les points de stats : deux champs facultatifs, une
  ancienne partie garde ce que le jeu lui donne aujourd'hui.
- L'éditeur du Stade est `packages/app/src/ui/team/TeamEditView.ts` ; il travaille sur une équipe du Stade, pas sur
  `OwnedPokemon`.

## Choix par défaut, à relire par Michaël

1. Fait (accord du 29/12) : à Kalos, Cornélius ne donne plus l'anneau, il le promet pour la troisième Ligue ; les gemmes
   cachées de Kalos attendent l'anneau.
2. Une partie qui a déjà le Méga-Anneau le garde.
3. Une partie qui a déjà battu des champions reçoit leurs CT d'un coup.
4. Les CT suivent celles que le champion donne dans les jeux de sa région ; un champion sans CT connue de notre jeu en
   donne une de son type.
