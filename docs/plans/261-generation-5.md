# Plan 261 : 5e génération (Unys, n° 494 à 649) dans le mode Combat

**Statut** : in-progress (lots A, B, C1, D, F ; C2 et E en attente de Michaël)

**Ouvert le** : 2026-12-08, de nuit, en autonomie, à la suite du plan 260 (4G), à la demande de Michaël
relayée par l'orchestrateur.
**Bloque la release ?** : non.
**Routine** : skill `/generation 5` ; inventaire `pnpm generation:inventory 5 --sprites`. Worktree `generation-5`
créé depuis la branche `generation-4` (port 5244).

## Ce que tu verras à l'écran

- Dans le sélecteur, les espèces d'Unys (Vipélierre, Gruikui, Moustillon, Zoroark, Tranchodon, Trioxhydre…) :
  portrait, nom FR, types ; jouables en combat avec leur jeu de capacités et leur talent de base.
- 13 espèces sans sprite PMDCollab restent absentes (voir « À valider »).

## Inventaire (`pnpm generation:inventory 5`, 2026-12-08)

Référence : `packages/data/reference/pokemon.json`, 156 espèces de Gen 5 (n° 494 à 649). Roster actuel : 492 entrées, générations 1, 2, 3, 4. Codés : 573 capacités, 161 talents, 162 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 5 | 156 (82 sans pré-évolution, 74 évolutions, 13 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 156 (de 6 à 88) |
| Sous le seuil de 4 | 0 |
| Talent de base non codé | 11 espèces, 7 talents |
| Jouables sans code neuf (lot A) | 145 |
| Capacités des learnsets non codées | 38 : 1 hors périmètre, 24 nouvelle, 13 exprimable |
| Talents non codés (tous emplacements) | 9 : 8 nouveau, 1 exprimable |
| Objets tenus non codés datés Gen 5 dans la référence | 22 (22 utiles en combat) |
| Espèces avec formes à part | 17 (hors méga) ; 8 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 494 | Victini | Psy/Feu |  | 70 / 72 | Victorieux **(non codé)** |  |  |  |
| 495 | Vipélierre | Plante |  | 42 / 43 | Engrais |  | Lianaja |  |
| 496 | Lianaja | Plante |  | 42 / 43 | Engrais | Vipélierre | Majaspic |  |
| 497 | Majaspic | Plante |  | 62 / 63 | Engrais | Lianaja |  |  |
| 498 | Gruikui | Feu |  | 46 / 47 | Brasier |  | Grotichon |  |
| 499 | Grotichon | Feu/Combat |  | 66 / 67 | Brasier | Gruikui | Roitiflam |  |
| 500 | Roitiflam | Feu/Combat |  | 88 / 89 | Brasier | Grotichon |  | emboar-mega (mega) |
| 501 | Moustillon | Eau |  | 46 / 47 | Torrent |  | Mateloutre |  |
| 502 | Mateloutre | Eau |  | 48 / 49 | Torrent | Moustillon | Clamiral, samurott-hisui (Gen 0) |  |
| 503 | Clamiral | Eau |  | 71 / 72 | Torrent | Mateloutre |  | samurott-hisui (regional) |
| 504 | Ratentif | Normal |  | 50 / 51 | Fuite |  | Miradar |  |
| 505 | Miradar | Normal |  | 71 / 72 | Lumiattirance | Ratentif |  |  |
| 506 | Ponchiot | Normal |  | 39 / 40 | Esprit Vital |  | Ponchien |  |
| 507 | Ponchien | Normal |  | 40 / 41 | Intimidation | Ponchiot | Mastouffe |  |
| 508 | Mastouffe | Normal |  | 45 / 46 | Intimidation | Ponchien |  |  |
| 509 | Chacripan | Ténèbres |  | 45 / 47 | Échauffement |  | Léopardus |  |
| 510 | Léopardus | Ténèbres |  | 66 / 68 | Échauffement | Chacripan |  |  |
| 511 | Feuillajou | Plante |  | 54 / 57 | Gloutonnerie |  | Feuiloutan |  |
| 512 | Feuiloutan | Plante |  | 71 / 75 | Gloutonnerie | Feuillajou |  |  |
| 513 | Flamajou | Feu |  | 56 / 60 | Gloutonnerie |  | Flamoutan |  |
| 514 | Flamoutan | Feu |  | 74 / 79 | Gloutonnerie | Flamajou |  |  |
| 515 | Flotajou | Eau |  | 57 / 61 | Gloutonnerie |  | Flotoutan |  |
| 516 | Flotoutan | Eau |  | 75 / 80 | Gloutonnerie | Flotajou |  |  |
| 517 | Munna | Psy |  | 45 / 46 | Prédiction |  | Mushana |  |
| 518 | Mushana | Psy |  | 54 / 55 | Prédiction | Munna |  |  |
| 519 | Poichigeon | Normal/Vol |  | 34 / 34 | Cœur de Coq |  | Colombeau |  |
| 520 | Colombeau | Normal/Vol |  | 34 / 34 | Cœur de Coq | Poichigeon | Déflaisan |  |
| 521 | Déflaisan | Normal/Vol |  | 38 / 38 | Cœur de Coq | Colombeau |  |  |
| 522 | Zébibron | Électrik |  | 41 / 42 | Paratonnerre |  | Zéblitz |  |
| 523 | Zéblitz | Électrik |  | 48 / 49 | Paratonnerre | Zébibron |  |  |
| 524 | Nodulithe | Roche |  | 31 / 31 | Fermeté |  | Géolithe |  |
| 525 | Géolithe | Roche |  | 33 / 33 | Fermeté | Nodulithe | Gigalithe |  |
| 526 | Gigalithe | Roche |  | 41 / 41 | Fermeté | Géolithe |  |  |
| 527 | Chovsourir | Psy/Vol |  | 55 / 56 | Inconscient |  | Rhinolove |  |
| 528 | Rhinolove | Psy/Vol |  | 58 / 59 | Inconscient | Chovsourir |  |  |
| 529 | Rototaupe | Sol |  | 42 / 43 | Baigne Sable |  | Minotaupe |  |
| 530 | Minotaupe | Sol/Acier |  | 59 / 60 | Baigne Sable | Rototaupe |  | excadrill-mega (mega) |
| 531 | Nanméouïe | Normal |  | 67 / 69 | Cœur Soin |  |  | audino-mega (mega) |
| 532 | Charpenti | Combat |  | 45 / 46 | Cran |  | Ouvrifier |  |
| 533 | Ouvrifier | Combat |  | 46 / 47 | Cran | Charpenti | Bétochef |  |
| 534 | Bétochef | Combat |  | 65 / 67 | Cran | Ouvrifier |  |  |
| 535 | Tritonde | Eau |  | 33 / 33 | Glissade |  | Batracné |  |
| 536 | Batracné | Eau/Sol |  | 36 / 36 | Glissade | Tritonde | Crapustule |  |
| 537 | Crapustule | Eau/Sol |  | 57 / 58 | Glissade | Batracné |  |  |
| 538 | Judokrak | Combat |  | 51 / 52 | Cran |  |  |  |
| 539 | Karaclée | Combat |  | 49 / 50 | Fermeté |  |  |  |
| 540 | Larveyette | Insecte/Plante |  | 33 / 34 | Essaim |  | Couverdure |  |
| 541 | Couverdure | Insecte/Plante |  | 34 / 35 | Feuille Garde | Larveyette | Manternel |  |
| 542 | Manternel | Insecte/Plante |  | 56 / 58 | Essaim | Couverdure |  |  |
| 543 | Venipatte | Insecte/Poison |  | 33 / 34 | Point Poison |  | Scobolide |  |
| 544 | Scobolide | Insecte/Poison |  | 33 / 34 | Point Poison | Venipatte | Brutapode |  |
| 545 | Brutapode | Insecte/Poison |  | 58 / 59 | Point Poison | Scobolide |  | scolipede-mega (mega) |
| 546 | Doudouvet | Plante/Fée |  | 33 / 34 | Farceur |  | Farfaduvet |  |
| 547 | Farfaduvet | Plante/Fée |  | 55 / 56 | Farceur | Doudouvet |  |  |
| 548 | Chlorobule | Plante |  | 29 / 31 | Chlorophylle |  | Fragilady, lilligant-hisui (Gen 0) |  |
| 549 | Fragilady | Plante |  | 42 / 44 | Chlorophylle | Chlorobule |  | lilligant-hisui (regional) |
| 550 | Bargantua | Eau |  | 48 / 49 | Téméraire |  |  | basculin-blue-striped (other), basculin-white-striped (other) |
| 551 | Mascaïman | Sol/Ténèbres |  | 50 / 52 | Intimidation |  | Escroco |  |
| 552 | Escroco | Sol/Ténèbres |  | 60 / 62 | Intimidation | Mascaïman | Crocorible |  |
| 553 | Crocorible | Sol/Ténèbres |  | 85 / 88 | Intimidation | Escroco |  |  |
| 554 | Darumarond | Feu |  | 45 / 45 | Agitation |  | Darumacho | darumaka-galar (regional) |
| 555 | Darumacho | Feu |  | 67 / 68 | Sans Limite | Darumarond |  | darmanitan-zen (other), darmanitan-galar (regional), darmanitan-galar-zen (regional) |
| 556 | Maracachi | Plante |  | 48 / 49 | Absorbe-Eau |  |  |  |
| 557 | Crabicoque | Insecte/Roche |  | 37 / 37 | Fermeté |  | Crabaraque |  |
| 558 | Crabaraque | Insecte/Roche |  | 44 / 44 | Fermeté | Crabicoque |  |  |
| 559 | Baggiguane | Ténèbres/Combat |  | 67 / 70 | Mue |  | Baggaïd |  |
| 560 | Baggaïd | Ténèbres/Combat |  | 84 / 87 | Mue | Baggiguane |  | scrafty-mega (mega) |
| 561 | Cryptéro | Psy/Vol |  | 56 / 56 | Peau Miracle |  |  |  |
| 562 | Tutafeh | Spectre |  | 41 / 43 | Momie **(non codé)** |  | Tutankafer | yamask-galar (regional) |
| 563 | Tutankafer | Spectre |  | 55 / 57 | Momie **(non codé)** | Tutafeh |  |  |
| 564 | Carapagos | Eau/Roche |  | 50 / 50 | Solide Roc |  | Mégapagos |  |
| 565 | Mégapagos | Eau/Roche |  | 57 / 57 | Solide Roc | Carapagos |  |  |
| 566 | Arkéapti | Roche/Vol |  | 52 / 52 | Défaitiste **(non codé)** |  | Aéroptéryx |  |
| 567 | Aéroptéryx | Roche/Vol |  | 58 / 58 | Défaitiste **(non codé)** | Arkéapti |  |  |
| 568 | Miamiasme | Poison |  | 40 / 41 | Puanteur |  | Miasmax |  |
| 569 | Miasmax | Poison |  | 57 / 58 | Puanteur | Miamiasme |  |  |
| 570 | Zorua | Ténèbres |  | 48 / 51 | Illusion **(non codé)** |  | Zoroark | zorua-hisui (regional) |
| 571 | Zoroark | Ténèbres |  | 73 / 77 | Illusion **(non codé)** | Zorua |  | zoroark-hisui (regional) |
| 572 | Chinchidou | Normal |  | 47 / 48 | Joli Sourire |  | Pashmilla |  |
| 573 | Pashmilla | Normal |  | 55 / 56 | Joli Sourire | Chinchidou |  |  |
| 574 | Scrutella | Psy |  | 49 / 50 | Fouille |  | Mesmérella |  |
| 575 | Mesmérella | Psy |  | 50 / 51 | Fouille | Scrutella | Sidérella |  |
| 576 | Sidérella | Psy |  | 56 / 57 | Fouille | Mesmérella |  |  |
| 577 | Nucléos | Psy |  | 46 / 47 | Envelocape |  | Méios |  |
| 578 | Méios | Psy |  | 46 / 47 | Envelocape | Nucléos | Symbios |  |
| 579 | Symbios | Psy |  | 69 / 70 | Envelocape | Méios |  |  |
| 580 | Couaneton | Eau/Vol |  | 34 / 35 | Regard Vif |  | Lakmécygne |  |
| 581 | Lakmécygne | Eau/Vol |  | 42 / 43 | Regard Vif | Couaneton |  |  |
| 582 | Sorbébé | Glace |  | 31 / 31 | Corps Gel |  | Sorboul |  |
| 583 | Sorboul | Glace |  | 31 / 31 | Corps Gel | Sorbébé | Sorbouboul |  |
| 584 | Sorbouboul | Glace |  | 44 / 45 | Corps Gel | Sorboul |  |  |
| 585 | Vivaldaim | Normal/Plante |  | 41 / 42 | Chlorophylle |  | Haydaim |  |
| 586 | Haydaim | Normal/Plante |  | 51 / 53 | Chlorophylle | Vivaldaim |  |  |
| 587 | Emolga | Électrik/Vol |  | 46 / 46 | Statik |  |  |  |
| 588 | Carabing | Insecte |  | 31 / 31 | Essaim |  | Lançargot |  |
| 589 | Lançargot | Insecte/Acier |  | 47 / 47 | Essaim | Carabing |  |  |
| 590 | Trompignon | Plante/Poison |  | 34 / 35 | Pose Spore |  | Gaulet |  |
| 591 | Gaulet | Plante/Poison |  | 39 / 40 | Pose Spore | Trompignon |  |  |
| 592 | Viskuse | Eau/Spectre |  | 45 / 45 | Absorbe-Eau |  | Moyade |  |
| 593 | Moyade | Eau/Spectre |  | 49 / 49 | Absorbe-Eau | Viskuse |  |  |
| 594 | Mamanbo | Eau |  | 48 / 49 | Cœur Soin |  |  |  |
| 595 | Statitik | Insecte/Électrik |  | 39 / 40 | Œil Composé |  | Mygavolt |  |
| 596 | Mygavolt | Insecte/Électrik |  | 44 / 45 | Œil Composé | Statitik |  |  |
| 597 | Grindur | Plante/Acier |  | 36 / 37 | Épine de Fer **(non codé)** |  | Noacier |  |
| 598 | Noacier | Plante/Acier |  | 48 / 49 | Épine de Fer **(non codé)** | Grindur |  |  |
| 599 | Tic | Acier |  | 31 / 35 | Plus |  | Clic |  |
| 600 | Clic | Acier |  | 32 / 36 | Plus | Tic | Cliticlic |  |
| 601 | Cliticlic | Acier |  | 37 / 42 | Plus | Clic |  |  |
| 602 | Anchwatt | Électrik |  | 6 / 7 | Lévitation |  | Lampéroie |  |
| 603 | Lampéroie | Électrik |  | 43 / 44 | Lévitation | Anchwatt | Ohmassacre |  |
| 604 | Ohmassacre | Électrik |  | 81 / 82 | Lévitation | Lampéroie |  | eelektross-mega (mega) |
| 605 | Lewsor | Psy |  | 50 / 50 | Télépathe |  | Neitram |  |
| 606 | Neitram | Psy |  | 56 / 56 | Télépathe | Lewsor |  |  |
| 607 | Funécire | Spectre/Feu |  | 44 / 45 | Torche |  | Mélancolux |  |
| 608 | Mélancolux | Spectre/Feu |  | 45 / 46 | Torche | Funécire | Lugulabre |  |
| 609 | Lugulabre | Spectre/Feu |  | 56 / 58 | Torche | Mélancolux |  | chandelure-mega (mega) |
| 610 | Coupenotte | Dragon |  | 50 / 51 | Rivalité |  | Incisache |  |
| 611 | Incisache | Dragon |  | 51 / 52 | Rivalité | Coupenotte | Tranchodon |  |
| 612 | Tranchodon | Dragon |  | 59 / 60 | Rivalité | Incisache |  |  |
| 613 | Polarhume | Glace |  | 56 / 57 | Rideau Neige |  | Polagriffe |  |
| 614 | Polagriffe | Glace |  | 83 / 84 | Rideau Neige | Polarhume |  |  |
| 615 | Hexagel | Glace |  | 43 / 44 | Lévitation |  |  |  |
| 616 | Escargaume | Insecte |  | 33 / 33 | Hydratation |  | Limaspeed |  |
| 617 | Limaspeed | Insecte |  | 48 / 49 | Hydratation | Escargaume |  |  |
| 618 | Limonde | Sol/Électrik |  | 47 / 48 | Statik |  |  | stunfisk-galar (regional) |
| 619 | Kungfouine | Combat |  | 49 / 50 | Attention |  | Shaofouine |  |
| 620 | Shaofouine | Combat |  | 56 / 57 | Attention | Kungfouine |  |  |
| 621 | Drakkarmin | Dragon |  | 59 / 60 | Peau Dure |  |  |  |
| 622 | Gringolem | Sol/Spectre |  | 61 / 62 | Poing de Fer |  | Golemastoc |  |
| 623 | Golemastoc | Sol/Spectre |  | 83 / 84 | Poing de Fer | Gringolem |  | golurk-mega (mega) |
| 624 | Scalpion | Ténèbres/Acier |  | 48 / 50 | Acharné |  | Scalproie |  |
| 625 | Scalproie | Ténèbres/Acier |  | 54 / 56 | Acharné | Scalpion | Scalpereur (Gen 9) |  |
| 626 | Frison | Normal |  | 48 / 50 | Téméraire |  |  |  |
| 627 | Furaiglon | Normal/Vol |  | 42 / 43 | Regard Vif |  | Gueriaigle, braviary-hisui (Gen 0) |  |
| 628 | Gueriaigle | Normal/Vol |  | 49 / 50 | Regard Vif | Furaiglon |  | braviary-hisui (regional) |
| 629 | Vostourno | Ténèbres/Vol |  | 45 / 46 | Cœur de Coq |  | Vaututrice |  |
| 630 | Vaututrice | Ténèbres/Vol |  | 53 / 54 | Cœur de Coq | Vostourno |  |  |
| 631 | Aflamanoir | Feu |  | 52 / 53 | Gloutonnerie |  |  |  |
| 632 | Fermite | Insecte/Acier |  | 41 / 43 | Essaim |  |  |  |
| 633 | Solochi | Ténèbres/Dragon |  | 41 / 42 | Agitation |  | Diamat |  |
| 634 | Diamat | Ténèbres/Dragon |  | 45 / 46 | Agitation | Solochi | Trioxhydre |  |
| 635 | Trioxhydre | Ténèbres/Dragon |  | 83 / 85 | Lévitation | Diamat |  |  |
| 636 | Pyronille | Insecte/Feu |  | 40 / 41 | Corps Ardent |  | Pyrax |  |
| 637 | Pyrax | Insecte/Feu |  | 59 / 61 | Corps Ardent | Pyronille |  |  |
| 638 | Cobaltium | Acier/Combat |  | 58 / 59 | Cœur Noble |  |  |  |
| 639 | Terrakium | Roche/Combat |  | 54 / 55 | Cœur Noble |  |  |  |
| 640 | Viridium | Plante/Combat |  | 57 / 58 | Cœur Noble |  |  |  |
| 641 | Boréas | Vol |  | 55 / 57 | Farceur |  |  | tornadus-therian (other) |
| 642 | Fulguris | Électrik/Vol |  | 62 / 64 | Farceur |  |  | thundurus-therian (other) |
| 643 | Reshiram | Dragon/Feu |  | 63 / 66 | Turbo Brasier **(non codé)** |  |  |  |
| 644 | Zekrom | Dragon/Électrik |  | 67 / 70 | Téra-Voltage **(non codé)** |  |  |  |
| 645 | Démétéros | Sol/Vol |  | 52 / 54 | Force Sable |  |  | landorus-therian (other) |
| 646 | Kyurem | Dragon/Glace |  | 60 / 62 | Pression |  |  | kyurem-black (other), kyurem-white (other) |
| 647 | Keldeo | Eau/Combat |  | 56 / 58 | Cœur Noble |  |  | keldeo-resolute (other) |
| 648 | Meloetta | Normal/Psy |  | 66 / 68 | Sérénité |  |  | meloetta-pirouette (other) |
| 649 | Genesect | Insecte/Acier |  | 52 / 54 | Télécharge |  |  | genesect-douse (other), genesect-shock (other), genesect-burn (other), genesect-chill (other) |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 86 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 34 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Tourmente (torment) | 17 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Don Naturel (natural-gift) | 6 | Normal | physical |  | nouvelle |  | Power and type depends on the user's Berry. |
| Ten-Danse (entrainment) | 5 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| Force Poigne (vise-grip) | 4 | Normal | physical | 55 | exprimable | comme Coupe | No additional effect. |
| Rayon Simple (simple-beam) | 4 | Normal | status |  | nouvelle |  | The target's Ability becomes Simple. |
| Allègement (autotomize) | 3 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2; user loses 100 kg. |
| Chgt Vitesse (shift-gear) | 3 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2 and Attack by 1. |
| Garde-à-Joues (stuff-cheeks) | 3 | Normal | status |  | nouvelle |  | Must hold Berry to use. User eats Berry, Def +2. |
| Lancécrou (gear-grind) | 3 | Acier | physical | 60 | exprimable | comme Osmerang | Hits 2 times in one turn. |
| Explonuit (night-daze) | 2 | Ténèbres | special | 90 | exprimable | comme Mâchouille | 40% chance to lower the target's accuracy by 1. |
| Patience (bide) | 2 | Normal | physical |  | nouvelle |  | Waits 2 turns; deals double the damage taken. |
| Rebondifeu (flame-burst) | 2 | Feu | special | 70 | nouvelle |  | Damages Pokemon next to the target as well. |
| Reflet Magik (magic-coat) | 2 | Psy | status |  | nouvelle |  | Bounces back certain non-damaging moves. |
| Tourniquet (water-sport) | 2 | Eau | status |  | nouvelle |  | For 5 turns, Fire-type attacks have 1/3 power. |
| Vigilance (crafty-shield) | 2 | Fée | status |  | nouvelle |  | Protects allies from Status moves this turn. |
| Chant Antique (relic-song) | 1 | Normal | special | 75 | nouvelle |  | 10% chance to sleep foe(s). Meloetta transforms. |
| Charge Foudre (bolt-strike) | 1 | Électrik | physical | 130 | exprimable | comme Frotte-Frimousse | 20% chance to paralyze the target. |
| Coup Victoire (v-create) | 1 | Feu | physical | 180 | nouvelle |  | Lowers the user's Defense, Sp. Def, Speed by 1. |
| Danse du Feu (fiery-dance) | 1 | Feu | special | 80 | exprimable | comme Nitrocharge | 50% chance to raise the user's Sp. Atk by 1. |
| Éclair Croix (fusion-bolt) | 1 | Électrik | physical | 100 | nouvelle |  | Power doubles if used after Fusion Flare this turn. |
| Encornebois (horn-leech) | 1 | Plante | physical | 75 | exprimable | comme Vole-Vie | User recovers 50% of the damage dealt. |
| Engrenage (gear-up) | 1 | Acier | status |  | nouvelle |  | Raises Atk, Sp. Atk of allies with Plus/Minus by 1. |
| Ère Glaciaire (glaciate) | 1 | Glace | special | 65 | exprimable | comme Vent Glace | 100% chance to lower the foe(s) Speed by 1. |
| Flamme Bleue (blue-flare) | 1 | Feu | special | 130 | exprimable | comme Flammèche | 20% chance to burn the target. |
| Flamme Croix (fusion-flare) | 1 | Feu | special | 100 | nouvelle |  | Power doubles if used after Fusion Bolt this turn. |
| Fouet de Feu (fire-lash) | 1 | Feu | physical | 90 | exprimable | comme Feu Ensorcelé | 100% chance to lower the target's Defense by 1. |
| Incendie (searing-shot) | 1 | Feu | special | 100 | exprimable | comme Ébullilave | 30% chance to burn adjacent Pokemon. |
| Lame Ointe (secret-sword) | 1 | Combat | special | 85 | exprimable | comme Choc Psy | Damages target based on Defense, not Sp. Def. |
| Peignée (head-charge) | 1 | Normal | physical | 120 | exprimable | comme Bélier | Has 1/4 recoil. |
| Pico-Défense (spiky-shield) | 1 | Plante | status |  | nouvelle |  | Protects from moves. Contact: loses 1/8 max HP. |
| Sheauriken (water-shuriken) | 1 | Eau | special | 15 | nouvelle |  | Usually goes first. Hits 2-5 times in one turn. |
| Techno-Buster (techno-blast) | 1 | Normal | special | 120 | nouvelle |  | Type varies based on the held Drive. |
| Typhon Fulgurant (wildbolt-storm) | 1 | Électrik | special | 100 | nouvelle |  | 20% chance to paralyze foe(s). Rain: can't miss. |
| Typhon Hivernal (bleakwind-storm) | 1 | Vol | special | 100 | nouvelle |  | 30% to lower foe(s) Speed by 1. Rain: can't miss. |
| Typhon Pyrosable (sandsear-storm) | 1 | Sol | special | 100 | exprimable | comme Blizzard | 20% chance to burn foe(s). Can't miss in rain. |
| Voile Aurore (aurora-veil) | 1 | Glace | status |  | nouvelle |  | For 5 turns, damage to allies halved. Snow only. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 34 | mécanique à concevoir |
| Tourmente (torment) | 17 | mécanique à concevoir |
| Don Naturel (natural-gift) | 6 | mécanique à concevoir |
| Ten-Danse (entrainment) | 5 | mécanique à concevoir |
| Rayon Simple (simple-beam) | 4 | mécanique à concevoir |
| Allègement (autotomize) | 3 | mécanique à concevoir |
| Chgt Vitesse (shift-gear) | 3 | mécanique à concevoir |
| Garde-à-Joues (stuff-cheeks) | 3 | mécanique à concevoir |
| Lancécrou (gear-grind) | 3 | coups multiples |
| Patience (bide) | 2 | mécanique à concevoir ; priorité +1 |
| Rebondifeu (flame-burst) | 2 | mécanique à concevoir |
| Reflet Magik (magic-coat) | 2 | mécanique à concevoir ; priorité +4 |
| Tourniquet (water-sport) | 2 | mécanique à concevoir ; cible : tout le terrain |
| Vigilance (crafty-shield) | 2 | mécanique à concevoir ; cible : côté allié ; priorité +3 |
| Chant Antique (relic-song) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents ; son |
| Coup Victoire (v-create) | 1 | mécanique à concevoir |
| Éclair Croix (fusion-bolt) | 1 | mécanique à concevoir |
| Engrenage (gear-up) | 1 | mécanique à concevoir ; cible : côté allié |
| Ère Glaciaire (glaciate) | 1 | cible : tous les adversaires adjacents |
| Flamme Croix (fusion-flare) | 1 | mécanique à concevoir |
| Incendie (searing-shot) | 1 | cible : tous les adjacents ; projectile |
| Lame Ointe (secret-sword) | 1 | tranchant |
| Pico-Défense (spiky-shield) | 1 | mécanique à concevoir ; priorité +4 |
| Sheauriken (water-shuriken) | 1 | mécanique à concevoir ; coups multiples ; priorité +1 |
| Techno-Buster (techno-blast) | 1 | mécanique à concevoir |
| Typhon Fulgurant (wildbolt-storm) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents ; vent |
| Typhon Hivernal (bleakwind-storm) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents ; vent |
| Typhon Pyrosable (sandsear-storm) | 1 | cible : tous les adversaires adjacents ; vent |
| Voile Aurore (aurora-veil) | 1 | mécanique à concevoir ; cible : côté allié |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Défaitiste (defeatist) | nouveau | Arkéapti, Aéroptéryx |  | Halves Attack and Special Attack at 50% max HP or less. |
| Épine de Fer (iron-barbs) | exprimable (comme Peau Dure) | Grindur, Noacier |  | Damages attacking Pokémon for 1/8 their max HP on contact. |
| Illusion (illusion) | nouveau | Zorua, Zoroark |  | Takes the appearance of the last conscious party Pokémon upon being sent out until hit by a damaging move. |
| Momie (mummy) | nouveau | Tutafeh, Tutankafer |  | Changes attacking Pokémon's abilities to Mummy on contact. |
| Téra-Voltage (teravolt) | nouveau | Zekrom |  | Bypasses targets' abilities if they could hinder or prevent moves. |
| Turbo Brasier (turboblaze) | nouveau | Reshiram |  | Bypasses targets' abilities if they could hinder or prevent moves. |
| Victorieux (victory-star) | nouveau | Victini |  | Increases moves' accuracy to 1.1× for friendly Pokémon. |
| Chasse-Neige (slush-rush) | nouveau |  | Polarhume, Polagriffe | During Hail, this Pokémon has double Speed. |
| Mode Transe (zen-mode) | nouveau |  | Darumacho | Changes darmanitan's form after each turn depending on its HP: Zen Mode below 50% max HP, and Standard Mode otherwise. |

### Objets tenus non codés (datés Gen 5 dans la référence)

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Joyau Acier (steel-gem) | utile en combat |  | Held: When the holder uses a damaging steel-type move, the move has 1.5× power and this item is consumed. |
| Joyau Combat (fighting-gem) | utile en combat |  | Held: When the holder uses a damaging fighting-type move, the move has 1.5× power and this item is consumed. |
| Joyau Dragon (dragon-gem) | utile en combat |  | Held: When the holder uses a damaging dragon-type move, the move has 1.5× power and this item is consumed. |
| Joyau Eau (water-gem) | utile en combat |  | Held: When the holder uses a damaging water-type move, the move has 1.5× power and this item is consumed. |
| Joyau Électrik (electric-gem) | utile en combat |  | Held: When the holder uses a damaging electric-type move, the move has 1.5× power and this item is consumed. |
| Joyau Feu (fire-gem) | utile en combat |  | Held: When the holder uses a damaging fire-type move, the move has 1.5× power and this item is consumed. |
| Joyau Glace (ice-gem) | utile en combat |  | Held: When the holder uses a damaging ice-type move, the move has 1.5× power and this item is consumed. |
| Joyau Insecte (bug-gem) | utile en combat |  | Held: When the holder uses a damaging bug-type move, the move has 1.5× power and this item is consumed. |
| Joyau Plante (grass-gem) | utile en combat |  | Held: When the holder uses a damaging grass-type move, the move has 1.5× power and this item is consumed. |
| Joyau Poison (poison-gem) | utile en combat |  | Held: When the holder uses a damaging poison-type move, the move has 1.5× power and this item is consumed. |
| Joyau Psy (psychic-gem) | utile en combat |  | Held: When the holder uses a damaging psychic-type move, the move has 1.5× power and this item is consumed. |
| Joyau Roche (rock-gem) | utile en combat |  | Held: When the holder uses a damaging rock-type move, the move has 1.5× power and this item is consumed. |
| Joyau Sol (ground-gem) | utile en combat |  | Held: When the holder uses a damaging ground-type move, the move has 1.5× power and this item is consumed. |
| Joyau Spectre (ghost-gem) | utile en combat |  | Held: When the holder uses a damaging ghost-type move, the move has 1.5× power and this item is consumed. |
| Joyau Ténèbres (dark-gem) | utile en combat |  | Held: When the holder uses a damaging dark-type move, the move has 1.5× power and this item is consumed. |
| Joyau Vol (flying-gem) | utile en combat |  | Held: When the holder uses a damaging flying-type move, the move has 1.5× power and this item is consumed. |
| Module Aqua (douse-drive) | utile en combat | Genesect | Grants Genesect a blue, Water-type Techno Blast. |
| Module Choc (shock-drive) | utile en combat | Genesect | Grants Genesect a yellow, Electric-type Techno Blast. |
| Module Cryo (chill-drive) | utile en combat | Genesect | Grants Genesect a white, Ice-type Techno Blast. |
| Module Pyro (burn-drive) | utile en combat | Genesect | Grants Genesect a red, Fire-type Techno Blast. |
| Offrisphère (pass-orb) | utile en combat |  | Activates Pass Powers. |
| Point de Mire (ring-target) | utile en combat |  | Held: Negates the holder’s type immunities. Ability immunities are not removed. |

### Évolutions croisées avec les générations précédentes

- Mateloutre → samurott-hisui (Gen 0) (pré-évolution d'une espèce existante)
- Chlorobule → lilligant-hisui (Gen 0) (pré-évolution d'une espèce existante)
- Furaiglon → braviary-hisui (Gen 0) (pré-évolution d'une espèce existante)

Évolutions vers une génération future : Scalproie → Scalpereur (Gen 9).

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 156 ; extraits dans `assets-src/sprites/pokemon` : 0 / 156.
- Sonde PMDCollab : 143 / 156 présentes ; absentes : Flamoutan, Flotoutan, Colombeau, Zébibron, Zéblitz, Judokrak, Crabaraque, Carapagos, Mégapagos, Gaulet, Viskuse, Escargaume, Frison.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : Moyade (Attack, Hurt, Faint), Limonde (Walk, Attack, Hurt, Sleep, Faint).
- Sans K.O. (Faint) : 115 / 143, état normal du pipeline.
- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : Clamiral (samurott-hisui), Fragilady (lilligant-hisui), Bargantua (basculin-blue-striped, basculin-white-striped), Darumarond (darumaka-galar), Darumacho (darmanitan-zen, darmanitan-galar, darmanitan-galar-zen), Tutafeh (yamask-galar), Zorua (zorua-hisui), Zoroark (zoroark-hisui), Limonde (stunfisk-galar), Gueriaigle (braviary-hisui), Boréas (tornadus-therian), Fulguris (thundurus-therian), Démétéros (landorus-therian), Kyurem (kyurem-black, kyurem-white), Keldeo (keldeo-resolute), Meloetta (meloetta-pirouette), Genesect (genesect-douse, genesect-shock, genesect-burn, genesect-chill).

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 145 espèces |
| B | Talents de base manquants : Défaitiste, Épine de Fer, Illusion, Momie, Téra-Voltage, Turbo Brasier, Victorieux | 7 talents, 11 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 13 capacités |
| C2 | Capacités nouvelles ou à adapter | 24 capacités (24 nouvelle) |
| D | Talents des autres emplacements | 2 talents (2 nouveau) |
| E | Cas particuliers : espèces sous le seuil, formes à part | 0 espèces, 17 à formes |
| F | Objets tenus utiles en combat | 22 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Roitiflam, Minotaupe, Nanméouïe, Brutapode, Baggaïd, Ohmassacre, Lugulabre, Golemastoc.

Hors périmètre, non comptés : Téra Explosion (86 esp.).

## Décidé avec l'humain (par analogie avec les plans 257 et 260, 2026-12-08)

1. Ordre : A, B, C1, puis D et F, un commit WIP local par lot. C2 et E attendent Michaël.
2. Formes à part : forme de base seule (Bargantua, Darumacho, Boréas, Fulguris, Démétéros, Kyurem, Keldeo,
   Meloetta, Genesect ; les formes de Hisui et de Galar sont hors plan).
3. Taille de `sprites.bin` notée à chaque lot.

## Taille de sprites.bin

| Étape | Taille |
|---|---|
| Départ (fin de la 4G) | 117,8 Mo |
| Lots A et B (143 espèces) | 149,9 Mo (+32,1 Mo) |
| Lots C1, D, F (icônes des Joyaux) | 149,9 Mo (inchangé) |

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **13 espèces sans sprite PMDCollab** (Flamoutan, Flotoutan, Colombeau, Zébibron, Zéblitz, Judokrak,
   Crabaraque, Carapagos, Mégapagos, Gaulet, Viskuse, Escargaume, Frison) : les laisser hors du jeu jusqu'à
   leur publication ? Défaut : oui, pas de sprite de remplacement ; leurs lignées restent jouables.
2. **Illusion** (Zorua, Zoroark) : sans effet, faute de banc. Reporter la règle propre à la grille
   (apparence d'un allié au début du combat, par exemple) ? Défaut : oui.
3. **Victorieux** (Victini) : précision ×1,1 pour le porteur et ses alliés à 2 cases ou moins, comme les
   autres auras. Garder ? Défaut : oui.
4. **Momie** : le talent de l'attaquant au contact devient Momie jusqu'à la fin du combat, annoncé au
   journal. Garder ? Défaut : oui, rien ne le réinitialise sans changement de Pokémon.
5. **Téra-Voltage et TurboBrasier** (Zekrom, Reshiram) : exactement Brise Moule. Garder ? Défaut : oui,
   c'est le canon.
6. **Mode Transe** (Darumacho) : sans effet jusqu'à la forme Transe (lot E). Garder ? Défaut : oui.
7. **Joyaux** à ×1,3 (règle 6G+, celle du Joyau Normal déjà en jeu), et Calcination qui brûle tous les
   Joyaux. Garder ? Défaut : oui.
8. **Objets de la 5G laissés hors du jeu** : Modules de Genesect (agissent sur Techno-Buster, lot C2), Point
   de Mire (à concevoir à part) et Offrisphère (sans effet en combat). Garder ainsi ? Défaut : oui.
9. **Portées du lot C1** : Danse du Feu en rayon 1, Flamme Bleue en ligne de 4, Fouet de Feu à 2 cases,
   Charge Foudre et Peignée en ruée de 3, Lame Ointe en coup de lame sur la Défense, Ère Glaciaire et Typhon
   Pyrosable en cône, Typhon Pyrosable sûr sous la pluie. Garder ? Défaut : oui.
10. **Chasse-Neige** : Vitesse ×2 sous la neige (la grêle n'existe plus). Garder ? Défaut : oui.

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées). Port
du worktree : 5244. Les talents d'un autre emplacement (lot D) ne se voient qu'en sandbox (`playerAbility`,
`dummyAbility`).

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites d'Unys : Tranchodon contre Trioxhydre, attente, marche et attaques animées.
   `pnpm dev:sandbox '{"pokemon":"haxorus","moves":["dragon-claw","earthquake"],"dummyPokemon":"hydreigon"}'`
2. Téra-Voltage (question 5) : le Séisme de Zekrom touche Archéodong malgré Lévitation.
   `pnpm dev:sandbox '{"pokemon":"zekrom","moves":["bolt-strike","earthquake"],"dummyPokemon":"bronzong","dummyAbility":"levitate"}'`
3. Momie (question 4) : Bétochef frappe Tutankafer au contact, son talent devient Momie (journal).
   `pnpm dev:sandbox '{"pokemon":"conkeldurr","moves":["drain-punch"],"dummyPokemon":"cofagrigus"}'`
4. Joyau Feu (question 7) : Boutefeu frappe ×1,3 et le joyau disparaît, Lance-Flammes ensuite est normal.
   `pnpm dev:sandbox '{"pokemon":"emboar","moves":["flare-blitz","flamethrower"],"heldItem":"fire-gem","dummyPokemon":"dummy"}'`
5. Charge Foudre (question 9) : ruée de 3 cases, Zekrom avance vers le mannequin et ne dépasse jamais 3 cases.
   `pnpm dev:sandbox '{"pokemon":"zekrom","moves":["bolt-strike"],"dummyPokemon":"dummy"}'`

### Lot A (132 espèces)

- A1. `pnpm dev`, constructeur d'équipe : les espèces d'Unys apparaissent (Vipélierre, Gruikui, Moustillon,
  Tranchodon, Trioxhydre, Pyrax), portrait et nom FR ; Flamoutan, Colombeau, Frison et les 10 autres sans
  sprite sont absents.
- A2. Combat Unys : `pnpm dev:sandbox '{"pokemon":"haxorus","moves":["dragon-claw","earthquake"],"dummyPokemon":"hydreigon"}'`
- A3. Gros sprites : `pnpm dev:sandbox '{"pokemon":"kyurem","moves":["glaciate","dragon-pulse"],"dummyPokemon":"landorus"}'`

### Lot B (7 talents, 11 espèces)

- B1. Épine de Fer : Noacier frappé au contact, l'attaquant perd 1/8 de ses PV.
  `pnpm dev:sandbox '{"pokemon":"conkeldurr","moves":["drain-punch"],"dummyPokemon":"ferrothorn"}'`
- B2. Téra-Voltage : Séisme de Zekrom touche Archéodong malgré Lévitation (TurboBrasier de Reshiram suit la
  même règle).
  `pnpm dev:sandbox '{"pokemon":"zekrom","moves":["bolt-strike","earthquake"],"dummyPokemon":"bronzong","dummyAbility":"levitate"}'`
- B3. Défaitiste : Aéroptéryx sous la moitié de ses PV frappe deux fois moins fort.
  `pnpm dev:sandbox '{"pokemon":"archeops","moves":["acrobatics","rock-slide"],"hp":40,"dummyPokemon":"dummy"}'`
- B4. Momie : frapper Tutankafer au contact, le talent de l'attaquant devient Momie (journal).
  `pnpm dev:sandbox '{"pokemon":"conkeldurr","moves":["drain-punch"],"dummyPokemon":"cofagrigus"}'`
- B5. Victorieux : Victini, précision de ses capacités ×1,1 (prévisionnel de Incendie).
  `pnpm dev:sandbox '{"pokemon":"victini","moves":["searing-shot","zen-headbutt"],"dummyPokemon":"dummy"}'`
- B6. Illusion : Zoroark jouable, aucun déguisement.
  `pnpm dev:sandbox '{"pokemon":"zoroark","moves":["night-daze"],"dummyPokemon":"dummy"}'`

### Lot C1 (13 capacités)

- C1-1. Force Poigne et Lancécrou (deux coups) : `pnpm dev:sandbox '{"pokemon":"klinklang","moves":["vise-grip","gear-grind"],"dummyPokemon":"dummy"}'`
- C1-2. Explonuit : 3 cases, baisse parfois la Précision. `pnpm dev:sandbox '{"pokemon":"zoroark","moves":["night-daze"],"dummyPokemon":"dummy"}'`
- C1-3. Charge Foudre : ruée de 3 cases. `pnpm dev:sandbox '{"pokemon":"zekrom","moves":["bolt-strike"],"dummyPokemon":"dummy"}'`
- C1-4. Danse du Feu : zone de rayon 1, +1 Atq. Spé. une fois sur deux. `pnpm dev:sandbox '{"pokemon":"volcarona","moves":["fiery-dance"],"dummyPokemon":"dummy"}'`
- C1-5. Encornebois : soigne la moitié des dégâts. `pnpm dev:sandbox '{"pokemon":"sawsbuck","moves":["horn-leech","head-charge"],"hp":50,"dummyPokemon":"dummy"}'`
  (Peignée : ruée avec recul 1/4 ; Frison, qui l'apprend, n'a pas de sprite.)
- C1-6. Ère Glaciaire : cône, -1 Vitesse sûr. `pnpm dev:sandbox '{"pokemon":"kyurem","moves":["glaciate"],"dummyPokemon":"dummy"}'`
- C1-7. Flamme Bleue : ligne de 4. `pnpm dev:sandbox '{"pokemon":"reshiram","moves":["blue-flare"],"dummyPokemon":"dummy"}'`
- C1-8. Fouet de Feu : 2 cases, -1 Déf sûr. `pnpm dev:sandbox '{"pokemon":"heatmor","moves":["fire-lash"],"dummyPokemon":"dummy"}'`
- C1-9. Incendie : zone de rayon 1, brûle parfois. `pnpm dev:sandbox '{"pokemon":"victini","moves":["searing-shot"],"dummyPokemon":"dummy"}'`
- C1-10. Lame Ointe : coup de lame, dégâts selon la Défense. `pnpm dev:sandbox '{"pokemon":"keldeo","moves":["secret-sword"],"dummyPokemon":"dummy"}'`
- C1-11. Typhon Pyrosable : cône, sûr sous la pluie. `pnpm dev:sandbox '{"pokemon":"landorus","moves":["sandsear-storm"],"dummyPokemon":"dummy","weather":"rain"}'`

### Lot D (2 talents, en sandbox)

- D1. Chasse-Neige : sous la neige, Polagriffe rejoue plus vite (timeline).
  `pnpm dev:sandbox '{"pokemon":"beartic","moves":["icicle-crash"],"playerAbility":"slush-rush","weather":"snow","dummyPokemon":"dummy"}'`
- D2. Mode Transe : Darumacho jouable, rien ne change sous la moitié des PV.
  `pnpm dev:sandbox '{"pokemon":"darmanitan","moves":["flare-blitz"],"playerAbility":"zen-mode","hp":40,"dummyPokemon":"dummy"}'`

### Lot F (16 Joyaux, en sandbox par `heldItem`)

- F1. Joyau Feu : la première capacité Feu frappe ×1,3, le joyau disparaît (journal) ; la suivante est normale.
  `pnpm dev:sandbox '{"pokemon":"emboar","moves":["flare-blitz","flamethrower"],"heldItem":"fire-gem","dummyPokemon":"dummy"}'`
- F2. Calcination brûle le Joyau Eau du mannequin.
  `pnpm dev:sandbox '{"pokemon":"emboar","moves":["incinerate"],"dummyPokemon":"dummy","dummyHeldItem":"water-gem"}'`

## Critères de fin (par lot)

- A : l'inventaire donne « Déjà au roster » = espèces du lot A avec sprite, 0 nom manquant ; `/ci-gate fast` vert.
- B : « Talent de base non codé : 0 espèces » (hors espèces sans sprite).
- C1, D, F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et sort de l'inventaire.
- Fin de la 5G (hors C2 et E) : `/ci-gate full` vert.

## Fait

- Lots A et B : 143 espèces d'Unys (132 du lot A avec sprite, 11 du lot B), sprites extraits espèce par
  espèce (le script d'extraction s'arrête à la première espèce absente), noms FR/EN/ES. Talents : Épine de
  Fer, Téra-Voltage, TurboBrasier, Défaitiste, Momie, Victorieux, Illusion (marqueur). Tests
  `plan-261-talents.integration.test.ts` (12) et `isMoldBreakerAbility` dans `ability-suppression.test.ts`.
- Lot C1 : 13 capacités en fin de `tactical.ts` ; Typhon Pyrosable sûr sous la pluie (`weather-system`) ;
  13 fichiers `core/src/battle/moves/<id>.test.ts` (47 tests).
- Lot D : Chasse-Neige, Mode Transe (marqueur). Test `plan-261-lot-d.integration.test.ts` (3).
- Lot F : 16 Joyaux par la fabrique `gemItem` (Joyau Normal compris), `isGem` lu par Calcination. Test
  `plan-261-lot-f.integration.test.ts` (19). 6 objets restants (voir « À valider », point 8).
- Écart à la consigne : les lots ont été codés à la suite puis validés ensemble par un seul `/ci-gate fast`
  (vert, 6135 unitaires, 789 intégration) et un seul commit WIP, au lieu d'un passage par lot.
- `/ci-gate full` vert en fin de 5G (6135 unitaires, 789 intégration, 23 scénarios, 675 e2e).
