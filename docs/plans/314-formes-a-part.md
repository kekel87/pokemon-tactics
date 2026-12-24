# Plan 314 : les formes à part et les espèces sous le seuil (lot E, générations 2 à 9)

> **Statut** : in-progress
> **Ouvert le** : 2026-12-23
> **Bloque la release ?** non, tout reste sur une branche jusqu'à la recette
> **Où** : carte TACHE-1, branche `formes-a-part` (générations 1 à 9 réunies avec les règles récentes), à côté du plan 312.
> **Hors périmètre** : Méga-Évolutions (`decision-1281`), Primo-Résurgence, Gigamax, capacités Z (donc Ultra-Necrozma), Téracristal (donc Terapagos et les masques téracristallisés d'Ogerpon). Aucune image générée : seuls les sprites déjà présents chez PMDCollab entrent.

## Ce que tu verras à l'écran

- Dans le constructeur d'équipe, les formes régionales et les formes choisies sont des cases à part : Feunard d'Alola, Motisma Lavage, Lougaroc Nocturne, avec leur sprite, leurs types, leurs talents et leurs capacités.
- Donner une ROM à Silvallié, un Module à Genesect, l'Épée Rouillée à Zacian ou un masque à Ogerpon le fait entrer en combat sous sa forme.
- Exagide passe en Forme Assaut quand il attaque et revient en Parade avec Bouclier Royal ; Froussardine se disperse sous un quart de ses PV ; Bekaglaçon perd sa tête de glace et la retrouve sous la neige.
- Chaque changement de forme se voit : le nom du talent s'affiche, le sprite change, la fiche montre les nouvelles statistiques.

## 1. Les formes

**185 formes** dans la référence, hors périmètre exclu, plus les variantes de couleur ou de motif qui n'y ont pas d'entrée.

| Famille | Formes | Déjà en jeu | Entrent | Attendent un sprite | Autre |
|---|---|---|---|---|---|
| Régionale | 57 | 0 | 56 | 1 (Limonde de Galar) | |
| Constructeur | 49 | 0 | 38 | 10 | 1 devient un talent (Amphinobi Synergie) |
| Objet | 46 | 18 (Arceus, Giratina) | 28 | 0 | |
| Combat | 19 | 4 (Morphéo, Ceriflor) | 13 | 0 | 2 écartées (Ultra-Necrozma, Amphinobi Forme Sacha) |
| Visuelle | 14 | 0 | 0 | 1 (Zarude Papa) | 12 gardent une seule apparence, 1 devient un talent (Rocabot Tempo Perso) |
| **Total** | **185** | **22** | **135** | **12** | **16** |

Vingt n'ont pas de sprite chez PMDCollab : les 12 qui attendent, 5 qui entrent quand même avec l'apparence de leur espèce, et 3 sans conséquence.

**Lecture du tableau.** La génération est celle où la forme apparaît. Le numéro de fichier de sprites, lui, suit l'espèce : Feunard d'Alola va dans `sprites-gen-1.bin`. Statistiques dans l'ordre PV/Attaque/Défense/Attaque Spéciale/Défense Spéciale/Vitesse. ★ = forme jouable dans Pokémon Champions, à servir en premier. « N capacités codées » : ce que la forme apprend parmi les capacités de la branche `generation-9`, avant le plan 312. Sprites sondés un par un chez PMDCollab le 23/12/2026.

**Familles** : *constructeur* (on la choisit dans l'équipe), *objet* (l'objet tenu la fixe au début du combat), *combat* (elle change pendant le combat), *visuelle* (rien ne change au combat), *régionale* (choisie elle aussi dans le constructeur).

### Génération 2

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Pichu Troizépi (`pichu-spiky-eared`) | oui, sans portrait | talent Statik | visuelle | une seule apparence |

### Génération 3

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Morphéo Forme Solaire (`castform-sunny`) | oui | type Feu | combat | déjà en jeu |
| Morphéo Forme Eau de Pluie (`castform-rainy`) | oui | type Eau | combat | déjà en jeu |
| Morphéo Forme Blizzard (`castform-snowy`) | oui | type Glace | combat | déjà en jeu |
| Deoxys Forme Attaque (`deoxys-attack`) | oui | stats 50/180/20/180/20/150 ; 119 capacités codées | constructeur | entre |
| Deoxys Forme Défense (`deoxys-defense`) | oui | stats 50/70/160/70/160/90 ; 119 capacités codées | constructeur | entre |
| Deoxys Forme Vitesse (`deoxys-speed`) | oui | stats 50/95/90/95/90/180 ; 119 capacités codées | constructeur | entre |

### Génération 4

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Cheniselle Cape Sable (`wormadam-sandy`) | oui | type Insecte/Sol ; stats 60/79/105/59/85/36 ; 56 capacités codées | constructeur | entre |
| Cheniselle Cape Déchet (`wormadam-trash`) | oui | type Insecte/Acier ; stats 60/69/95/69/95/36 ; 53 capacités codées | constructeur | entre |
| Ceriflor Temps Ensoleillé (`cherrim-sunshine`) | oui | rien au combat | combat | déjà en jeu |
| Motisma Chaleur (`rotom-heat`) ★ | oui | type Électrik/Feu ; stats 50/65/107/105/107/86 ; 43 capacités codées | constructeur | entre |
| Motisma Lavage (`rotom-wash`) ★ | oui | type Électrik/Eau ; stats 50/65/107/105/107/86 ; 43 capacités codées | constructeur | entre |
| Motisma Froid (`rotom-frost`) ★ | oui | type Électrik/Glace ; stats 50/65/107/105/107/86 ; 43 capacités codées | constructeur | entre |
| Motisma Hélice (`rotom-fan`) ★ | oui | type Électrik/Vol ; stats 50/65/107/105/107/86 ; 43 capacités codées | constructeur | entre |
| Motisma Tonte (`rotom-mow`) ★ | oui | type Électrik/Plante ; stats 50/65/107/105/107/86 ; 43 capacités codées | constructeur | entre |
| Giratina Forme Originelle (`giratina-origin`) | oui | stats 150/120/100/120/100/90 ; talent Lévitation ; poids 650 kg ; 87 capacités codées | objet | déjà en jeu (Orbe Platiné) |
| Shaymin Forme Céleste (`shaymin-sky`) | oui | type Plante/Vol ; stats 100/103/75/120/75/127 ; talent Sérénité ; poids 5,2 kg ; 64 capacités codées | constructeur | entre |
| Arceus, 17 types (`arceus-*`) | oui | type seul | objet | déjà en jeu (Plaques) |

### Génération 5

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Bargantua Motif Bleu (`basculin-blue-striped`) | oui | talent Tête de Roc, Adaptabilité, Brise Moule ; 69 capacités codées | constructeur | entre |
| Darumacho Mode Transe (`darmanitan-zen`) | oui | type Feu/Psy ; stats 105/30/105/140/105/55 ; talent Mode Transe | combat | entre |
| Boréas Forme Totémique (`tornadus-therian`) | non | stats 79/100/80/110/90/121 ; talent Régé-Force ; 74 capacités codées | constructeur | attend un sprite |
| Fulguris Forme Totémique (`thundurus-therian`) | non | stats 79/105/70/145/80/101 ; talent Absorbe-Volt ; 81 capacités codées | constructeur | attend un sprite |
| Démétéros Forme Totémique (`landorus-therian`) | oui | stats 89/145/90/105/80/91 ; talent Intimidation ; 74 capacités codées | constructeur | entre |
| Kyurem Noir (`kyurem-black`) | oui | stats 125/170/100/120/90/95 ; talent Téra-Voltage ; 80 capacités codées | constructeur | entre |
| Kyurem Blanc (`kyurem-white`) | oui | stats 125/120/90/170/100/95 ; talent Turbo Brasier ; 80 capacités codées | constructeur | entre |
| Keldeo Aspect Décidé (`keldeo-resolute`) | non | rien au combat | visuelle | une seule apparence |
| Meloetta Forme Danse (`meloetta-pirouette`) | oui | type Normal/Combat ; stats 100/128/90/77/77/128 | combat | entre |
| Genesect Module Aqua (`genesect-douse`) | oui | 74 capacités codées | objet | entre |
| Genesect Module Choc (`genesect-shock`) | oui | 74 capacités codées | objet | entre |
| Genesect Module Pyro (`genesect-burn`) | oui | 74 capacités codées | objet | entre |
| Genesect Module Cryo (`genesect-chill`) | oui | 74 capacités codées | objet | entre |

### Génération 6

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Amphinobi Synergie (`greninja-bond`) | même apparence | talent Synergie ; 79 capacités codées | constructeur | entre comme talent d'Amphinobi |
| Floette Fleur Éternelle (`floette-eternal`) ★ | oui | stats 74/65/67/125/128/92 ; 49 capacités codées | constructeur | entre |
| Mistigrix Femelle (`meowstic-f`) | oui | talent Regard Vif, Infiltration, Battant ; 80 capacités codées | constructeur | entre |
| Exagide Forme Assaut (`aegislash-blade`) | oui | stats 60/140/50/140/50/60 | combat | entre |
| Pitrouille Taille Mini (`pumpkaboo-small`) | oui, sans portrait | stats 44/66/70/44/55/56 ; poids 3,5 kg ; 67 capacités codées | constructeur | entre |
| Pitrouille Taille Maxi (`pumpkaboo-large`) | oui, sans portrait | stats 54/66/70/44/55/46 ; poids 7,5 kg ; 67 capacités codées | constructeur | entre |
| Pitrouille Taille Ultra (`pumpkaboo-super`) | oui, sans portrait | stats 59/66/70/44/55/41 ; poids 15 kg ; 67 capacités codées | constructeur | entre |
| Banshitrouye Taille Mini (`gourgeist-small`) ★ | non | stats 55/85/122/58/75/99 ; poids 9,5 kg ; 75 capacités codées | constructeur | entre, sprite de Banshitrouye |
| Banshitrouye Taille Maxi (`gourgeist-large`) ★ | non | stats 75/95/122/58/75/69 ; poids 14 kg ; 75 capacités codées | constructeur | entre, sprite de Banshitrouye |
| Banshitrouye Taille Ultra (`gourgeist-super`) ★ | oui, sans portrait | stats 85/100/122/58/75/54 ; poids 39 kg ; 75 capacités codées | constructeur | entre |
| Xerneas Mode Paisible (`xerneas-neutral`) | oui | rien au combat | visuelle | une seule apparence |
| Zygarde Forme 10 % (`zygarde-10`) | oui | stats 54/100/71/61/85/115 ; poids 33,5 kg ; 12 capacités codées | constructeur | entre |
| Zygarde Forme Parfaite (`zygarde-complete`) | oui | stats 216/100/121/91/95/85 ; talent Rassemblement ; poids 610 kg | combat | entre |
| Hoopa Déchaîné (`hoopa-unbound`) | oui | type Psy/Ténèbres ; stats 80/160/60/170/130/80 ; poids 490 kg ; 86 capacités codées | constructeur | entre |

### Génération 7

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Rattata d'Alola (`rattata-alola`) | oui | type Ténèbres/Normal ; talent Gloutonnerie, Agitation, Isograisse ; poids 3,8 kg ; 57 capacités codées | régionale | entre |
| Rattatac d'Alola (`raticate-alola`) | oui | type Ténèbres/Normal ; stats 75/71/70/40/80/77 ; talent Gloutonnerie, Agitation, Isograisse ; poids 25,5 kg ; 68 capacités codées | régionale | entre |
| Raichu d'Alola (`raichu-alola`) ★ | oui | type Électrik/Psy ; stats 60/85/50/95/85/110 ; talent Surf Caudal ; poids 21 kg ; 107 capacités codées | régionale | entre |
| Sabelette d'Alola (`sandshrew-alola`) | oui | type Glace/Acier ; stats 50/75/90/10/35/40 ; talent Rideau Neige, Chasse-Neige ; poids 40 kg ; 86 capacités codées | régionale | entre |
| Sablaireau d'Alola (`sandslash-alola`) | oui | type Glace/Acier ; stats 75/100/120/25/65/65 ; talent Rideau Neige, Chasse-Neige ; poids 55 kg ; 95 capacités codées | régionale | entre |
| Goupix d'Alola (`vulpix-alola`) | oui | type Glace ; talent Rideau Neige, Alerte Neige ; 80 capacités codées | régionale | entre |
| Feunard d'Alola (`ninetales-alola`) ★ | oui | type Glace/Fée ; stats 73/67/75/81/100/109 ; talent Rideau Neige, Alerte Neige ; 87 capacités codées | régionale | entre |
| Taupiqueur d'Alola (`diglett-alola`) | oui | type Sol/Acier ; stats 10/55/30/35/45/90 ; talent Voile Sable, Mèche Rebelle, Force Sable ; poids 1 kg ; 76 capacités codées | régionale | entre |
| Triopikeur d'Alola (`dugtrio-alola`) | oui | type Sol/Acier ; stats 35/100/60/50/70/110 ; talent Voile Sable, Mèche Rebelle, Force Sable ; poids 66,6 kg ; 86 capacités codées | régionale | entre |
| Miaouss d'Alola (`meowth-alola`) | oui | type Ténèbres ; stats 40/35/35/50/40/90 ; talent Ramassage, Technicien, Phobique ; 83 capacités codées | régionale | entre |
| Persian d'Alola (`persian-alola`) ★ | oui | type Ténèbres ; stats 65/60/60/75/65/115 ; talent Toison Épaisse, Technicien, Phobique ; poids 33 kg ; 91 capacités codées | régionale | entre |
| Racaillou d'Alola (`geodude-alola`) | oui | type Roche/Électrik ; talent Magnépiège, Fermeté, Peau Électrique ; poids 20,3 kg ; 74 capacités codées | régionale | entre |
| Gravalanch d'Alola (`graveler-alola`) | oui | type Roche/Électrik ; talent Magnépiège, Fermeté, Peau Électrique ; poids 110 kg ; 82 capacités codées | régionale | entre |
| Grolem d'Alola (`golem-alola`) | oui | type Roche/Électrik ; talent Magnépiège, Fermeté, Peau Électrique ; poids 316 kg ; 91 capacités codées | régionale | entre |
| Tadmorv d'Alola (`grimer-alola`) | oui | type Poison/Ténèbres ; talent Toxitouche, Gloutonnerie, Osmose ; poids 42 kg ; 92 capacités codées | régionale | entre |
| Grotadmorv d'Alola (`muk-alola`) | oui | type Poison/Ténèbres ; talent Toxitouche, Gloutonnerie, Osmose ; poids 52 kg ; 100 capacités codées | régionale | entre |
| Noadkoko d'Alola (`exeggutor-alola`) | oui | type Plante/Dragon ; stats 95/105/85/125/75/45 ; talent Fouille, Récolte ; poids 415,6 kg ; 105 capacités codées | régionale | entre |
| Ossatueur d'Alola (`marowak-alola`) | oui | type Feu/Spectre ; talent Corps Maudit, Paratonnerre, Tête de Roc ; poids 34 kg ; 113 capacités codées | régionale | entre |
| Amphinobi Forme Sacha (`greninja-ash`) | non | stats 72/145/67/153/71/132 ; talent Synergie | combat | écartée : n'existe plus en 9G |
| Plumeline Style Pom-Pom (`oricorio-pom-pom`) | oui | type Électrik/Vol ; 59 capacités codées | constructeur | entre |
| Plumeline Style Hula (`oricorio-pau`) | oui | type Psy/Vol ; 59 capacités codées | constructeur | entre |
| Plumeline Style Buyō (`oricorio-sensu`) | oui | type Spectre/Vol ; 59 capacités codées | constructeur | entre |
| Rocabot Tempo Perso (`rockruff-dusk`) | même apparence | talent Tempo Perso | visuelle | entre comme talent de Rocabot |
| Lougaroc Forme Nocturne (`lycanroc-midnight`) ★ | oui | stats 85/115/75/55/75/82 ; talent Regard Vif, Esprit Vital, Annule Garde ; 82 capacités codées | constructeur | entre |
| Lougaroc Forme Crépusculaire (`lycanroc-dusk`) ★ | oui | stats 75/117/65/55/65/110 ; talent Griffe Dure ; 75 capacités codées | constructeur | entre |
| Froussardine Forme Banc (`wishiwashi-school`) | oui | stats 45/140/130/140/135/30 ; poids 78,6 kg | combat | entre |
| Silvallié, 17 types (`silvally-*`) | oui | type seul | objet | entre (17 ROM) |
| Météno Forme Météore (`minior-meteor`) | oui | stats 60/60/100/60/100/60 ; poids 40 kg | combat | entre |
| Mimiqui Forme Démasquée (`mimikyu-busted`) | oui | rien au combat | combat | entre |
| Necrozma Crinière du Couchant (`necrozma-dusk-mane`) | non | type Psy/Acier ; stats 97/157/127/113/109/77 ; poids 460 kg | constructeur | attend un sprite |
| Necrozma Ailes de l'Aurore (`necrozma-dawn-wings`) | non | type Psy/Spectre ; stats 97/113/109/157/127/77 ; poids 350 kg | constructeur | attend un sprite |
| Ultra-Necrozma (`necrozma-ultra`) | oui | type Psy/Dragon ; stats 97/167/97/167/97/129 ; talent Cérébro-Force | combat | hors périmètre (capacité Z) |
| Magearna Couleur du Passé (`magearna-original`) | oui | rien au combat | visuelle | une seule apparence |

### Génération 8

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Miaouss de Galar (`meowth-galar`) | oui | type Acier ; stats 50/65/55/40/40/40 ; talent Ramassage, Griffe Dure, Tension ; poids 7,5 kg ; 74 capacités codées | régionale | entre |
| Caninos de Hisui (`growlithe-hisui`) | oui | type Feu/Roche ; stats 60/75/45/65/50/55 ; talent Intimidation, Torche, Tête de Roc ; poids 22,7 kg ; 53 capacités codées | régionale | entre |
| Arcanin de Hisui (`arcanine-hisui`) ★ | oui | type Feu/Roche ; stats 95/115/80/95/80/90 ; talent Intimidation, Torche, Tête de Roc ; poids 168 kg ; 70 capacités codées | régionale | entre |
| Ponyta de Galar (`ponyta-galar`) | oui | type Psy ; talent Fuite, Voile Pastel, Anticipation ; poids 24 kg ; 45 capacités codées | régionale | entre |
| Galopa de Galar (`rapidash-galar`) | oui | type Psy/Fée ; talent Fuite, Voile Pastel, Anticipation ; poids 80 kg ; 61 capacités codées | régionale | entre |
| Ramoloss de Galar (`slowpoke-galar`) | oui | type Psy ; talent Gloutonnerie, Tempo Perso, Régé-Force ; 77 capacités codées | régionale | entre |
| Flagadoss de Galar (`slowbro-galar`) ★ | oui | type Poison/Psy ; stats 95/100/95/100/70/30 ; talent Tir Vif, Tempo Perso, Régé-Force ; poids 70,5 kg ; 105 capacités codées | régionale | entre |
| Canarticho de Galar (`farfetch-d-galar`) | oui | type Combat ; stats 52/95/55/58/62/55 ; talent Impassible, Querelleur ; poids 42 kg ; 49 capacités codées | régionale | entre |
| Voltorbe de Hisui (`voltorb-hisui`) | oui | type Électrik/Plante ; poids 13 kg ; 46 capacités codées | régionale | entre |
| Électrode de Hisui (`electrode-hisui`) | oui | type Électrik/Plante ; poids 71 kg ; 51 capacités codées | régionale | entre |
| Smogogo de Galar (`weezing-galar`) | oui | type Poison/Fée ; talent Lévitation, Gaz Inhibiteur, Créa-Brume ; poids 16 kg ; 84 capacités codées | régionale | entre |
| M. Mime de Galar (`mr-mime-galar`) | oui | type Glace/Psy ; stats 50/65/65/90/90/100 ; talent Esprit Vital, Brise-Barrière, Corps Gel ; poids 56,8 kg ; 108 capacités codées | régionale | entre |
| Artikodin de Galar (`articuno-galar`) | oui | type Psy/Vol ; stats 90/85/85/125/100/95 ; talent Battant ; poids 50,9 kg ; 55 capacités codées | régionale | entre |
| Électhor de Galar (`zapdos-galar`) | oui | type Combat/Vol ; stats 90/125/90/85/90/100 ; talent Acharné ; poids 58,2 kg ; 59 capacités codées | régionale | entre |
| Sulfura de Galar (`moltres-galar`) | oui | type Ténèbres/Vol ; stats 90/85/90/100/125/90 ; talent Folle Furie ; poids 66 kg ; 51 capacités codées | régionale | entre |
| Typhlosion de Hisui (`typhlosion-hisui`) ★ | oui | type Feu/Spectre ; stats 73/84/78/119/85/95 ; talent Brasier, Fouille ; poids 69,8 kg ; 99 capacités codées | régionale | entre |
| Roigada de Galar (`slowking-galar`) ★ | oui | type Poison/Psy ; stats 95/65/80/110/110/30 ; talent Breuvage Suspect, Tempo Perso, Régé-Force ; 107 capacités codées | régionale | entre |
| Qwilfish de Hisui (`qwilfish-hisui`) | oui | type Ténèbres/Poison ; 66 capacités codées | régionale | entre |
| Farfuret de Hisui (`sneasel-hisui`) | oui | type Combat/Poison ; poids 27 kg ; 63 capacités codées | régionale | entre |
| Corayon de Galar (`corsola-galar`) | oui | type Spectre ; stats 60/55/100/65/100/30 ; talent Armurouillée, Corps Maudit ; poids 0,5 kg ; 67 capacités codées | régionale | entre |
| Zigzaton de Galar (`zigzagoon-galar`) | oui | type Ténèbres/Normal ; 54 capacités codées | régionale | entre |
| Linéon de Galar (`linoone-galar`) | oui | type Ténèbres/Normal ; 64 capacités codées | régionale | entre |
| Dialga Forme Originelle (`dialga-origin`) | oui | stats 100/100/120/150/120/90 ; poids 850 kg ; 87 capacités codées | objet | entre (Globe Adamant) |
| Palkia Forme Originelle (`palkia-origin`) | oui | stats 90/100/100/150/120/120 ; poids 660 kg ; 93 capacités codées | objet | entre (Globe Perlé) |
| Clamiral de Hisui (`samurott-hisui`) ★ | oui | type Eau/Ténèbres ; stats 90/108/80/100/65/85 ; talent Torrent, Incisif ; poids 58,2 kg ; 91 capacités codées | régionale | entre |
| Fragilady de Hisui (`lilligant-hisui`) | oui | type Plante/Combat ; stats 70/105/75/50/75/105 ; talent Chlorophylle, Agitation, Feuille Garde ; poids 19,2 kg ; 81 capacités codées | régionale | entre |
| Bargantua Motif Blanc (`basculin-white-striped`) | oui | talent Phobique, Adaptabilité, Brise Moule ; 45 capacités codées | constructeur | entre |
| Darumarond de Galar (`darumaka-galar`) | oui | type Glace ; poids 40 kg ; 57 capacités codées | régionale | entre |
| Darumacho de Galar (`darmanitan-galar`) | oui | type Glace ; talent Entêtement, Mode Transe ; poids 120 kg ; 73 capacités codées | régionale | entre |
| Darumacho de Galar Mode Transe (`darmanitan-galar-zen`) | non | type Glace/Feu ; stats 105/160/55/30/55/135 ; talent Mode Transe ; poids 120 kg | combat | entre, apparence d'avant |
| Tutafeh de Galar (`yamask-galar`) | oui | type Sol/Spectre ; stats 38/55/85/30/65/30 ; talent Âme Vagabonde ; 48 capacités codées | régionale | entre |
| Zorua de Hisui (`zorua-hisui`) | oui | type Normal/Spectre ; stats 35/60/40/85/40/70 ; 53 capacités codées | régionale | entre |
| Zoroark de Hisui (`zoroark-hisui`) ★ | oui | type Normal/Spectre ; stats 55/100/60/125/60/110 ; poids 73 kg ; 75 capacités codées | régionale | entre |
| Limonde de Galar (`stunfisk-galar`) ★ | non | type Sol/Acier ; stats 109/81/99/66/84/32 ; talent Mimétisme ; poids 20,5 kg ; 50 capacités codées | régionale | attend un sprite |
| Gueriaigle de Hisui (`braviary-hisui`) | oui | type Psy/Vol ; stats 110/83/70/112/70/65 ; talent Regard Vif, Sans Limite, Lentiteintée ; poids 43,4 kg ; 85 capacités codées | régionale | entre |
| Colimucus de Hisui (`sliggoo-hisui`) | oui | type Acier/Dragon ; stats 58/75/83/83/113/40 ; talent Herbivore, Coque Armure, Poisseux ; poids 68,5 kg ; 57 capacités codées | régionale | entre |
| Muplodocus de Hisui (`goodra-hisui`) ★ | oui | type Acier/Dragon ; stats 80/100/100/110/150/60 ; talent Herbivore, Coque Armure, Poisseux ; poids 334,1 kg ; 80 capacités codées | régionale | entre |
| Séracrawl de Hisui (`avalugg-hisui`) ★ | oui | type Glace/Roche ; stats 95/127/184/34/36/38 ; talent Prognathe, Corps Gel, Fermeté ; poids 262,4 kg ; 74 capacités codées | régionale | entre |
| Archéduc de Hisui (`decidueye-hisui`) ★ | oui | type Plante/Combat ; stats 88/112/80/95/95/60 ; talent Engrais, Querelleur ; poids 37 kg ; 91 capacités codées | régionale | entre |
| Nigosier Forme Gobe-Tout (`cramorant-gulping`) | non | rien au combat | combat | entre, sprite de Nigosier |
| Nigosier Forme Gobe-Chu (`cramorant-gorging`) | non | rien au combat | combat | entre, sprite de Nigosier |
| Salarsen Forme Grave (`toxtricity-low-key`) | oui | talent Punk Rock, Moins, Technicien ; 70 capacités codées | constructeur | entre |
| Théffroi Forme Authentique (`sinistea-antique`) | même apparence | rien au combat | visuelle | une seule apparence |
| Polthégeist Forme Authentique (`polteageist-antique`) | même apparence | rien au combat | visuelle | une seule apparence |
| Bekaglaçon Tête Dégel (`eiscue-noice`) | oui | stats 75/80/70/65/50/130 | combat | entre |
| Wimessir Femelle (`indeedee-f`) ★ | oui | stats 70/55/65/95/105/85 ; talent Tempo Perso, Synchro, Créa-Psy ; 45 capacités codées | constructeur | entre |
| Morpeko Mode Affamé (`morpeko-hangry`) | oui, sans Attack, Shoot ni Charge | rien au combat | combat | entre |
| Zacian Épée Suprême (`zacian-crowned`) | oui | type Fée/Acier ; stats 92/150/115/80/115/148 ; poids 355 kg | objet | entre |
| Zamazenta Bouclier Suprême (`zamazenta-crowned`) | oui | type Combat/Acier ; stats 92/120/140/80/140/128 ; poids 785 kg | objet | entre |
| Shifours Style Mille Poings (`urshifu-rapid-strike`) | oui | type Combat/Eau ; 71 capacités codées | constructeur | entre |
| Zarude Papa (`zarude-dada`) | non | rien au combat | visuelle | attend un sprite (Zarude aussi) |
| Sylveroy Cavalier du Froid (`calyrex-ice`) | non | type Psy/Glace ; stats 100/165/150/85/130/50 ; talent Osmose Équine ; poids 809,1 kg ; 104 capacités codées | constructeur | attend un sprite |
| Sylveroy Cavalier d'Effroi (`calyrex-shadow`) | non | type Psy/Spectre ; stats 100/85/80/165/100/150 ; talent Osmose Équine ; poids 53,6 kg ; 95 capacités codées | constructeur | attend un sprite |
| Paragruel Femelle (`basculegion-f`) ★ | oui | stats 120/92/65/100/75/78 ; 55 capacités codées | constructeur | entre |
| Amovénus Forme Totémique (`enamorus-therian`) | oui | stats 74/115/110/135/100/46 ; talent Envelocape ; 49 capacités codées | constructeur | entre |

### Génération 9

| Forme | Sprite | Ce qui change | Famille | Décision |
|---|---|---|---|---|
| Tauros de Paldea, Race Combative (`tauros-paldea-combat`) ★ | oui | type Combat ; stats 75/110/105/30/70/100 ; talent Intimidation, Colérique, Ruminant ; poids 115 kg ; 48 capacités codées | régionale | entre |
| Tauros de Paldea, Race Flamboyante (`tauros-paldea-blaze`) ★ | oui | type Combat/Feu ; stats 75/110/105/30/70/100 ; talent Intimidation, Colérique, Ruminant ; poids 85 kg ; 53 capacités codées | régionale | entre |
| Tauros de Paldea, Race Aquatique (`tauros-paldea-aqua`) ★ | oui | type Combat/Eau ; stats 75/110/105/30/70/100 ; talent Intimidation, Colérique, Ruminant ; poids 110 kg ; 52 capacités codées | régionale | entre |
| Axoloto de Paldea (`wooper-paldea`) | oui | type Poison/Sol ; talent Point Poison, Absorbe-Eau, Inconscient ; poids 11 kg ; 58 capacités codées | régionale | entre |
| Ursaking Lune Vermeille (`ursaluna-bloodmoon`) | oui | stats 113/70/120/135/65/52 ; talent Œil Révélateur ; poids 333 kg ; 66 capacités codées | constructeur | entre |
| Fragroin Femelle (`oinkologne-f`) | non | stats 115/90/70/59/90/65 ; talent Aroma-Voile, Gloutonnerie, Isograisse ; 49 capacités codées | constructeur | attend un sprite |
| Famignol Famille de Quatre (`maushold-four`) | oui | poids 2,8 kg | visuelle | une seule apparence |
| Tapatoès Plumage Bleu (`squawkabilly-blue`) | non | 44 capacités codées | constructeur | attend un sprite (Tapatoès aussi) |
| Tapatoès Plumage Jaune (`squawkabilly-yellow`) | non | talent Intimidation, Agitation, Sans Limite ; 44 capacités codées | constructeur | attend un sprite (Tapatoès aussi) |
| Tapatoès Plumage Blanc (`squawkabilly-white`) | non | talent Intimidation, Agitation, Sans Limite ; 44 capacités codées | constructeur | attend un sprite (Tapatoès aussi) |
| Superdofin Forme Super (`palafin-hero`) | oui | stats 100/160/97/106/87/100 ; poids 97,4 kg | combat | entre |
| Nigirigon Forme Affalée (`tatsugiri-droopy`) | oui | rien au combat | visuelle | une seule apparence |
| Nigirigon Forme Raide (`tatsugiri-stretchy`) | oui | rien au combat | visuelle | une seule apparence |
| Deusolourdo Forme Triple (`dudunsparce-three-segment`) | non | poids 47,4 kg | visuelle | une seule apparence |
| Mordudor Forme Marche (`gimmighoul-roaming`) | oui | stats 45/30/25/75/45/80 ; talent Fuite ; poids 0,1 kg ; 17 capacités codées | constructeur | entre |
| Poltchageist Forme Onéreuse (`poltchageist-artisan`) | même apparence | rien au combat | visuelle | une seule apparence |
| Théffroyable Forme Exceptionnelle (`sinistcha-masterpiece`) | même apparence | rien au combat | visuelle | une seule apparence |
| Ogerpon Masque du Puits (`ogerpon-wellspring`) | oui | type Plante/Eau ; talent Absorbe-Eau ; 59 capacités codées | objet | entre |
| Ogerpon Masque du Fourneau (`ogerpon-hearthflame`) | oui | type Plante/Feu ; talent Brise Moule ; 59 capacités codées | objet | entre |
| Ogerpon Masque de la Pierre (`ogerpon-cornerstone`) | oui | type Plante/Roche ; talent Fermeté ; 59 capacités codées | objet | entre |

### Différences seulement visuelles, absentes du tableau

Défaut pour toutes : une seule apparence, celle de l'espèce déjà en jeu.

| Espèce | Variantes | Sprites chez PMDCollab |
|---|---|---|
| Zarbi | 28 signes | tous |
| Cheniti | Cape Sable, Cape Déchet | tous. Cheniselle, elle, change de type : voir le tableau |
| Sancoki, Tritosor | Mer Orient | tous |
| Vivaldaim, Haydaim | Été, Automne, Hiver | tous |
| Prismillon | 20 motifs, dont Fantaisie et Poké Ball | 19 variantes trouvées |
| Flabébé, Floette, Florges | Fleur Jaune, Orange, Bleue, Blanche | tous ; pas de portrait pour Flabébé ni Floette |
| Couafarel | 9 coupes | la coupe Kabuki seulement |
| Météno | 7 couleurs de Noyau | toutes |
| Charmilly | 63 combinaisons crème et décor | toutes |
| Pikachu | casquettes et costumes | Cosplay et Catcheur seulement |

Pikachu et Évoli Partenaires (Let's Go) restent dehors : ils n'existent que dans ces jeux.

### Espèces sous le seuil de capacités ou de sprites

| Espèce | Ce qui bloquait | Décision |
|---|---|---|
| Cosmog (`cosmog`) | 2 capacités : Trempette, Téléport | fait à part, branche `contenu-especes` |
| Cosmovum (`cosmoem`) | 3 capacités avec l'héritage : Force Cosmique, Trempette, Téléport | fait à part, branche `contenu-especes` |
| Larvadar (`blipbug`) | 1 capacité : Survinsecte | fait à part, branche `contenu-especes` |
| Verpom (`applin`) | 3 capacités : Étonnement, Repli, Bond | fait à part, branche `contenu-especes` |
| Queulorior (`smeargle`) | 1 capacité : Gribouille, écartée par `decision-1265` et `decision-1272` | reste dehors |
| Zarbi (`unown`) | 1 capacité : Puissance Cachée, écartée par `decision-1265` et `decision-1272` | reste dehors |
| Wagomine (`carkol`) | sprite absent au cadrage de la 8G, **présent aujourd'hui** (13 animations) | fait à part, branche `contenu-especes` |
| Mordudor (`gimmighoul`) | la Forme Coffre n'a pas de sprite, la Forme Marche oui | entre par la Forme Marche |
| Autres espèces absentes du roster | aucun sprite d'animation chez PMDCollab | les 39 autres attendent ; `scripts/generation-inventory.ts` les liste |

Le seuil de 4 capacités a déjà une exception : Métamorph, jouable avec Morphing seul (`decision-654`).

## 2. Les formes qui changent en combat

### Règles communes

1. Changer de forme remplace types, statistiques et poids, puis recalcule déplacement et initiative. Les crans, le statut, l'objet et les PV courants restent. Seul Zygarde change de PV.
2. Le changement affiche le nom du talent (`AbilityActivated`), puis `FormChanged` : sprite, fiche et ordre des tours suivent.
3. Aucun changement sur un Pokémon morphosé (`transformState`). Ces talents ne se copient pas, ne s'échangent pas et ne se suppriment pas.
4. Un K.O. rend la forme de départ et recharge la protection. Un allié ranimé revient donc entier.
5. Annuler un déplacement rend aussi la forme d'avant.
6. Pas de sprite pour la forme : l'apparence d'avant reste, l'événement et la fiche disent le changement.
7. « Fin de tour » = la fin du tour du porteur. « Entrer au combat » = le début du combat.

### Forme par forme

| Forme | Déclencheur et retour | PV et statistiques | IA et prévision | Déjà dans le code |
|---|---|---|---|---|
| **Exagide**, Déclic Tactique | Avant une attaque : Assaut. Avant Bouclier Royal : Parade. Une autre capacité de statut ne change rien | Assaut 60/140/50/140/50/60, Parade 60/50/140/50/140/60 | La prévision de ses attaques lit la Forme Assaut, même depuis Parade. L'IA compte qu'il finit son tour fragile, et la valeur de Bouclier Royal | Talent marqueur sans effet. **Aucune accroche « avant une capacité »** : à créer. Bouclier Royal : plan 312, lot 6b |
| **Froussardine**, Banc | Début du combat et chaque fin de tour : Banc au-dessus de 1/4 des PV, Solitaire sinon. Niveau 20 au moins | Banc 45/140/130/140/135/30, 78,6 kg ; Solitaire 45/20/20/25/25/40, 0,3 kg | L'IA gagne à la faire passer sous 1/4, et à soigner la sienne. La prévision reste juste : la forme ne bouge qu'en fin de tour | Talent marqueur |
| **Météno**, Bouclier-Carcan | Début du combat et chaque fin de tour : Météore au-dessus de la moitié des PV, Noyau sinon | Météore 60/60/100/60/100/60, 40 kg, aucun statut majeur ni Bâillement ; Noyau 60/100/60/100/60/120, 0,3 kg | Ne pas gaspiller un statut sur Météore (déjà bloqué). Descendre sous la moitié le rend rapide et fragile | Immunité codée, sans changement de forme |
| **Bekaglaçon**, Tête de Gel | Premier coup physique : 0 dégât, Tête Dégel. La tête revient quand la neige se lève | Tête de Gel 75/80/110/65/90/50, Tête Dégel 75/80/70/65/50/130 | 0 dégât déjà prévu par `firstHitShell`. Reste à valoir : casser la tête avec un petit coup, frapper en spécial, poser la neige | Coup annulé, une fois par combat. Manquent les statistiques, le sprite et le retour |
| **Mimiqui**, Fantômasque | Premier coup : le déguisement casse. Pas de retour | Identiques ; coûte 1/8 des PV max | Déjà prévu par `firstHitShell`. Reste à valoir : casser le déguisement avec un petit coup | Fait, sauf le sprite Démasqué |
| **Darumacho**, Mode Transe (talent caché) | Chaque fin de tour : Transe à la moitié des PV ou moins, retour au-dessus | Transe Feu/Psy 105/30/105/140/105/55 ; Transe de Galar Glace/Feu 105/160/55/30/55/135 | L'IA adverse évite de le laisser juste sous la moitié. Ses types changent : résistances à relire | Talent marqueur. Sprite de Galar absent : règle 6 |
| **Zygarde**, Rassemblement | Fin de tour à la moitié des PV ou moins : Forme Parfaite, une fois, sans retour | 216/100/121/91/95/85, 610 kg. PV max recalculés, PV courants augmentés de la différence | Le mettre K.O. d'un coup plutôt que le laisser à moitié. La jauge change de maximum | Talent non codé et absent de la référence : Showdown le range à part (`S`), l'import ne lit pas cette case |
| **Morpeko**, Déclic Fringale | Chaque fin de tour : alterne Rassasié et Affamé | Identiques. Roue Libre passe d'Électrik à Ténèbres | La prévision lit le type du mode courant | Talent marqueur. Roue Libre : plan 312, lot 8a |
| **Superdofin**, Supermutation | Après un repli réussi (Eau Revoir) : Forme Super, sans retour | 100/160/97/106/87/100 | L'IA doit jouer Eau Revoir tôt, même pour peu de dégâts | Talent marqueur. Le repli est codé |
| **Meloetta** | Chant Antique réussi : alterne Chant et Danse | Danse Normal/Combat 100/128/90/77/77/128 | L'IA ajoute la valeur de la forme la plus adaptée à ses autres capacités | Chant Antique : plan 312, lot 5a |
| **Nigosier**, Dégobage | Surf ou Plongée : Gobe-Tout au-dessus de la moitié des PV, Gobe-Chu sinon. Le coup suivant reçu le fait recracher | Identiques. L'agresseur perd 1/4 de ses PV max, plus Défense -1 (Gobe-Tout) ou paralysie (Gobe-Chu) | L'IA compte la riposte avant de le frapper ; la sienne vaut Surf un peu plus cher | Talent marqueur. Deux sprites absents : règle 6 |
| **Amphinobi**, Synergie | Après un K.O. : Attaque, Attaque Spéciale et Vitesse +1, une fois par combat | Pas de forme depuis la 9G | Même valeur qu'Impudence, une fois | Non codé, rangé à part (`S`) comme Rassemblement |
| **Morphéo, Ceriflor** | Météo | Types de Morphéo ; sprite seul pour Ceriflor | Fait | Fait (`setVisualForm`) |

Deux points à ne pas manquer :

- **Exagide et l'aperçu.** Une prévision ne doit pas modifier l'état : elle calcule sur une copie en Forme Assaut.
- **Nigosier et Zygarde se croisent avec les coups multiples.** Dégobage part au premier coup qui touche ; Rassemblement attend la fin du tour.

## 3. Modèle proposé

### Une forme choisie est une entrée du roster

`pokemonId: "rotom-wash"`, comme une espèce. Raison : le moteur, les sprites, les équipes et le réseau lisent déjà un identifiant. Une couche « espèce plus forme » toucherait chacun d'eux.

| Endroit | Ce qui change |
|---|---|
| Roster | `playable-pokemon.ts` reçoit `{ id: "rotom-wash" }`. `load-pokemon.ts` cherche aussi dans les `forms` de la référence |
| Constructeur | Le sélecteur trie par numéro : la forme se place à côté de son espèce. Le filtre de génération suit le numéro d'espèce |
| Clause d'espèce | Deux Motisma dans une équipe = refus. `getSpeciesRoot`, `team-validator.ts` et le tirage au hasard ramènent la forme à son espèce |
| Capacités | Liste propre de la forme quand elle en a une. Sinon, celle de l'espèce (Necrozma, Zacian, Zamazenta). Zygarde 10 % : les deux réunies |
| Sexe | Mistigrix, Wimessir et Paragruel Femelle sont des formes : le sexe est fixé par l'identifiant |
| Objets d'espèce | Masse Os, Poireau, Évoluroc et les autres comparent l'espèce de base : Ossatueur d'Alola garde Masse Os, Canarticho de Galar garde Poireau |
| Sprites | `scripts/sprite-config.json` accepte déjà `form` (`"0001"`, ou `"0000/0000/0002"` pour une femelle). Sans portrait : celui de l'espèce |
| Noms | Une entrée par forme dans `pokemon-names.fr.json`, `.en.json`, `.es.json` |
| Sauvegarde | **Aucune migration** : `TeamSlot.pokemonId` porte déjà l'identifiant et `SCHEMA_VERSION` reste à 1. La monter effacerait les équipes |
| Import et export Showdown | Noms anglais de forme (`Rotom-Wash`, `Ninetales-Alola`) |

### Une forme portée par un objet réutilise `HELD_ITEM_FORMS`

Le mécanisme de Giratina et d'Arceus (`decision-1281`) suffit : une ligne par couple objet et forme, objet verrouillé, constructeur sur l'espèce de base. Objets à créer ici : Épée Rouillée, Bouclier Rouillé, Masque du Puits, Masque du Fourneau, Masque de la Pierre, Globe Adamant, Globe Perlé. Les 4 Modules et 17 ROM viennent du plan 312 (lots 5b et 7d). Le type de Jugement lu sur la Plaque sert aussi à Massue Liane.

**Défaut à corriger au passage, reproduit le 23/12 sur `c2-suite`** : Giratina avec Orbe Platiné et le talent Pression choisi dans l'équipe entre bien en Forme Originelle, mais garde Pression au lieu de Lévitation. Le talent de l'équipe passe devant celui de la forme (`createPokemonInstance`). La forme doit imposer le sien ; Ogerpon en dépend.

### Une forme de combat est une définition préparée à l'avance

- Une table `BATTLE_FORMS` dans `packages/data/src/playable/`, jumelle de `HELD_ITEM_FORMS` : espèce, forme, talent ou capacité qui la déclenche.
- Au début du combat, chaque porteur reçoit ses formes déjà calculées avec son niveau, sa nature et sa répartition. Le core ne lit donc jamais les données.
- Un seul point d'entrée, `packages/core/src/battle/battle-form.ts` (`changeBattleForm`), applique les règles communes de la section 2. `setVisualForm` reste pour Ceriflor et Mimiqui.
- L'identifiant de départ est gardé, pour le K.O. et la clause d'espèce.
- État de combat nouveau : `NETWORK_VERSION` monte une fois, à l'intégration (22 sur main, 24 sur `reunion`).

### Changements de structure à valider avant de coder

1. **`reference/pokemon.json`** : chaque forme gagne `names`, `learnset`, `evolvesFrom` et son sexe. Aujourd'hui elle n'a que types, statistiques, talents, taille et poids. Le script `packages/data/scripts/build-reference.ts` lit déjà ces sources. Le fichier pèse 3,6 Mo et recevra jusqu'à 185 listes de capacités : poids à mesurer.
2. **Même fichier** : ajouter la case de talent `S` (Rassemblement, Synergie, Tempo Perso de Rocabot).
3. **Paquets de sprites** : environ 0,03 Mo par forme, donc environ 4 Mo pour 135 entrées, réparties dans les fichiers de génération existants.

Aucune dépendance nouvelle.

## 4. Capacités et talents apportés par les formes

Le plan 312 compte les capacités des espèces jouables. **27 capacités n'ont qu'une forme pour porteur** : elles n'y sont pas, sauf Furie Dimension qu'il renvoie ici. 24 se codent avec leur forme, 3 attendent un sprite. Portées proposées selon le précédent le plus proche ; puissance et précision de la référence.

**Codé le 23/12** : tout le tableau ci-dessous, sauf Gladius Maximus et Aegis Maxima (E3) et les trois qui attendent un sprite ; dans le tableau des talents, tout sauf Synergie et Rassemblement.

**Écarts avec les jeux récents** : la puissance suit la référence du projet (Champions d'abord), donc Cortège Funèbre à 65, Lune Rouge à 130 et Bise Glaciaire à 120, là où Showdown donne 60, 140 et 100 pour la 9G.

| Capacité | Porteur | Forme proposée et effet |
|---|---|---|
| Cœur de Rancœur (`bitter-malice`) | Zoroark de Hisui | cible unique 1-3 ; Attaque -1 |
| Vagues à Lames (`ceaseless-edge`) | Clamiral de Hisui | lame, contact ; pose des Picots, comme Hache de Pierre (plan 312) |
| Herblast (`chloroblast`) | Électrode de Hisui | ligne ; coûte la moitié des PV max |
| Sort Sinistre (`eerie-spell`) | Roigada de Galar | cône, son ; le palier CT de la dernière capacité monte (équivalent des PP) |
| Ailes Psycho (`esper-wing`) | Gueriaigle de Hisui | cible unique 1-3 ; critique fréquent, Vitesse +1 |
| Fureur Ardente (`fiery-wrath`) | Sulfura de Galar | zone ; 20 % d'apeurer |
| Regard Glaçant (`freezing-glare`) | Artikodin de Galar | ligne ; 10 % de geler |
| Coup Fulgurant (`thunderous-kick`) | Électhor de Galar | 1 case, contact ; Défense -1 |
| Cortège Funèbre (`infernal-parade`) | Typhlosion de Hisui | cible unique 1-3 ; 30 % de brûler, double sur une cible à statut |
| Bise Glaciaire (`mountain-gale`) | Séracrawl de Hisui | cible unique 1-3 ; 30 % d'apeurer |
| Os Ombre (`shadow-bone`) | Ossatueur d'Alola | 1 case ; 20 % de Défense -1 |
| Kokiyarme (`shell-side-arm`) | Flagadoss de Galar | cible unique 1-3 ; physique ou spécial selon le meilleur, 20 % d'empoisonner |
| Mur Fumigène (`shelter`) | Muplodocus de Hisui | soi ; Défense +2 |
| Vapeur Féérique (`strange-steam`) | Smogogo de Galar | zone ; 20 % de confusion |
| Triple Flèche (`triple-arrows`) | Archéduc de Hisui | cible unique 1-4 ; critique fréquent, 50 % de Défense -1, 30 % d'apeurer |
| Danse Victoire (`victory-dance`) | Fragilady de Hisui | soi ; Attaque, Défense et Vitesse +1 |
| Lune Rouge (`blood-moon`) | Ursaking Lune Vermeille | explosion ; interdite deux fois de suite |
| Éclair Gelé (`freeze-shock`), Feu Glacé (`ice-burn`) | Kyurem Noir, Kyurem Blanc | charge puis frappe ; 30 % de paralyser, 30 % de brûler |
| Lumière du Néant (`light-of-ruin`) | Floette Fleur Éternelle | ligne ; recul de la moitié des dégâts |
| Torrent de Coups (`surging-strikes`) | Shifours Mille Poings | 1 case, contact ; 3 coups toujours critiques |
| Furie Dimension (`hyperspace-fury`) | Hoopa Déchaîné | cible unique 1-4, traverse Abri ; Défense -1 au lanceur |
| Gladius Maximus (`behemoth-blade`), Aegis Maxima (`behemoth-bash`) | Zacian et Zamazenta suprêmes | 1 case, contact ; remplacent Tête de Fer, comme dans les jeux |
| Lance de Glace (`glacial-lance`), Éclat Spectral (`astral-barrage`), Troquenard (`snap-trap`) | Sylveroy, Limonde de Galar | attendent leur sprite |

Restent aussi non codées des capacités anciennes, sorties des jeux récents (Massd'Os, Pilonnage, Bombe Œuf, Escalade, Bulldoboule, Force Cachée…). Défaut : les laisser dehors.

| Talent à coder | Porteur | Équivalent proposé |
|---|---|---|
| Surf Caudal (`surge-surfer`) | Raichu d'Alola | Vitesse doublée sur Champ Électrifié, comme Glissade sous la pluie |
| Mèche Rebelle (`tangling-hair`) | Taupiqueur, Triopikeur d'Alola | contact reçu : Vitesse -1, comme Poisseux |
| Peau Électrique (`galvanize`) | Racaillou, Gravalanch, Grolem d'Alola | comme Peau Féérique, en Électrik |
| Entêtement (`gorilla-tactics`) | Darumacho de Galar | Attaque x1,5 et verrou, comme Bandeau Choix |
| Voile Pastel (`pastel-veil`) | Ponyta, Galopa de Galar | pas de poison pour soi et les alliés proches |
| Breuvage Suspect (`curious-medicine`) | Roigada de Galar | à l'arrivée (repli ou retour sur la zone de placement), efface les crans des alliés proches, comme Aux Petits Soins |
| Tir Vif (`quick-draw`) | Flagadoss de Galar | 30 % d'avancer le tour suivant, comme Vive Griffe (`ctHalveChance`) |
| Osmose (`power-of-alchemy`) | Tadmorv, Grotadmorv d'Alola | prend le talent d'un allié K.O. ; à faire avec Receveur, aujourd'hui sans effet |
| Œil Révélateur (`minds-eye`) | Ursaking Lune Vermeille | Regard Vif et Querelleur réunis |
| Synergie, Rassemblement | Amphinobi, Zygarde | section 2 |

Attendent leur porteur : Mimétisme (Limonde de Galar), Osmose Équine (Sylveroy). Hors périmètre : Cérébro-Force (Ultra-Necrozma).

## 5. Lots de code

Un lot = un commit relu et testé. E0 passe en premier. E1, E2 et E3 dépendent de lui seul ; E4 aussi, puis E5 et E6 suivent E4.

| Lot | Contenu | Fichiers principaux |
|---|---|---|
| **E0** socle, **fait le 23/12** | Référence enrichie, chargement d'une forme, clause d'espèce, noms, import et export, talent imposé par la forme, objets d'espèce. Témoins : Motisma Lavage et Feunard d'Alola | `packages/data/scripts/build-reference.ts`, `reference/pokemon.json` (régénéré), `src/loaders/load-pokemon.ts`, `src/loaders/reference-types.ts`, `src/team/learnset-resolver.ts`, `team-builder-registry.ts`, `packages/core/src/team/team-validator.ts`, `src/playable/final-evolution-stage.ts`, `packages/app/src/team/team-builder-data.ts`, `team-generator.ts`, `gender-helpers.ts`, `packages/view-core/src/BattleSetup.ts` (`createPokemonInstance`), `item-definitions.ts` |
| **E1** régionales | 56 formes, 8 talents, 16 capacités. Ordre : les ★ d'abord, puis Alola, Galar, Hisui, Paldea | `playable-pokemon.ts`, `sprite-config.json`, `sprites-gen-1` à `-7`, `pokemon-names.*.json`, `ability-definitions.ts`, `tactical.ts` |
| **E2** constructeur | 38 formes, Œil Révélateur, 6 capacités. Wagomine, Cosmog, Cosmovum, Larvadar et Verpom : branche `contenu-especes` | les mêmes, `sprites-gen-3` à `-9` |
| **E3** objets | 11 formes et Silvallié, 7 objets, 2 capacités, type de Massue Liane | `held-item-forms.ts`, `item-definitions.ts`, `held-item-id.ts`, `held-plate-type.ts`, `tactical.ts`, icônes d'objets |
| **E4** mécanisme de combat | `battle-form.ts`, `BATTLE_FORMS`, K.O., annulation, reprise de partie. Témoins de fin de tour : Froussardine, Météno, Darumacho, Zygarde (avec la case `S`) | `packages/core/src/battle/battle-form.ts` (nouveau), `BattleEngine.ts`, `pokemon-instance.ts`, `ability-definitions.ts`, `packages/view-core/src/BattleSetup.ts`, `battle-orchestrator.ts`, `packages/app/src/babylon/combat-screen.ts` |
| **E5** formes liées à un coup ou à une capacité | Exagide (accroche « avant une capacité »), Bekaglaçon, Mimiqui, Meloetta, Morpeko, Superdofin, Nigosier, Synergie | `BattleEngine.ts`, `handle-damage.ts`, `first-hit-shell.ts`, `ability-definitions.ts`, `ability-handler-registry.ts` |
| **E6** IA et textes | Valeurs de la section 2, prévision d'Exagide, descriptions de talents (`description-overrides.ts` dit encore « pas encore dans le jeu »), `NETWORK_VERSION` | `packages/core/src/ai/action-scorer.ts`, `BattleEngine.ts` (prévision), `packages/data/scripts/description-overrides.ts` |

### E0 : ce qui est posé (23/12)

- **Référence.** `reference/pokemon.json` passe de 3 595 327 à 3 820 879 octets (+6,3 %), 425 996 à 453 914 une fois compressé. Le fichier principal livré au navigateur gagne 99 ko bruts, 10,3 ko compressés. Aucune donnée d'espèce n'a changé.
- **Une forme est « complète » quand elle a un nom** dans `packages/data/scripts/form-names.ts` (régionales et formes choisies : 105). Les formes d'objet et de combat gardent le nom et les capacités de leur espèce.
- **Tout ce qui compare une espèce passe par `getSpeciesId`** (`src/loaders/reference-index.ts`) : objets d'espèce, cris. La clause d'espèce passe par `getSpeciesRoot`, qui réunit toute la famille : Berserkatt, Miaouss de Galar et Persian s'excluent.
- **Un talent de la case `special` n'est proposé qu'une fois codé** : Tempo Perso de Rocabot l'est dès maintenant, Synergie et Rassemblement apparaîtront avec E4 et E5.
- **Une forme d'objet impose son talent** si celui de l'équipe n'est pas légal pour elle (Giratina, et plus tard Ogerpon). `getBattleAbility` le dit au combat, au constructeur et au bac à sable ; l'équipe garde son choix, qui revient quand l'objet part.
- **Type selon la forme** : `typeByUserForm` (Taurogne et les trois Tauros de Paldea), lu avec le reste par `resolveEffectiveMove` ; une Morphose le copie.
- **Liste de capacités** : celle de l'espèce, sauf les régionales et `FORMS_WITH_OWN_MOVES` dans `roster-forms.test.ts` ; y ajouter une forme qui a sa propre liste. Une entrée vide de Champions veut dire « comme l'espèce ».
- **Import Showdown** : une forme hors sélecteur (« Arceus-Fire », « Gastrodon-East ») redevient son espèce, avec un talent légal.

### Recette mécanique de E1 et E2, pas à pas

Noms, talents, statistiques, capacités, sexe, évolution et texte Showdown viennent de la référence : rien à saisir. Pour un groupe de formes :

1. **Sprites.** Ajouter `{ "number", "name", "form" }` (table ci-dessous) dans `scripts/sprite-config.json`, juste après l'espèce, puis `pnpm extract-sprites <ids>`. Critère : chaque id a son dossier dans `assets-src/sprites/pokemon`, avec `atlas.png`.
2. **Cas particuliers.** Sans portrait chez PMDCollab : ne rien faire, l'empaquetage prend celui de l'espèce. Banshitrouye Mini et Maxi : même `number`, pas de `form`.
3. **Talents et capacités manquants** (dernière colonne, règles en section 4), avec leurs tests. Un talent non codé fait échouer le test de l'étape 6 : le coder avant d'ajouter la forme.
4. **Roster.** Une ligne `{ id }` dans `playable-pokemon.ts`, juste après l'espèce, puis `pnpm data:update:skip-fetch` (les fichiers de noms ne portent que le roster) et remettre l'ancien `fetchedAt` de `champions-status.json`.
5. **Empaqueter une fois par groupe** : `pnpm extract-item-icons` si des icônes manquent, puis `pnpm pack-sprites`, puis `./node_modules/.bin/biome format --write packages/app/public/assets/sprites/sprites-manifest.json` (le script l'écrit sur une ligne). Critère : seuls les `sprites-gen-<n>.bin` des espèces touchées changent. `pack-sprites` empaquette tout `assets-src/sprites/pokemon` : un dossier extrait pour une forme pas encore au roster tombe dans `sprites-base.bin`, l'écarter avant.
6. **Contrôles.** Le compte de `BattleEngine.integration.test.ts` monte d'autant de formes ; `roster-forms.test.ts` (noms, types, statistiques, talents, au moins quatre capacités) et `roster-sprites.test.ts` (animations clés, portrait, cri) parcourent le roster seuls ; une animation que PMDCollab n'a pas se liste dans `MISSING_ANIMATIONS` (aujourd'hui Shoot pour Darumarond de Galar, Hoopa Déchaîné, Mistigrix Femelle et Sulfura de Galar) ; `slot-state.test.ts` si une dernière évolution s'ajoute.
7. **Vérifier en jeu** une forme par groupe : recherche dans le sélecteur, rechargement, combat.



**Option.** Le tirage au hasard de l'appli ne prend que les espèces qui ont un build tout prêt (1G) : une forme n'y entre qu'avec le sien.

#### E1 : terminé le 23/12

Les 56 formes régionales sont jouables : 29 sans rien à coder, puis Alola 9, Galar 9, Hisui 9 avec les talents et capacités de la section 4. Paldea n'attendait rien.

#### E2 : terminé le 23/12, sauf Zygarde 10 %

31 formes sans rien à coder, puis les deux Kyurem, Floette Fleur Éternelle, Hoopa Déchaîné, Shifours Mille Poings et Ursaking Lune Vermeille. Mordudor y est par sa Forme Marche seule. Zygarde Forme 10 % (`zygarde-10`, 0718 / 0001) attend Rassemblement (E4), absent du sélecteur d'ici là.

#### E3 : terminé le 24/12

28 formes d'objet : Genesect 4, Silvallié 17, Dialga, Palkia, Zacian, Zamazenta, Ogerpon 3. Écarts et précisions :

- **Massue Liane** lit la forme d'Ogerpon (`typeByUserForm`, comme Taurogne) et non l'objet : c'est la règle des jeux, et Zone Magique ne lui rend donc pas le type Plante.
- **Masques** : 20 % de dégâts en plus sur toutes les capacités de l'Ogerpon masqué, comme dans les jeux.
- **Globes** : même bonus que les Orbes. L'Orbe Adamant et l'Orbe Perlé ne changent pas la forme.
- **Tête de Fer** devient Gladius Maximus ou Aegis Maxima au début du combat (`tradedMove`) ; le constructeur montre toujours Tête de Fer.

#### E4 : terminé le 24/12

`changeBattleForm` (`packages/core/src/battle/battle-form.ts`) est le seul point d'entrée. Un combattant porte `battleForms`, ses formes déjà calculées, celle de départ en premier ; `definitionId` prend l'identifiant de la forme, donc types, sprite et portrait suivent sans autre branchement, et `startingDefinitionId` donne l'espèce (nom affiché, capacité réservée, écran de fin). Zygarde 10 % est au roster. Choix par défaut :

- **Changer de forme efface** ce qu'une capacité avait fait aux types, aux statistiques et au poids (Détrempage, Permuvitesse, Allègement), comme dans les jeux. Les crans restent.
- **Début du combat** : Banc et Bouclier-Carcan prennent leur forme avant le calcul de l'ordre des tours. Mode Transe attend la fin du premier tour, comme dans les jeux.
- **K.O.** : forme de départ, tête de glace et déguisement rechargés. Avant ce lot, la protection cassée le restait après une réanimation.
- **Gaz Inhibiteur** n'éteint plus les talents que rien ne peut supprimer (Banc, Fantômasque, Hypersommeil, Multi-Type…) : règle des jeux, valable pour tous.
- **Darumacho de Galar en Transe** garde son sprite d'avant (même dossier dans `sprite-config.json`).
- **Météno** montre un Noyau rouge ; les six autres couleurs ne sont pas en jeu.
- **À l'écran** : journal (« change de forme : Forme Banc »), pastille sur la fiche, frise. Le K.O. rend la forme sans ligne de journal.

#### E5 : terminé le 24/12

Choix par défaut :

- **Exagide** : la forme change avant l'annonce de la capacité, dès le tour de charge s'il y en a un. La prévision calcule sur une copie en Forme Assaut.
- **Bekaglaçon** : la tête revient quand la neige se met à tomber (action, talent). Une neige qui tombait déjà au moment du coup ne la rend pas, comme dans les jeux.
- **Superdofin** : le projet lit déjà un repli (Eau Revoir, Bouton Fuite, Carton Rouge…) comme un changement de Pokémon ; il devient donc Super sur-le-champ. Il le devient aussi en finissant un tour sur une case de départ de son équipe, après avoir fini un tour ailleurs : c'est le retour sur la zone de placement. Un K.O. lui rend la Forme Ordinaire, et la réanimation ne compte pas comme un repli.
- **Morpeko** : ni bandeau de talent ni clause particulière, le mode alterne à chaque fin de tour, même passé à dormir. Seule Roue Libre lit le mode.
- **Meloetta** : Chant Antique doit toucher quelqu'un. La forme garde ses autres capacités.
- **Nigosier** : Surf doit toucher quelqu'un, Plongée suffit à plonger. Sous l'eau, il ne recrache rien. K.O., il recrache quand même. Garde Magik épargne les PV, pas la baisse de Défense ni la paralysie.
- **Synergie** : +1 en Attaque, Attaque Spéciale et Vitesse au premier K.O., tant qu'il reste un adversaire.

#### E6 : terminé le 24/12

Les valeurs de l'IA sont dans `packages/core/src/ai/form-value.ts` : ce qu'une forme ajoute à un échange de coups avec les adversaires proches, plafonné à un demi-K.O. Elle ne lit un talent adverse qu'une fois révélé ; une forme, elle, se voit. Choix par défaut et limites :

- **Exagide** : attaquer ne lui coûte que si un adversaire le mettrait K.O. en Forme Assaut et pas en Forme Parade.
- **Protections** (Bekaglaçon, Mimiqui) : les casser vaut un peu, moins si le coup aurait fait très mal, et toujours moins que le même coup sur une cible à nu.
- **Superdofin** : l'IA joue Eau Revoir pour la forme, mais ne rentre pas à pied exprès.
- **Synergie** : rien à valoriser, l'IA cherche déjà le K.O. ; ce talent ne se copie pas.
- **Facile** n'estime pas les dégâts : elle ignore tout cela.

#### Relecture du 24/12

- **Barrière d'espèce** : un talent ou une capacité de forme ne transforme que son espèce (`TURNED_SPECIES`), quelle que soit la façon dont le porteur l'a reçu. Chant Antique lancé par Photocopie ne change plus personne d'autre que Meloetta.
- **Ranimé** : il revient avec sa forme d'entrée. Froussardine, à la moitié de ses PV, revient en Banc ; Météno, à la moitié tout juste, en Noyau.
- **Repli après un coup bloqué** : Demi-Tour, Eau Revoir et Change Éclair ne font plus reculer leur lanceur si Abri, une immunité ou un talent comme Absorbe-Eau arrête le coup, comme dans les jeux. Rien au graphe ne disait le contraire : `decision-349` (plan 092) visait déjà cette règle, mais seulement pour un coup raté. Un Clone ou un déguisement laisse partir.
- **Superdofin** : un repli obtenu en frappant un allié ne le transforme pas.
- **Bekaglaçon** : une neige commencée sous Ciel Gris ne rend pas la glace quand Ciel Gris s'en va.
- **Synergie** : une fois par combat, K.O. et réanimation compris.
- **Morphing et Imposteur** : une copie n'a aucun effet de Fantômasque, Tête de Gel, Dégobage, Déclic Fringale, Supermutation, Gaz Inhibiteur, Paléosynthèse ni Charge Quantique (drapeau `notransform` de la source, `inertOnCopy` chez nous).
- **Dégommage** : les trois masques d'Ogerpon ont une puissance de 60.

#### En attente d'un sprite

Pas jouables (12) : Boréas et Fulguris Formes Totémiques, Necrozma Crinière du Couchant et Ailes de l'Aurore, Limonde de Galar, Zarude Papa, Sylveroy Cavalier du Froid et Cavalier d'Effroi, Fragroin Femelle, Tapatoès Plumages Bleu, Jaune et Blanc. Jouables avec l'apparence d'avant : Darumacho de Galar en Mode Transe, Nigosier Gobe-Tout et Gobe-Chu.

### Conflits prévisibles avec le plan 312

| Fichier | Lots E | Lots du plan 312 | Règle |
|---|---|---|---|
| `packages/data/src/overrides/tactical.ts` et compteurs de capacités des tests | E1, E2, E3 | tous | Ajouts en fin de section de génération. Recompter à l'intégration |
| `BattleEngine.ts` | E4, E5, E6 | 5b, 5d, 6e, 6f, 7b, 7c, 7d, 9b, 9c, 9g | **Pas en parallèle** |
| `handle-damage.ts`, `first-hit-shell.ts` | E5 | 5b, 5c, 6d, 7c, 7e, 8c, 9b, 9f | **Pas en parallèle** |
| `held-plate-type.ts` et les objets | E3 | 5b, 7d | E3 passe après 5b et 7d |
| `action-scorer.ts`, orchestrateur, journal | E4, E6 | 5d, 6e, 7d, 9f | Un seul lot à la fois |
| `reference/*.json` | E0 | ajout des Modules et ROM | Jamais de fusion à la main : relancer le script |
| `pokemon-instance.ts` | E4 | 5d, 6e, 9f | Champs ajoutés de part et d'autre, conflit simple |

**Ordre conseillé** : E0, E1 et E2 tout de suite, à côté du plan 312 (seul `tactical.ts` se croise). E3 après 7d. E4 à E6 une fois le plan 312 fini. Exagide attend 6b, Meloetta 5a, Morpeko 8a, Ogerpon 9a.

**Tests.** E0, E4 et E5 : tests du core pendant le code (seuils exacts, retour, K.O., annulation, prévision égale au coup réel). Les combats au hasard doivent tirer des formes. E1 à E3 : chaque entrée a un sprite, un nom dans trois langues, un talent codé et au moins une capacité.

## 6. Choix par défaut à valider

| Question | Défaut | Raison |
|---|---|---|
| 1. Une forme choisie est-elle une case à part du sélecteur ? | Oui | Rien à migrer, tout le code lit déjà un identifiant |
| 2. Quand Superdofin devient-il Super ? | Après un repli réussi (Eau Revoir) | Le projet dit déjà « changer de Pokémon = se replier » |
| 3. Espèces à une, deux ou trois capacités ? | Jouables, sauf Zarbi et Queulorior | Métamorph fait déjà exception ; Zarbi et Queulorior restent dehors par décision (`decision-1265`, `decision-1272`) |
| 4. Combat sans sprite de la forme (Nigosier, Darumacho de Galar) ? | Mécanique complète, apparence d'avant, talent affiché | Aucune image nouvelle sans ton accord |
| 5. Banshitrouye Mini et Maxi, sans sprite ? | Entrent avec le sprite de Banshitrouye | Même dessin dans les jeux, seule la taille change ; toutes deux sont dans Champions |
| 6. Formes choisies sans sprite (Boréas, Fulguris, Sylveroy, Necrozma, Fragroin, Tapatoès, Limonde de Galar) ? | Attendent | Un mauvais sprite tromperait sur les types ou les statistiques |
| 7. Variantes seulement visuelles ? | Une seule apparence | Prismillon et Charmilly rempliraient à eux seuls 83 cases |
| 8. Dialga et Palkia : Orbe ou Globe ? | Globe Adamant et Globe Perlé ; les Orbes gardent leur simple bonus | C'est la règle des jeux. Giratina garde l'Orbe Platiné, déjà en place |
| 9. Synergie d'Amphinobi ? | Bonus de la 9G, sans Forme Sacha | Le dernier jeu fait foi, et le sprite manque |
| 10. Zygarde : quel talent ? | Aura Inversée ou Rassemblement au choix | Les deux existent dans les jeux |
| 11. Keldeo Aspect Décidé, Xerneas Paisible, Magearna Couleur du Passé ? | Une seule apparence | Rien ne change au combat |
| 12. Shaymin Céleste redevient-il Terrestre s'il gèle ? | Non, la forme choisie reste | Le gel est rare et la perte de type serait mal lue. Écart assumé avec les jeux |
| 13. Surf Caudal : où agit-il ? | Sur une case de Champ Électrifié, même en l'air | Le champ est local, et les jeux ne demandent pas d'être au sol |
| 14. Osmose : quel allié ? | Un allié K.O. à 2 cases ou moins, avec le talent qu'il a au moment de tomber | Rayon habituel des talents d'équipe |
| 15. Voile Pastel ? | 2 cases ; un allié empoisonné guérit dès qu'il y entre | Pas d'arrivée au combat ici |
| 16. Breuvage Suspect ? | 2 cases, au début du combat seulement | Règle des jeux : presque sans effet ici |
| 17. Tir Vif ? | 30 % de moitié moins de CT à la fin d'un tour où le porteur attaque, sans cumul avec Vive Griffe | Même équivalent que Vive Griffe |
| 18. Kokiyarme à égalité ? | Spéciale | Les jeux tirent au sort : l'aperçu ne pourrait pas le dire |
| 19. Sort Sinistre ? | Cône 1-3, retard entier de Dépit, passe le Clone | Capacité sonore ; les jeux retirent 3 PP contre 4 |
| 20. Vapeur Féérique et Fureur Ardente ? | Zones de 1 et 2 cases autour du lanceur, alliés compris | Comme les autres zones |
| 21. Vagues à Lames ? | Lame ; des Picots sous chaque cible touchée | Portée des autres capacités tranchantes |
| 22. Herblast ? | Ligne de 5, coût payé une seule fois et seulement si un coup blesse | Règle des jeux |
| 23. Éclair Gelé et Feu Glacé ? | Cible unique 1-4 | Précédent des capacités à charge |
| 24. Lumière du Néant ? | Ligne de 5 | Précédent des rayons |
| 25. Lune Rouge ? | Explosion de rayon 1 à 2-4 cases ; scellée le tour suivant, même si elle a raté | Règle des jeux |
| 26. Œil Révélateur ? | Ignore les crans d'Esquive, à la hausse comme à la baisse ; hautes herbes et météo comptent encore | Les jeux n'ignorent que les crans |
| 27. Entêtement ou objet Choix perdu ? | Le verrou tombe aussitôt ; en Zone Magique, celui d'un objet attend, et reprend ensuite | Règle des jeux |
| 28. Orbe Toxique, Orbe Flamme ? | Arrêtés sans message par le talent, le voile d'un allié, le type du porteur (sauf Corrosion) et le Champ Brumeux | Règle des jeux |

## 7. Recette : 8 scénarios

1. **Constructeur.** Chercher « Motisma » : six cases. Prendre Motisma Lavage, puis rouvrir le sélecteur : les six Motisma sont grisés, « Déjà pris », avec la raison au-dessus. Retirer Motisma Lavage par sa croix (à la manette ou aux flèches : ↑ depuis la carte) : les six redeviennent libres, prendre Motisma Froid. Ouvrir une équipe sauvegardée avec deux Motisma : elle est intacte, un bandeau dit pourquoi elle est en double. Recharger la page : Motisma Froid est toujours là.
2. **Régionale.** Feunard d'Alola (Alerte Neige) commence : la neige tombe, la fiche dit Glace/Fée. Une capacité Acier l'affiche x4.
3. **Objet.** Zacian avec l'Épée Rouillée : sprite Épée Suprême, types Fée/Acier, Tête de Fer devenue Gladius Maximus. Sabotage ne lui retire pas l'épée.
4. **Exagide.** Il attaque : « Déclic Tactique », sprite Assaut, dégâts égaux à l'aperçu. L'adversaire lui fait plus mal ensuite. Bouclier Royal : retour en Parade.
5. **Froussardine.** Elle commence en Banc. Sous un quart de ses PV, elle devient Solitaire à la fin de son tour. Soignée au-dessus, le Banc se reforme.
6. **Bekaglaçon.** Aperçu d'une attaque physique : 0. Elle casse la tête, sa Vitesse monte. La neige se lève : la tête revient et bloque de nouveau.
7. **Zygarde.** Descendu à la moitié, il finit son tour : Forme Parfaite, la jauge gagne les PV en plus. Il ne revient pas en arrière.
8. **Superdofin contre l'IA.** Il joue Eau Revoir, se replie, devient Super ; son Poing Sonique fait nettement plus mal qu'avant. Dans l'autre camp, l'IA fait de même.

## 7 bis. Recette des formes de combat : 5 scénarios

Choix pris par défaut, à confirmer, du plus important au moins important :

1. **Superdofin** devient Super quand il se replie (Eau Revoir, renvoi forcé), ou quand il finit un tour sur une case de départ de son équipe après un tour ailleurs. Pas en frappant un allié.
2. **Eau Revoir, Demi-Tour et Change Éclair** ne font plus reculer si le coup est bloqué (Abri, immunité, Absorbe-Eau). Cela vaut pour tous les Pokémon.
3. **K.O.** : la forme de départ revient, déguisement et tête de glace compris. Un Pokémon ranimé reprend sa forme d'entrée.
4. **Zygarde** garde sa Forme Parfaite jusqu'au K.O. et gagne la différence de PV.
5. **Bekaglaçon** : seule une neige qui commence rend la glace.

Les deux équipes se jouent à la main. Remplacer 5173 par le port du worktree. Configurations validées par `pnpm sandbox:check`, étapes rejouées dans le moteur.

1. **Superdofin** ([lancer](http://localhost:5173/?config=%7B%22seed%22%3A7%2C%22teams%22%3A%5B%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22palafin%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A4%7D%2C%22direction%22%3A%22north%22%2C%22moves%22%3A%5B%22flip-turn%22%2C%22jet-punch%22%5D%7D%5D%7D%2C%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22vaporeon%22%2C%22position%22%3A%7B%22x%22%3A3%2C%22y%22%3A4%7D%2C%22direction%22%3A%22west%22%2C%22moves%22%3A%5B%22tackle%22%5D%2C%22ability%22%3A%22water-absorb%22%7D%2C%7B%22pokemon%22%3A%22snorlax%22%2C%22position%22%3A%7B%22x%22%3A1%2C%22y%22%3A4%7D%2C%22direction%22%3A%22east%22%2C%22moves%22%3A%5B%22tackle%22%5D%7D%5D%7D%5D%7D)). Eau Revoir sur Aquali : Absorbe-Eau, Superdofin ne recule pas et reste en Forme Ordinaire. Au tour suivant, Eau Revoir sur Ronflex : il recule et devient Super.
2. **Exagide** ([lancer](http://localhost:5173/?config=%7B%22seed%22%3A7%2C%22teams%22%3A%5B%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22aegislash%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A1%7D%2C%22direction%22%3A%22south%22%2C%22moves%22%3A%5B%22iron-head%22%2C%22kings-shield%22%5D%7D%5D%7D%2C%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22snorlax%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A0%7D%2C%22direction%22%3A%22south%22%2C%22moves%22%3A%5B%22crunch%22%5D%7D%5D%7D%5D%7D)). Tête de Fer sur Ronflex : Forme Assaut avant le coup, dégâts dans la fourchette de l'aperçu. Au tour suivant, Bouclier Royal : retour en Parade.
3. **Bekaglaçon** ([lancer](http://localhost:5173/?config=%7B%22seed%22%3A7%2C%22teams%22%3A%5B%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22eiscue%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A0%7D%2C%22direction%22%3A%22south%22%2C%22moves%22%3A%5B%22snowscape%22%2C%22tackle%22%5D%7D%5D%7D%2C%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22machamp%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A1%7D%2C%22direction%22%3A%22north%22%2C%22moves%22%3A%5B%22mach-punch%22%5D%7D%5D%7D%5D%7D)). Mach Punch de Mackogneur : 0 dégât, Tête Dégel. Bekaglaçon joue Chute de Neige : la glace revient. Nouveau Mach Punch : encore 0 dégât.
4. **Froussardine** ([lancer](http://localhost:5173/?config=%7B%22seed%22%3A7%2C%22teams%22%3A%5B%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22wishiwashi%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A1%7D%2C%22direction%22%3A%22south%22%2C%22hp%22%3A20%2C%22moves%22%3A%5B%22surf%22%5D%7D%2C%7B%22pokemon%22%3A%22pawmot%22%2C%22position%22%3A%7B%22x%22%3A1%2C%22y%22%3A1%7D%2C%22direction%22%3A%22east%22%2C%22moves%22%3A%5B%22revival-blessing%22%5D%7D%5D%7D%2C%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22snorlax%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A0%7D%2C%22direction%22%3A%22south%22%2C%22moves%22%3A%5B%22body-slam%22%5D%7D%5D%7D%5D%7D)). Elle commence en Forme Solitaire, sous le quart de ses PV. Plaquage de Ronflex : K.O. Second Souffle de Pohmarmotte : elle revient à la moitié de ses PV, en Banc.
5. **Zygarde et Mimiqui** ([lancer](http://localhost:5173/?config=%7B%22seed%22%3A7%2C%22teams%22%3A%5B%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22zygarde%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A1%7D%2C%22direction%22%3A%22south%22%2C%22hp%22%3A45%2C%22ability%22%3A%22power-construct%22%2C%22moves%22%3A%5B%22earthquake%22%5D%7D%5D%7D%2C%7B%22control%22%3A%22player%22%2C%22members%22%3A%5B%7B%22pokemon%22%3A%22mimikyu%22%2C%22position%22%3A%7B%22x%22%3A2%2C%22y%22%3A0%7D%2C%22direction%22%3A%22south%22%2C%22moves%22%3A%5B%22shadow-claw%22%5D%7D%5D%7D%5D%7D)). Zygarde attend : Forme Parfaite à la fin de son tour, la jauge gagne les PV en plus. Séisme sur Mimiqui : le déguisement casse pour 1/8 de ses PV. Second Séisme : dégâts normaux.

## 8. Non vérifié

- Les règles viennent de Showdown. La remise à la forme de départ après un K.O. (règle 4) est un choix du projet, à relire pour Superdofin.
- Les icônes des 7 objets nouveaux n'ont pas été cherchées.
- Les 33 formes d'E1 et E2 finies le 23/12 n'ont pas été regardées en jeu.
- **Clause d'espèce** (`decision-1307`) : appliquée dans le sélecteur le 23/12, par famille entière comme `validateTeamSet` et le tirage au hasard : Pikachu grise aussi Raichu. Les jeux, eux, ne refusent que le même numéro. Le combat reste lançable avec un doublon ancien.
- **Cris** : le paquet de sons n'a que les cris des 1G et 2G. Les 727 espèces des 3G à 9G, et donc leurs formes, sont muettes tant que `pnpm build-audio` n'est pas relancé.
- La lisibilité des sprites en jeu : seule leur présence est vérifiée. Morpeko Affamé n'a ni Attack, ni Shoot, ni Charge ; le repli d'animation est à contrôler.
