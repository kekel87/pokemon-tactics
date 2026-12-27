# Plan 345 : le Méga-Anneau à la première Ligue, des gemmes dans chaque région

> **Statut : in-progress** (codé, recette à faire) · Branche `mega-ligue` · Décision de l'humain : `decision-1344` ·
> Suite du plan 334. Ce qui est sous « Choix par défaut » n'est pas validé.

## Ce que tu verras à l'écran

- Première Ligue gagnée, dans n'importe quelle région : de retour sur la carte, Pierre Rochard te remet le Méga-Anneau.
- Tu passes par la Tour Maîtrise de Kalos avant : Cornélius te le donne, comme aujourd'hui, et Pierre ne vient pas.
- Tu montes à la Tour Maîtrise avec l'anneau déjà en poche : Cornélius le reconnaît, il n'en donne pas un second.
- Avec l'anneau, « Ramasser la Méga-Gemme » apparaît dans les lieux des huit autres régions, là où vit le Pokémon.
- Un outil déjà reçu ailleurs ne se reçoit pas deux fois : le personnage le reconnaît et donne autre chose (tableau).

| Scène | Outil déjà en poche | À la place |
|---|---|---|
| Kanto, Tour Pokémon, M. Fuji | Pokéflûte | une Poké Ball |
| Sinnoh, immeuble de Vestigion, le patron du magasin de vélos | Bicyclette | une Super Potion |
| Galar, Route 5, le cycliste | Bicyclette | une Poké Ball |

## Comment

- L'anneau se décide sur l'état de la partie, sans drapeau : une Ligue gagnée et pas d'anneau (`awaitsMegaRing`). Une
  ancienne partie et une page fermée avant le don repassent donc par la scène ; l'anneau en poche la fait taire.
- Les gemmes se placent seules (`habitat-mega-stones.ts`) : pour chaque espèce, le lieu le moins chargé en gemmes où
  vit sa lignée. Un Pokémon unique, reçu ou de départ : à son lieu, une fois possédé.
- Une même gemme attend dans plusieurs régions ; prise une fois, elle disparaît des autres.
- `ifOwned`, sur la récompense d'un lieu et sur le gain d'une visite, remplace l'objet clé ; le drapeau se pose pareil.

## Choix par défaut, à relire en recette

- **Pierre Rochard** : c'est lui qui remet le Méga-Bracelet dans Rubis Oméga et Saphir Alpha (Bulbapedia, « Mega
  Bracelet », relevé le 2026-12-27) ; il court déjà le monde après les pierres rares, et son portrait existe.
- **Là où l'espèce vit**, pas les lieux exacts de Rubis Oméga et Saphir Alpha : une seule règle pour huit régions.
- **Kalos garde sa liste** : des gemmes s'y prennent avant l'anneau (Prof. Platane, Baie Azur), comme dans le jeu.
- **21 gemmes nulle part** : leur Pokémon ne vit qu'à Kalos ou ne se rencontre pas (liste dans `mega-ring.test.ts`).
- **Une Poké Ball ou une Super Potion** : la région les offre déjà ailleurs ; l'autre cadeau commun, la Master Ball,
  reste unique par région.
- **Sans remplacement** : les magasins de vélos et la Pension d'Unys disparaissent du menu de qui roule déjà, et le
  majordome de Kalos reconnaît la Pokéflûte sans rien donner.

## Recette

- `?aventure=1&sauvegarde=apres-ligue` : Pierre arrive à l'ouverture. Une Alakazamite attend ensuite sur la Route 24.
- `?aventure=1&sauvegarde=champion` : le dernier combat de la Ligue, puis l'anneau de retour sur la carte.
- `?aventure=1&sauvegarde=kalos-mega` : la scène de Cornélius, inchangée.
