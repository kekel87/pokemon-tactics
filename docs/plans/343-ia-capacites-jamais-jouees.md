# Plan 343 : les capacités que l'IA ne joue jamais

**Statut : fait, une correction gardée (Force Nature), à valider** · Branche `ia-oublis` · Suite des plans 341 et 342.

Le plan 341 a compté 45 capacités offertes au moins 60 tours à l'IA Difficile et jamais jouées. Voici pourquoi, une par
une, et ce qui a été corrigé.

## En bref

- **1 vrai oubli corrigé** : Force Nature. L'IA la voyait comme une capacité sans effet.
- **2 jamais notées, essayées sans gain** : Voile Miroir et Fulmifer, avec Riposte, hors liste ; l'IA d'en face ne frappe
  pas dans un renvoi.
- **6 faute de matière** : le banc change une seule capacité par Pokémon, donc Relâche et Avale n'avaient jamais
  Stockage, Magné-Contrôle jamais Plus ni Minus.
- Le reste est interdit par une décision, sans intérêt dans ces règles, ou noté sous une attaque ou un pas.

## Comment lire « jugée utile »

La colonne du plan 341 compte les tours où la note dépasse 0. Être utile ne suffit pas : finir son tour face à l'ennemi
vaut déjà 0,4 (`FACING_THE_FOE`), un pas vers lui 3 et plus, une attaque correcte 2 à 8, un K.O. 20. En Difficile, une
capacité qui gêne sans blesser pèse 0,5 (`statChanges`), multiplié par sa précision et par 500 / coût en CT. Ce poids
vient du plan 214 : plus haut, Difficile se préparait au lieu de frapper et perdait contre Moyenne.

Notes ci-dessous : lues sur un terrain d'essai, cible à portée, tous les effets possibles.

## Les 45

