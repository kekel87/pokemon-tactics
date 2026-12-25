# Plan 327 : le contenu qui manque encore au mode Combat, générations 1 à 9

Statut : done (2026-12-25). Branche `contenu-manquant`, partie de fbdec6c5 (`grande-reunion`).

## Ce que tu verras à l'écran

- Morsure, Cascade, Lame d'Air et Coup d'Boule apeurent parfois leur cible, comme leur description l'annonce déjà.
- Exécu-Son empêche la cible de lancer une capacité sonore ; elle apparaît grisée dans son menu, avec la raison.
- Taillade frappe deux fois plus fort à chaque coup réussi d'affilée, l'aperçu suit.
- Psycho-Croc et Taurogne brisent les écrans, Cryo-Pirouette et Métalliroue effacent le champ sous la cible.
- Frappe Atlas et Ombre Nocturne font toujours autant de dégâts que le niveau du lanceur.

## Méthode et sources

- Comparaison automatique des 770 capacités codées avec `packages/data/.cache/showdown/moves.json` et
  `champions/moves.ts` (précision, puissance, priorité, critique, coups multiples, soin, recul, chances et crans des
  effets ajoutés, drapeaux), puis lecture une par une des textes anglais (`text-moves.ts`) face à ce que le moteur fait.
- Talents et objets : présence d'un effet lu par le core, et relecture des « Précisions » de `docs/abilities-system.md`.
- Ordre : les plus joués d'abord, d'après `packages/data/op-sets/op-sets.json` (754 sets, Pokémon Champions d'abord,
  Smogon ensuite). C'est la seule mesure d'usage du dépôt : elle compte des sets, pas des parties.

## Inventaire

### Absent

| Élément | Gén. | Pourquoi |
|---|---|---|
| Sommation (instruct) | 7G | Seul Gouroutan l'apprend, sans sprite. Reportée par le plan 312 |
| Goudronnage (tar-shot) | 8G | Seul Monthracite l'apprend, sans sprite. Reportée par le plan 312 |
| Troquenard (snap-trap), Mimétisme (mimicry) | 8G | Limonde de Galar, sans sprite |
| Éclat Spectral, Lance de Glace, Osmose Équine (deux talents) | 8G | Formes de Sylveroy, sans sprite |
| Crinière de Feu, Néméliosite, Hexadronite | 9G | Méga-Némélios et Méga-Hexadron, espèces sans sprite |

Aucun Pokémon jouable n'a donc de capacité, de talent ou d'objet absent, hors du périmètre écarté plus bas.
47 autres capacités ne sont apprises par personne dans les jeux récents (Pilonnage, Écume, Picanon…).

### Approximatif

« Sets » : nombre de sets d'`op-sets.json` qui l'utilisent.

| Capacité | Gén. | Sets | Les jeux | Notre jeu avant ce plan | Lot |
|---|---|---|---|---|---|
| Lame d'Air | 4G | 23 | apeure 30 % | rien | A |
| Éco-Sphère | 4G | 21 | Déf. Spé. -1, 10 % | rien | A |
| Cascade | 1G | 14 | apeure 20 % | rien | A |
| Tour Rapide | 2G | 8 | Vitesse +1 au lanceur | rien | A |
| Morsure | 1G | 7 | apeure 30 % | rien | A |
| Queue de Fer | 2G | 7 | Défense -1, 30 % | à chaque coup | A |
| Croissance | 1G | 6 | +2 au soleil | +1 toujours | A |
| Rafale Psy | 1G | 4 | confusion 10 % | rien | A |
| Croc de Mort | 1G | 4 | apeure 10 % | rien | A |
| Bulles d'O | 1G | 2 | Vitesse -1, 10 % | rien | A |
| Onde Boréale | 1G | 2 | Attaque -1, 10 % | à chaque coup | A |
| Électacle | 3G | 0 | recul 1/3, paralysie 10 % | rien | A |
| Éclate-Roc | 2G | 0 | Défense -1, 50 % | à chaque coup | A |
| Choc Mental | 1G | 0 | confusion 10 % | rien | A |
| Coup d'Boule | 1G | 0 | apeure 30 % | rien | A |
| Acide | 1G | 0 | Déf. Spé. -1, 10 % | à chaque coup | A |
| Exécu-Son | 7G | 10 | sons interdits à la cible, 2 tours | rien | B |
| Psycho-Croc | 7G | 9 | brise les écrans | rien | B |
| Taurogne | 9G | 0 | brise les écrans | rien | B |
| Cryo-Pirouette | 9G | 5 | efface le champ | rien | B |
| Métalliroue | 8G | 0 | échoue sans champ, l'efface | rien | B |
| Esprit Frappeur | 8G | 16 | échoue si la cible n'a pas d'objet | rien | B |
| Cent Rancunes | 8G | 0 | ×2 si une stat du lanceur a baissé | rien | B |
| Indignition | 9G | 1 | ×2 si sa dernière capacité a échoué | rien | B |
| Taillade | 2G | 0 | ×2 à chaque réussite, 160 au plus | rien | B |
| Dard Mortel | 6G | 0 | Attaque +3 sur un K.O. | rien | B |
| Volt Assaut | 9G | 1 | perd la moitié de ses PV s'il rate | rien | B |
| Frappe Atlas | 1G | 4 | dégâts égaux au niveau | puissance 40 | C |
| Ombre Nocturne | 1G | 1 | dégâts égaux au niveau | puissance 50 | C |
| Ampleur | 2G | 0 | puissance tirée de 10 à 150 | 70 fixe | C |
| Anti-Brume | 4G | 1 | ôte aussi les écrans adverses | pièges seulement | C |
| Vibra Soin | 5G | 0 | 3/4 des PV avec Méga Blaster | 1/2 toujours | C |
| Soin Floral | 7G | 0 | 2/3 des PV sur Champ Herbu | 1/2 toujours | C |

