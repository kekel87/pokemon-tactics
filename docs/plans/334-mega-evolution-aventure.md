# Plan 334 : la Méga-Évolution en Aventure

> **Statut : in-progress** (codé, recette à faire) · Branche `mega-aventure` · Suite des plans 318 (Méga-Évolutions en combat) et 330 (Kalos)
> · Décision de l'humain : `decision-1224` (seule mécanique extra du jeu). Tout le reste est un **choix par défaut**,
> pris sans lui : rien n'est validé.

## Ce que tu verras à l'écran

- Au sommet de la Tour Maîtrise, Cornélius te remet le Méga-Anneau ; il est au Sac, dans toutes les régions. Une
  partie déjà passée par cette scène l'a en s'ouvrant.
- Dans Kalos, des lieux proposent une Méga-Gemme : quelqu'un te la donne, ou elle brille par terre une fois
  l'anneau amélioré par le Prof. Platane, après la Ligue. Elles sont rangées au Sac.
- La fiche d'un Pokémon montre la gemme qu'il porte. En combat, à son tour, son menu propose « Méga-Évolution », une
  fois par combat, dans les neuf régions.
- Cornélia (au sommet de la tour), Lysandre (son dernier combat), Dianthéa et Serena (à Batisques) méga-évoluent aussi.
- Le combat fini, tout le monde a repris sa forme de base : équipe, PC, bilan, Pokédex.

## Le plus petit chemin pour l'équipement

L'Aventure n'a pas d'objets tenus. Une Méga-Gemme gagnée est donc un objet rare du Sac, **portée d'office par le premier
Pokémon de l'équipe qui peut s'en servir**, dès que le joueur a l'anneau. Dracaufeu et Mewtwo ont deux gemmes : un bouton
de leur fiche passe de l'une à l'autre. En combat, c'est un vrai objet tenu : le moteur du plan 318 ne change pas.

## Les gemmes

Source : Bulbapedia (API MediaWiki), pages des lieux de Kalos relevées le 2026-12-25, plus « Stone Emporium », « Chamber
of Emptiness » et « Mega Stone ». Chacune s'obtient une fois.

| Gemme | Lieu dans X et Y | Ici | Condition |
|---|---|---|---|
| Florizarrite, Tortankite | Prof. Platane, avec le starter de Kanto ; les deux autres vendues à Illumis | Illumis, Prof. Platane | avoir eu un Pokémon de la lignée |
| Dracaufite X (X) et Y (Y) | pareil | Illumis, Prof. Platane, ensemble | pareil |
| Lucarite | Tour Maîtrise, tenue par le Lucario de Cornélia | Tour Maîtrise, Cornélia | la scène de la tour |
| Ptéraïte | labo des fossiles, Roche-sur-Gliffe | pareil | Grotte Étincelante libérée |
| Pharampite | le vieil homme de l'îlot, Baie Azur | Baie Azur | Surf, pour y aller |
| Ectoplasmite | la Mystimaniac de Romant-sous-Bois | pareil | avoir vu Fantominus, Spectrum ou Ectoplasma |
| Blizzarite | Blizzaroi, Caverne Gelée | pareil | Team Flare chassée |
| Gardevoirite | Dianthéa, à Illumis, contre un Pokémon | Illumis, sans échange | la Ligue gagnée |
| Absolite | Serena, à Batisques | pareil | son combat |
| Mewtwoïte X (X) et Y (Y) | Grotte Inconnue, avec Mewtwo | pareil, ensemble | avoir capturé Mewtwo |
| Scarabruite (X), Scarhinoïte (Y) | Forêt de Neuvartault | pareil, ensemble | anneau amélioré |
| Mysdibulite | Fort de Vanitas | pareil | anneau amélioré |
| Kangourexite | Grotte Étincelante | pareil | anneau amélioré |
| Tyranocivite (X), Galekingite (Y) | Arène de Relifac-le-Haut | Relifac-le-Haut, ensemble | anneau amélioré |
| Alakazamite | Grotte Miroitante | pareil | anneau amélioré |
| Élecsprintite (X), Démolossite (Y) | Route 16 | pareil, ensemble | anneau amélioré |
| Charminite | devant l'Arène de Romant-sous-Bois | pareil | anneau amélioré |
| Cizayoxite | Caverne Gelée, derrière Blizzaroi | pareil | anneau amélioré |
| Léviatorite | les cascades de Mozheim | pareil | anneau amélioré |
| Carchacrokite | Route Victoire | pareil | anneau amélioré |
| Branettite | Chambre Néant, sur la Route 22 | Route 22 : la salle n'est pas sur la carte | anneau amélioré |

**L'anneau amélioré** : le Prof. Platane, au cadran solaire de Flusselles, après le combat de Serena à Batisques.

**Sans lieu, donc introuvables en Aventure** :
- X et Y ne les donnent pas : Braségalite (distribuée), Latiasite et Latiosite (échange seulement).
- Rubis Oméga et Saphir Alpha : Jungkite, Laggronite, Ténéfixite, Sharpedite, Caméruptite, Altarite, Oniglalite,
  Drattakite, Métalossite, Lockpinite, Gallamite, Nanméouïte, Diancite, Dardargnite, Roucarnagite, Flagadossite,
  Steelixite ; et Rayquaza, qui n'a pas de gemme.
- Légendes Z-A et Champions : toutes les autres du plan 318.

## Étapes

1. Ce plan.
2. Le Méga-Anneau : scène, Sac, parties d'avant. Critère : une partie qui a le drapeau de la scène l'a en s'ouvrant.
3. Les gemmes : une visite par lieu du tableau. Critère : un test les obtient toutes, une fois chacune.
4. Le combat : le joueur et les quatre adversaires. Critère : sans anneau ou sans gemme, rien n'est proposé.
5. Le retour à la forme de base. Critère : un test sur équipe, bilan, expérience, évolution et Pokédex.
6. Le robot : Kalos et deux autres régions finies par les trois starters.
7. Les écrans, à 1280×720 et 667×375 au doigt.

## Recette

- `?aventure=1&sauvegarde=kalos-mega` : Yantreizh, trois badges. Va à la Tour Maîtrise : le Lucario de Cornélia
  méga-évolue, puis parle à Cornélius (l'anneau) et à Cornélia (la Lucarite). Lucario méga-évolue au combat suivant.
- `?aventure=1&sauvegarde=alola-mega` : Alola, avec l'anneau, Lucario et Dracaufeu ; « Prendre la Dracaufite Y » sur sa
  fiche.

## Choix pris par défaut, à relire en recette

- **La gemme est portée d'office** : aucun objet n'est tenu en Aventure ; seul le choix entre deux gemmes se règle.

- **X et Y ensemble** : les gemmes propres à une version se prennent au même endroit, en même temps.
- **Pas d'heure** : dans le jeu, les gemmes cachées ne brillent que de 20 h à 21 h.
- **Pas d'achat** : à Illumis, le jeu vend les gemmes des deux starters non choisis, de 10 000 à 1 000 000 ₽.
- **Cornélius donne l'anneau après le combat de Cornélia** ; dans le jeu, elle le donne avant, et ce combat sert de leçon.
- **Un adversaire n'a une gemme que si sa fiche Bulbapedia la lui donne** (`held`), dans la région où il se bat.
- **Rayquaza ne méga-évolue pas**, même avec Draco-Ascension.
