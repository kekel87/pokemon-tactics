# Plan 317 : les talents qui ne faisaient rien

Statut : codé, recette à faire. Branche `contenu-especes`, partie de 5c6a63e3.

## Ce que tu verras à l'écran

- Une capacité prioritaire dans les jeux (Vive-Attaque, Bluff, Coup Bas), lancée sur un porteur de Prestance Royale ou sur un allié à côté de lui, ne fait plus rien : le talent s'annonce.
- Un porteur de Repli Tactique qui passe sous la moitié de ses PV rentre sur sa zone de placement.
- Après une Danse Lames, un porteur de Danseuse à 3 cases ou moins danse à son tour.
- Une baie mangée par un porteur de Ruminant est remangée à la fin de son tour suivant.
- Les descriptions de ces talents ne disent plus « Sans effet pour l'instant ».

## Talents

« Allié proche » : à 2 cases ou moins, comme les autres talents d'équipe. « Arriver » : revenir sur sa zone de placement
(Escampette, Bouton Fuite, Sac Fuite, Carton Rouge, Hurlement…) ou se replier avec Demi-Tour. Un Pokémon « vient
d'arriver » jusqu'au début de son prochain tour.

| Talent | Effet officiel | Sur la grille | Mécanisme repris |
|---|---|---|---|
| Corps Coloré, Prestance Royale, Armure Caudale | L'ennemi ne peut pas viser le porteur ni ses alliés avec une capacité prioritaire | Pareil, pour le porteur et ses alliés à 2 cases ; une ruée s'arrête devant (réponse de Michaël, 2026-12-24 : canon, les autres ruées passent) | Priorité de la référence ; tri des cibles de Miroir Magik |
| Force Fongique | Ses capacités de statut partent en dernier et ignorent le talent adverse | Elles coûtent 25 % de CT en plus et ignorent le talent adverse | Frein, Brise Moule |
| Filature | Dégâts ×2 sur une cible qui vient d'entrer | Dégâts ×2 sur une cible qui vient d'arriver | Bonus de dégâts des talents |
| Repli Tactique, Escampette | Sort du combat en passant sous la moitié des PV | Revient sur sa zone de placement, après une attaque, un recul, un piège ou les dégâts de fin de tour | Sac Fuite |
| Aux Petits Soins | En entrant, soigne l'allié de 1/4 | En arrivant, soigne ses alliés proches de 1/4 | Passe des auras |
| Collab | En entrant, copie les changements de stats de l'allié | En arrivant, copie ceux de l'allié proche le plus près | Boost |
| Brise-Barrière | En entrant, retire les écrans des deux camps | En arrivant, retire tous les écrans du terrain | Casse-Brique |
| Ruminant | Remange sa baie à la fin du tour suivant | Pareil, sur ses propres tours | Bajoues |
| Symbiose | Donne son objet à l'allié qui vient d'utiliser le sien | Pareil, à un allié proche | Lecture des objets consommés |
| Opportuniste | Copie les hausses de stats adverses | Pareil, pour les ennemis à 3 cases ou moins, sans limite d'usage | Feuille Copieuse |
| Ramassage | En fin de tour, ramasse un objet utilisé ce tour-ci à côté | En fin de tour, ramasse l'objet d'un Pokémon adjacent qui l'a utilisé depuis le début de son dernier tour | Récolte |
| Receveur | Prend le talent d'un allié mis K.O. | Pareil, pour un allié proche | Imitation |
| Danseuse | Rejoue aussitôt toute danse | Pareil, pour une danse lancée à 3 cases ou moins | Saisie |
| Emprise Toxique | Ses capacités qui empoisonnent rendent aussi confus | Pareil | Statuts donnés par un talent |
| Propulseur, Nerfs d'Acier | Ignorent les redirections | Ne se tournent pas vers le lanceur de Par Ici ou de Poudre Fureur | Decision-639 |
| Moteur à Hadrons | Atq. Spé. ×4/3 sous Champ Électrifié | Pareil, si le porteur est dans la zone | Pouls Orichalque |
| Paléosynthèse, Charge Quantique | Meilleure stat ×1,3, Vitesse ×1,5 | Un pic de Vitesse multiplie la Vitesse par 1,5 avant la courbe de CT | Vent Arrière |
| Toxitouche | Poison simple, 30 % au contact | Pareil (c'était un poison grave) | |
| Pose Spore | 11 % sommeil, 10 % paralysie, 9 % poison | Pareil (c'était 10 % chacun) | |

## Décisions déjà prises, respectées

- **Lavabo sans redirection, Aéroporté sans Vent Arrière** : décision 1279, validée en recette le 2026-12-09. Rien de codé.
  Paratonnerre n'a pas de redirection non plus : aucune n'existe sur la grille (décision 639).
- **Corps Maudit** : décision 302, inchangé.

## Choix par défaut, à valider

1. **Ruées** : toutes comptent comme prioritaires, même Bélier, comme face au Champ Psychique. L'attaquant ne se blesse pas.
2. **Filature** : rien au début du combat, sinon le premier coup serait toujours doublé.
3. **Aux Petits Soins, Collab, Brise-Barrière** : rien au début du combat (personne n'est blessé, monté ni protégé). Ils ne
   servent donc qu'après un repli.
4. **Repli Tactique, Escampette** : sans case libre et sûre, le porteur reste. Un déplacement qui a déclenché le repli
   ne s'annule plus. Un seul repli par action : un objet qui a déjà renvoyé le porteur suffit. Les PV donnés ou partagés
   (Clonage, Cognobidon, Malédiction, Queulonage, Balance) ne comptent pas. Une attaque renforcée par Sans Limite ne
   déclenche ni le repli, ni Carton Rouge, ni Bouton Fuite.
5. **Portées** : 2 cases pour les alliés, 3 pour Opportuniste (comme Feuille Copieuse) et Danseuse (comme Saisie).
6. **Danseuse** : ne copie ni une danse déjà copiée, ni Danse Lune, qui mettrait le porteur K.O. Elle ne la bloque pas
   sur Danse Fleurs. Une danse offensive ne vise que des ennemis ; Danse-Folle balaie autour de la danseuse, alliés compris.
   Ce qui empêche une capacité empêche la danse (recharge, peur, Provoc, Entrave, Possessif, objet Choix, Attraction,
   confusion), sans rien user de leur durée. La paralysie n'arrête que Danse Aquatique, une ruée, comme sur la grille.
   La danse copiée tire sa précision et compte l'orientation, la hauteur et le terrain.
7. **Fantômasque et Tête de Gel** : la prévision n'en tient compte qu'une fois le talent révélé, pour toi comme pour l'IA
   (la Difficile voit tout).
8. **Objets** : un Ballon éclaté ne se ramasse ni ne se recycle, mais appelle Symbiose. Un objet lancé par Dégommage se
   ramasse et appelle Symbiose ; il reste non recyclable (décision 566, alors que Showdown le permet).
9. **Finitions, comme dans les jeux** : Gyroballe et Boule Élek suivent la vraie Vitesse (paralysie, météo, objet, Vent
   Arrière et Permuvitesse compris), Orbe Vie coûte aussi ses PV sur un Clone, et une capacité appelée par Assistance ou
   Métronome qui n'a aucune cible possible échoue en dépensant le tour.
   Courroupace et Folle Furie attendent le dernier coup d'une capacité à plusieurs coups. Parapluie Solide annule Glissade,
   Chlorophylle, Force Soleil, Hydratation, Cuvette, Peau Sèche, Feuille Garde, Pouls Orichalque, Météo et Don Floral
   (pour qui tient le Parapluie) sous le soleil ou la pluie. Croc Fatal, Effort et Tout ou Rien réveillent Courroupace et
   Folle Furie. Derrière un
   Clone, la prévision annonce que le Clone encaisse et ne compte que les coups qui passent une fois le Clone brisé ; sous
   le brouillard, elle ne dit pas ce qu'il lui reste. La prévision tait un objet ou un talent caché qui change la Vitesse.

## Défauts corrigés au passage

- Anti-Air ne fait plus subir les pièges et le terrain à une cible déjà au sol.
- Croc Fatal, Effort et Tout ou Rien frappent le Clone.
- Orbe Vie coûte ses PV aussi quand Tête de Gel encaisse le coup, et Grelot Coque ne soigne plus sur un coup encaissé par une carapace.
- Riposte, Voile Miroir et Fulmifer ne renvoient qu'1 PV quand une carapace a encaissé le coup, le minimum des vrais jeux.

## Défauts anciens corrigés, à valider

Présents dans la version publiée. Un commit chacun, pour pouvoir en retirer un seul.

- **Taux de critique élevé.** Quinze capacités annonçaient un taux de critique élevé et n'en avaient pas : Tranch'Herbe, Poing Karaté, Tranche, Coup Croix, Pied Brûleur, Pince-Masse, Lame Feuille, Poison Croix, Queue-Poison, Lame de Roc, Tunnelier, Griffe Ombre, Tranch'Air, Coupe Psycho, Tranche-Nuit. Leur chance passe de 1 sur 24 à 1 sur 8. L'infobulle porte une ligne « Taux de critique élevé ».
  Recette : un Pokémon avec Tranche et Charge face à une cible. L'aperçu de Tranche affiche « Crit. 13 % », celui de Charge « Crit. 4 % ».
- **Vitesse et ordre des tours.** Glissade, Chlorophylle, Baigne Sable et Chasse-Neige (×2 sous leur météo), Pied Véloce (×1,5 avec un statut majeur, paralysie comprise), Début Calme (×0,5 pendant cinq tours) et la paralysie (×0,5) ne changeaient pas l'ordre des tours. Réponse de Michaël du 2026-12-24 : canon. Un ×2 ou un ×1,5 des jeux donne moitié plus de tours, comme Vent Arrière et Mouchoir Choix ; un ÷2 en retire un sur trois. Délestage et le pic de Vitesse de Paléosynthèse et de Charge Quantique suivent la même règle. La traduction du ×2 en +50 % est à confirmer en recette.
  Recette : Hastacuda (Glissade) face à un Pokémon de même Vitesse, pluie posée. La frise lui donne plus de tours que sans pluie ; un Ciel Gris sur le terrain annule le gain. Puis Cage Éclair sur la cible : elle recule dans la frise dès que la paralysie est posée.

## Recette

1. Vive-Attaque sur un porteur de Prestance Royale, puis sur son allié à 2 cases : aucun dégât, le talent s'annonce. Même chose avec Bluff. Roue de Feu, une ruée sans priorité, passe.
   À 3 cases : l'allié est touché.
2. Sarmuraï touché jusqu'à passer sous la moitié de ses PV : il rentre sur sa zone de placement.
3. Hurlement sur un ennemi, puis attaque d'un porteur de Filature avant qu'il rejoue : dégâts doublés.
4. Danse Lames à 2 cases d'un porteur de Danseuse : les deux gagnent 2 crans d'Attaque, une seule fois.
5. Porteur de Ruminant blessé qui mange sa Baie Sitrus : il la remange à la fin de son tour suivant.
6. Danse Lames face à un porteur d'Opportuniste et un porteur de Feuille Copieuse : chacun copie une fois.
7. Allié K.O. à côté d'un porteur de Receveur : le porteur affiche le talent du disparu.
8. Croc Fatal sur un Pokémon derrière un Clone : le Clone encaisse, les PV ne bougent pas.

## Vérification

- `plan-317-*.integration.test.ts`, un fichier par groupe.
- `NETWORK_VERSION` : 24 sur la branche `reunion`, les règles changent.