Talents : aucun écart dans le code. `docs/abilities-system.md` en annonçait quatre qui n'existent plus (Contestation et
Simple face à Intimidation, Light Metal et Heavy Metal face à Brise Moule) ; la page est corrigée.

Origine : les lots 102 et 103 ont livré ces capacités sans leur effet, en l'écrivant (« Riders complexes différés ») ;
aucune décision ne valide l'état actuel.

### Écarté exprès

| Élément | Décision |
|---|---|
| Zarbi, Puissance Cachée | `decision-1265`, `decision-1272` |
| Queulorior | `decision-1265` |
| Kyogre et Groudon Primo, Terre Finale, Mer Primaire ; Necrozma Ultra, Cérébro-Force | hors périmètre des plans 314 et 318 |
| Boule Fumée, Jus de Baie | plan 256, décision 2 |
| Commandant | plan 325 : règle de combat double sans équivalent |
| Corps Maudit rend confus | `decision-302` |
| Lavabo et Paratonnerre sans redirection, Aéroporté sans Vent Arrière | `decision-1279`, `decision-639` |
| Casse-Brique : ×2 et brise l'écran seulement sur son lanceur | `decision-374` |
| Moiteur limitée aux cibles, Régé-Force en soin passif | `decision-559`, plan 136 |
| Rancune | `decision-605` |

### Bloqué par un sprite

42 espèces et 12 formes, liste au plan 314 (« En attente d'un sprite ») et dans l'inventaire du plan 316. Toutes ont
déjà leurs capacités et leurs talents codés, sauf ceux du tableau « Absent ».

## Lots

Les trois lots sont codés.

- **A** : effets ajoutés manquants ou trop sûrs (16 capacités).
- **B** : effets propres laissés de côté par les plans 102 et 103 (11 capacités).
- **C** : dégâts fixes, Ampleur, Anti-Brume, soins renforcés (6 capacités).

## Choix par défaut, à valider

- **Exécu-Son** dure comme Anti-Soin : la cible est muette pendant un de ses tours.
- **Psycho-Croc, Taurogne** suivent la règle de Casse-Brique (`decision-374`) sans le ×2 : les écrans tombent si la cible en
  est le lanceur, et toutes ses auras avec.
- **Cryo-Pirouette, Métalliroue** ne regardent et n'effacent que le champ sous la cible.
- **Esprit Frappeur** : l'aperçu n'annonce l'échec que si l'absence d'objet est déjà connue.
- **Cent Rancunes** compte une baisse subie depuis la fin du dernier tour du lanceur.
- **Taillade** repart de zéro après un échec ou une autre capacité.
- **Volt Assaut** lancé sans personne sur sa trajectoire est un déplacement : il ne coûte rien.
- **Frappe Atlas, Ombre Nocturne** gardent leur portée et leur coût en temps ; les types immunisés restent immunisés.
- **Ampleur** : un seul tirage pour toutes les cibles.
- **Anti-Brume** agit à 2 cases autour du lanceur : pièges, auras des adversaires, et champs posés sur sa propre case.

- **Croc Fatal, Effort** ne font plus rien à un Spectre, comme dans les jeux (type Normal, `moves.json` de Showdown).
  Ire de la Nature (Fée) et Cataclysme (Ténèbres) n'ont aucun type immunisé en face ; Balance, capacité de statut, passe.
  Protection et ses variantes les arrêtaient déjà toutes : seul un commentaire disait le contraire. Garde Mystik les
  arrête aussi.
- **Mania, Colère, Danse Fleurs, Grand Courroux, Brouhaha** : un tour passé sans relancer la capacité compte quand même.
  Le verrou tombe donc toujours, et la confusion de fin vient avec, sauf pour Brouhaha.

## Corrigé en chemin

- L'IA qui voit que plus rien n'avance frappe au lieu de tourner autour de sa cible, et ne repose plus Champ Herbu.
- Le constructeur d'équipe lit le coût en temps là où le combat le lit : Ampleur, Frustration et Retour s'y trompaient.
- Peur et Confusion n'avaient pas d'icône : leur chance s'affichait seule. Leur nom est écrit.

## Décisions à poser

Les deux premières sont dans TACHE-52 ; la troisième attend un sprite.

1. **Aire d'Eau, Aire de Feu, Aire d'Herbe** : dans les jeux, deux Aires d'alliés se combinent (puissance 150 et un effet de
   terrain de 4 tours : arc-en-ciel, mer de feu, marécage). Options : A, la combinaison complète avec trois zones
   nouvelles ; B, défaut conseillé, seulement la puissance 150 quand l'action précédente de l'équipe était une autre
   Aire, comme Chant Canon ; C, rien.
2. **Illusion** (Zoroark, dans Champions) : prendre l'apparence du dernier coéquipier jusqu'au premier coup reçu. Toute la
   carte est visible et chacun a vu les deux équipes se placer. Options : A, l'apparence est prise avant le placement, et
   deux fois le même Pokémon apparaît ; B, défaut conseillé, attendre un vrai choix sur l'information cachée ; C, un
   bonus de remplacement.
3. **Sommation** : un allié rejoue aussitôt sa dernière capacité. Défaut conseillé : attendre le sprite de Gouroutan.
