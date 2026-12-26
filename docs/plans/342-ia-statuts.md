# Plan 342 : apprendre les capacités de statut à l'IA

**Statut : essayé, aucun gain, l'IA reste celle d'avant** · Branche `ia-statuts` · Suite du plan 341. Reste de ce
plan : l'outil de duel et la série `status` du banc.

## Question

L'IA ne joue jamais Feu Follet, Hypnose, Spore ni leurs voisines. Gagne-t-elle plus souvent si elle les joue au bon
moment ? Seuil fixé avant de mesurer : garder la nouvelle IA seulement si l'intervalle à 95 % est entièrement
au-dessus de 50 % sur des équipes ordinaires et des graines jamais vues.

## Ce que vaut un statut

3 729 fois, un combat de l'ancienne IA Difficile a été rejoué jusqu'à un tour où un statut était possible, le statut
a été joué à la place de son choix, et la suite comparée. Puis 2 471 fois aux seuls tours où l'IA n'avait presque
rien (note sous 3). Mesure : l'écart entre les deux camps, 12, 24 et 40 tours plus tard, en Pokémon (un K.O. = 1, dont
la moitié suit les PV). Ici, l'écart à 24 tours ; jusqu'à
quatre cas viennent du même combat, les intervalles sont donc un peu trop serrés.

| Ce que l'IA allait faire | Effet du statut joué à la place | Cas |
|---|---|---|
| Une attaque ou un pas noté 10 ou plus | −0,63 ± 0,08 | 1 582 |
| Noté de 5 à 10 | −0,36 ± 0,09 | 757 |
| Noté de 1 à 5 | −0,19 ± 0,08 | 985 |
| Presque rien (note sous 3, second lot) | +0,03 ± 0,05 | 2 471 |

Pourquoi si peu, d'après les règles :
- un Pokémon ne joue que 3,7 tours en moyenne : brûlure, poison et paralysie n'ont pas le temps de payer ;
- le sommeil fait perdre un ou deux tours à 600 CT, et le poser coûte 700 CT avec 60 % de réussite pour Hypnose ;
- les attaques font les K.O., et un K.O. enlève tous les tours suivants.

## Ce qui a été essayé

La note d'un statut comptait les tours que perd la cible, les dégâts qu'elle ne fait plus (son meilleur coup sur un
des nôtres à sa portée, avec et sans le statut, donc Cran compris), l'usure, ses PV restants, la précision, les
immunités connues et le coût en CT. Objet et talent cachés restaient cachés selon le palier.

Nouvelle contre ancienne dans le même combat, mêmes équipes, même carte, même graine, les deux IA échangeant
leurs équipes. 1 500 paires (3 000 combats) par ligne.

| Variante | Niveau, équipes | Victoires de la nouvelle | Paires où le jeu change |
|---|---|---|---|
| Prudente, s'approche pour poser | Difficile, avec statut | 49,87 % [49,50 ; 50,24] | 10 % |
| Prudente, sans s'approcher | Difficile, avec statut | 49,80 % [49,44 ; 50,16] | 9 % |
| Prudente, ne craint plus un dormeur | Difficile, avec statut | 49,83 % [49,46 ; 50,21] | 12 % |
| Aux seuls tours vides, sans paralysie ni confusion | Difficile, avec statut | 50,03 % [49,86 ; 50,21] | 2 % |
| Forte (menace comptée 2,5 fois plus) | Difficile, avec statut | 49,77 % [49,18 ; 50,35] | 27 % |
| Prudente, s'approche pour poser | Moyenne, avec statut | 50,27 % [49,83 ; 50,70] | 13 % |
| Prudente, s'approche pour poser | Difficile, ordinaires | 49,90 % [49,73 ; 50,07] | 4 % |

« Avec statut » : chaque équipe a au moins un Pokémon qui en connaît un. Une première version forte, où la
confusion comptait double, arrêtée en route à 458 paires, donnait 50,11 % [49,04 ; 51,18]. Aucune variante ne passe le réglage : la preuve sur des graines
neuves n'a pas été lancée.

## Conclusion

Aucune des cinq façons de juger un statut ne bat l'IA actuelle, avec les chiffres actuels du jeu. Pour elles, un gain d'un
demi-point est exclu en Difficile, même avec des équipes qui portent un statut. Les rendre utiles serait un choix de règles (coût en CT,
durée), pas d'IA.

## Limites

- Même la nouvelle IA pose peu de statuts : en 3 000 combats Difficile, 195 pour la variante prudente et 555 pour la forte,
  contre 12 pour l'ancienne. Les duels disent que ces variantes ne gagnent pas plus, pas ce que vaudrait une IA qui en
  jouerait beaucoup.
- Spore n'est presque pas mesurée : 12 cas seulement. Feu Follet (−0,31 ± 0,14 à la place d'un autre choix, 411 cas) et
  Hypnose (−0,15 ± 0,20, 236 cas) le sont.
- Suite jouée par l'IA : un humain qui enchaîne sur une cible endormie peut en tirer plus.
- Un seul format, 6 contre 6 au niveau 50. En Aventure ou en 1 contre 1, les combats n'ont pas la même longueur.
- Les autres capacités jamais jouées (Échange, Relâche, Barrage…) n'ont pas été regardées.

## Refaire un duel

`pnpm balance:bench --series status --rival <fichier.ts> --rounds 1-30 --out <fichier.jsonl>`, avec `--difficulty` si
besoin. Le fichier rival réexporte `AiTeamController` et `profileForDifficulty` d'une autre copie du dépôt. `ownTeam`
dit quelle équipe jouait l'IA du dépôt. Compter par paire (`key`), jamais par combat : deux IA identiques donnent
exactement 50 %.