| Capacité | Utile / tours | Raison | Détail |
|---|---|---|---|
| Feu Follet | 2061 / 7842 | mal notée, essayée | Note 0,30, sous finir son tour. Plan 342 : aucun gain |
| Hypnose | 2470 / 7715 | mal notée, essayée | 0,21. Plan 342 |
| Poudre Dodo | 679 / 6942 | mal notée, essayée | 0,27. Plan 342 |
| Berceuse | 1122 / 5289 | mal notée, essayée | 0,20. Plan 342 |
| Spore | 163 / 2503 | mal notée, essayée | 0,36. Plan 342, 12 cas seulement |
| Vampigraine | 595 / 1702 | mal notée, essayée | 0,25. Plan 342 |
| Grobisou | 322 / 1191 | mal notée, essayée | 0,21. Plan 342 |
| Flatterie | 58 / 137 | mal notée, essayée | 0,36. Plan 342 (confusion) |
| Poudre Toxik | 37 / 134 | mal notée, essayée | 0,27. Plan 342 |
| Para-Spore | 15 / 126 | mal notée, essayée | 0,27. Plan 342 |
| Doux Baiser | 22 / 122 | mal notée, essayée | 0,21. Plan 342 |
| Danse Folle | 23 / 93 | mal notée, essayée | 0,36. Plan 342 |
| Ultrason | 30 / 86 | mal notée, essayée | 0,28. Plan 342 |
| Gaz Toxik | 21 / 82 | mal notée, essayée | 0,32. Plan 342 |
| **Force Nature** | 0 / 68 | **oubli, corrigé** | Sans effet propre : l'IA la notait 0 au lieu de lire l'attaque qu'elle devient |
| Voile Miroir | 0 / 4462 | jamais notée, essayée | `scoreSelfMove` rend 0 pour cette défense. Quatre réglages, aucun gain |
| Fulmifer | 0 / 153 | jamais notée, essayée | Même ligne, mêmes essais |
| Détection | 0 / 432 | interdite | 0 aussi, voulu : Michaël ne veut ni Abri ni Ténacité, Détection suit |
| Prévention | 0 / 271 | interdite par extension | 0. Même famille qu'Abri, n'arrête qu'un coup. Pas de décision propre |
| Garde Large | 0 / 370 | interdite par extension | 0. Même famille, n'arrête que les attaques de zone. Pas de décision propre |
| Relâche | 0 / 281 | faute de matière | Échoue sans Stockage, qu'aucun porteur n'avait. Avec Stockage, l'ancienne IA la joue une fois sur deux combats |
| Avale | 0 / 129 | faute de matière | Pareil. Avec Stockage : 31 fois en 40 combats |
| Magné-Contrôle | 0 / 108 | faute de matière | Ne sert qu'à Plus et Minus, qu'aucun porteur n'avait. Avec Plus, note positive |
| Dévorêve | 0 / 103 | faute de matière | Échoue sur un éveillé, et l'IA n'endort personne (plan 342). Sur un endormi, note positive |
| Métalliroue | 1 / 188 | faute de matière | Échoue sans champ sous la cible. Avec un champ, note positive |
| Purification | 0 / 548 | faute de matière | Un seul porteur, Concombaffe, 6 combats, aucun allié à guérir. Allié brûlé et PV bas : 9,75 |
| Séduction | 0 / 68 | trop rare | Sexe opposé, 1 à 2 cases. En la donnant à chaque équipe : utile 40 tours sur 536, note 0,75, sous une attaque |
| Verrouillage | 0 / 114 | jamais utile | L'IA la note -1. 900 CT pour assurer le coup d'après : autant que deux Élecanon à 50 %, moins que deux attaques sûres |
| Trempette | 0 / 255 | jamais utile | Ne fait rien |
| Téléport | 0 / 62 | jamais utile | Note -1, aucune cible. Un déplacement qui coûte l'action ; marcher la laisse |
| Reflet Magik | 0 / 66 | jamais utile contre une IA | Note 0. L'IA d'en face ne lance presque aucun statut à renvoyer. Contre un humain : pas mesuré |
| Ultimapoing | 26 / 281 | battue | Attaque bien vue. À une case, 85 de précision, et ses porteurs ont mieux. Donnée à chaque équipe : jouée 11 fois sur 569 tours |
| Tourmente | 141 / 260 | mal notée | 0,36, sous finir son tour, comme les statuts |
| Regard Noir | 30 / 219 | battue | 0,56, à une case : une attaque y vaut plus |
| Barrage | 29 / 144 | battue | Comme Regard Noir |
| Sécrétion | 23 / 105 | battue | 0,71 : ne passe que si rien ne porte et qu'aucun pas ne rapproche |
| Râle Mâle | 26 / 91 | battue | 0,75, même raison |
| Spore Coton | 8 / 81 | battue | 0,75, même raison |
| Brouillard | 6 / 78 | battue | 0,75, même raison |
| Échange | 14 / 917 | rarement utile | Il faut un talent adverse meilleur que le sien, à une case. Jusqu'à 1,95, sous une attaque |
| Soucigraine | 21 / 700 | rarement utile | Il faut un talent adverse qui vaut d'être retiré, à une case. Jusqu'à 2,25 |
| Ten-Danse | 3 / 114 | rarement utile | Il faut donner un moins bon talent que celui qu'on retire |
| Permugarde | 9 / 161 | rarement utile | Il faut une cible aux défenses montées. 1,5 pour deux fois +2 |
| Partage Force | 0 / 75 | rarement utile | Il faut gagner 5 % de PV sur un échange de coups , jamais atteint en 75 tours |
| À la Queue | 11 / 62 | rarement utile | Il faut un allié proche qui passerait ainsi avant la cible |

« Battue » et « rarement utile » : la note voit l'effet. Pour les baisses de stats et Tourmente, jouées là où l'IA
passerait, le plan 342 a mesuré la même idée sur les statuts : aucun gain aux tours vides.

## Règle fixée avant de mesurer

- Trois corrections candidates, chacune seule contre l'ancienne IA : Force Nature ; les renvois (Riposte, Voile Miroir,
  Fulmifer) ; Stockage quand la seule attaque à portée est une Relâche sans charge.
- Équipes `carriers` : dans chaque équipe, un Pokémon tiré parmi ceux qui peuvent apprendre la capacité la reçoit.
  Réglage sur les tours 1 à 99, preuve une seule fois sur les tours 101 et suivants, 1 500 paires (3 000 combats).
- Gardée si l'intervalle à 95 % est entièrement au-dessus de 50 %. Trois essais : l'intervalle à 98,3 % est donné aussi.
- Équipes ordinaires : rien ne doit y être perdu.

## Essais

| Correction | Étape | Victoires de la nouvelle, à 95 % | Paires | Jouée |
|---|---|---|---|---|
| **Force Nature** | preuve | **51,13 % [50,29 ; 51,97]**, à 98,3 % [50,11 ; 52,16] | 1 500 | 1 486 fois en 3 000 combats, 594 K.O. (ancienne : 0) |
| Force Nature | équipes ordinaires | 50 %, combats identiques | 200 | personne ne la porte |
| Force Nature | contrôle en Moyenne | 51,35 % [49,95 ; 52,75] | 500 | 518 fois en 1 000 combats |
| Renvois, chance d'être frappé 1 | réglage | 47,31 % [45,12 ; 49,51] | 400 | 1 522 fois en 800 combats |
| Renvois, 0,5 | réglage | 49,00 % [46,88 ; 51,12] | 400 | 1 247 |
| Renvois, 0,25 | réglage | 48,88 % [46,86 ; 50,89] | 400 | 937 |
| Renvois, seulement au lieu de passer | réglage | 50,00 % [48,62 ; 51,38] | 400 | 493 |
| Stockage et Relâche | réglage | 50,62 % [49,98 ; 51,27] | 400 | Relâche 437 fois, ancienne 411 |
| Stockage et Relâche | preuve | 50,15 % [49,87 ; 50,43] | 1 500 | Relâche 1 582 fois |

- **Force Nature, gardée.** L'IA lit l'attaque du sol où elle se tient (`ai/move-as-played.ts`), et celle de la case où
  elle irait. Temps de réflexion contre l'ancienne : rapport 0,99 à 1,01 sur cinq passages.
- **Renvois, retirés.** Plus l'IA les joue, plus elle perd. La posture se voit, et l'IA n'y frappe plus depuis le
  plan 293 : sur 40 combats relus, 26 renvois pour 188 postures. Aucun réglage ne passe, la preuve n'a pas été lancée.
- **Stockage, retiré.** Le réglage semblait prometteur, la preuve ne le confirme pas.

## Limites

- 1,1 point de gain, seulement pour une équipe qui porte Force Nature. Cinq Pokémon entièrement évolués peuvent
  l'apprendre (Parasect, Vortente, Feuiloutan, Dragmara, Xerneas) et aucun set du jeu ne la porte.
- Le premier passage de la preuve s'est arrêté à 1 400 paires (50 par tour et non 54) : 51,05 % [50,20 ; 51,91]. Les
  deux tours suivants l'ont complété aux 1 500 annoncées.
- Les renvois sont jugés contre une IA qui les évite. Un humain distrait s'y ferait prendre plus souvent.
- Un seul format, 6 contre 6 au niveau 50. L'Aventure et le 1 contre 1 ne sont pas mesurés.
- Prévention, Garde Large, Reflet Magik, Verrouillage et Téléport sont jugées d'après les règles, pas au banc.

## Vu en route, pas corrigé

- Quand un combat n'avance plus, l'IA frappe « même à perte » (`weakensOnlyFoes`), sans demander si la capacité est
  perdue d'avance : Dévorêve sur un éveillé, 20 fois dans un même combat. Noté dans `.claude/deferred-findings.md`.
- Force Nature coûte 500 CT, l'attaque qu'elle devient jusqu'à 900 (Triplattaque). C'est un chiffre du jeu : pas touché.

## Refaire

`pnpm balance:bench --series carriers --moves nature-power --rival <fichier.ts> --rounds 101-130 --out <fichier.jsonl>`.
`--moves a,b+c` : certains portent a, d'autres b et c ensemble. Compter par paire, comme au plan 342.
