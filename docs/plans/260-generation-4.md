# Plan 260 : 4e génération (Sinnoh, n° 387 à 493) dans le mode Combat

**Statut** : in-progress (lots A, B, C1, D, F faits ; C2 et E en attente de Michaël)

**Ouvert le** : 2026-12-08, de nuit, en autonomie, à la suite du plan 257 (3G).
**Bloque la release ?** : non.
**Routine** : skill `/generation 4` ; inventaire `pnpm generation:inventory 4 --sprites`. Worktree `generation-4`
créé depuis la branche `generation-3` (la 4G suppose la 3G). Numéro 260 : 258 et 259 sont pris par l'Aventure.

## Ce que tu verras à l'écran

- Dans le sélecteur, les espèces de Sinnoh (Tortipouss, Ouisticram, Tiplouf, Lucario, Carchacrok…) : portrait,
  nom FR, types ; jouables en combat avec leur jeu de capacités et leur talent de base.
- Les liens avec les générations déjà là : Magnézone après Magnéton, Togekiss après Togetic, Phyllali et Givrali
  après Évoli, Goinfrex devant Ronflex, Ptiravi devant Leveinard, etc.
- `sprites.bin` passe d'environ 96 à environ 125 Mo (règle de trois, 107 espèces) ; voir les mesures du plan 257
  pour le compactage possible.

## Inventaire (`pnpm generation:inventory 4`, 2026-12-08)

Référence : `packages/data/reference/pokemon.json`, 107 espèces de Gen 4 (n° 387 à 493). Roster actuel : 385 entrées, générations 1, 2, 3. Codés : 558 capacités, 151 talents, 129 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 4 | 107 (52 sans pré-évolution, 55 évolutions, 14 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 107 (de 6 à 119) |
| Sous le seuil de 4 | 0 |
| Talent de base non codé | 7 espèces, 6 talents |
| Jouables sans code neuf (lot A) | 100 |
| Capacités des learnsets non codées | 35 : 1 hors périmètre, 17 nouvelle, 15 exprimable, 2 à adapter |
| Talents non codés (tous emplacements) | 10 : 2 exprimable, 8 nouveau |
| Objets tenus non codés datés Gen 4 dans la référence | 40 (33 utiles en combat) |
| Espèces avec formes à part | 8 (hors méga) ; 9 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 387 | Tortipouss | Plante |  | 47 / 48 | Engrais |  | Boskara |  |
| 388 | Boskara | Plante |  | 47 / 48 | Engrais | Tortipouss | Torterra |  |
| 389 | Torterra | Plante/Sol |  | 80 / 81 | Engrais | Boskara |  |  |
| 390 | Ouisticram | Feu |  | 61 / 63 | Brasier |  | Chimpenfeu |  |
| 391 | Chimpenfeu | Feu/Combat |  | 70 / 72 | Brasier | Ouisticram | Simiabraz |  |
| 392 | Simiabraz | Feu/Combat |  | 96 / 98 | Brasier | Chimpenfeu |  |  |
| 393 | Tiplouf | Eau |  | 46 / 47 | Torrent |  | Prinplouf |  |
| 394 | Prinplouf | Eau |  | 51 / 52 | Torrent | Tiplouf | Pingoléon |  |
| 395 | Pingoléon | Eau/Acier |  | 88 / 89 | Torrent | Prinplouf |  |  |
| 396 | Étourmi | Normal/Vol |  | 35 / 36 | Regard Vif |  | Étourvol |  |
| 397 | Étourvol | Normal/Vol |  | 35 / 36 | Intimidation | Étourmi | Étouraptor |  |
| 398 | Étouraptor | Normal/Vol |  | 48 / 49 | Intimidation | Étourvol |  | staraptor-mega (mega) |
| 399 | Keunotor | Normal |  | 50 / 50 | Simple |  | Castorno |  |
| 400 | Castorno | Normal/Eau |  | 63 / 64 | Simple | Keunotor |  |  |
| 401 | Crikzik | Insecte |  | 7 / 8 | Mue |  | Mélokrik |  |
| 402 | Mélokrik | Insecte |  | 45 / 46 | Essaim | Crikzik |  |  |
| 403 | Lixy | Électrik |  | 44 / 45 | Rivalité |  | Luxio |  |
| 404 | Luxio | Électrik |  | 44 / 45 | Rivalité | Lixy | Luxray |  |
| 405 | Luxray | Électrik |  | 59 / 60 | Rivalité | Luxio |  |  |
| 406 | Rozbouton | Plante/Poison |  | 33 / 33 | Médic Nature |  | Rosélia (Gen 3) |  |
| 407 | Roserade | Plante/Poison |  | 57 / 57 | Médic Nature | Rosélia (Gen 3) |  |  |
| 408 | Kranidos | Roche |  | 55 / 56 | Brise Moule |  | Charkos |  |
| 409 | Charkos | Roche |  | 78 / 80 | Brise Moule | Kranidos |  |  |
| 410 | Dinoclier | Roche/Acier |  | 49 / 50 | Fermeté |  | Bastiodon |  |
| 411 | Bastiodon | Roche/Acier |  | 70 / 71 | Fermeté | Dinoclier |  |  |
| 412 | Cheniti | Insecte |  | 6 / 6 | Mue |  | Cheniselle, wormadam-sandy (Gen 0), wormadam-trash (Gen 0), Papilord |  |
| 413 | Cheniselle | Insecte/Plante |  | 51 / 53 | Anticipation | Cheniti |  | wormadam-sandy (other), wormadam-trash (other) |
| 414 | Papilord | Insecte/Vol |  | 50 / 51 | Essaim | Cheniti |  |  |
| 415 | Apitrini | Insecte/Vol |  | 9 / 10 | Cherche Miel |  | Apireine |  |
| 416 | Apireine | Insecte/Vol |  | 54 / 58 | Pression | Apitrini |  |  |
| 417 | Pachirisu | Électrik |  | 55 / 56 | Fuite |  |  |  |
| 418 | Mustébouée | Eau |  | 49 / 50 | Glissade |  | Mustéflott |  |
| 419 | Mustéflott | Eau |  | 58 / 59 | Glissade | Mustébouée |  |  |
| 420 | Ceribou | Plante |  | 34 / 34 | Chlorophylle |  | Ceriflor |  |
| 421 | Ceriflor | Plante |  | 39 / 40 | Don Floral **(non codé)** | Ceribou |  | cherrim-sunshine (other) |
| 422 | Sancoki | Eau |  | 40 / 41 | Glu |  | Tritosor |  |
| 423 | Tritosor | Eau/Sol |  | 51 / 52 | Glu | Sancoki |  |  |
| 424 | Capidextre | Normal |  | 63 / 64 | Technicien | Capumain (Gen 2) |  |  |
| 425 | Baudrive | Spectre/Vol |  | 53 / 55 | Boom Final |  | Grodrive |  |
| 426 | Grodrive | Spectre/Vol |  | 59 / 61 | Boom Final | Baudrive |  |  |
| 427 | Laporeille | Normal |  | 54 / 56 | Fuite |  | Lockpin |  |
| 428 | Lockpin | Normal |  | 83 / 85 | Joli Sourire | Laporeille |  | lopunny-mega (mega) |
| 429 | Magirêve | Spectre |  | 63 / 65 | Lévitation | Feuforêve (Gen 2) |  |  |
| 430 | Corboss | Ténèbres/Vol |  | 59 / 62 | Insomnia | Cornèbre (Gen 2) |  |  |
| 431 | Chaglam | Normal |  | 49 / 54 | Échauffement |  | Chaffreux |  |
| 432 | Chaffreux | Normal |  | 56 / 61 | Isograisse | Chaglam |  |  |
| 433 | Korillon | Psy |  | 43 / 45 | Lévitation |  | Éoko (Gen 3) |  |
| 434 | Moufouette | Poison/Ténèbres |  | 57 / 58 | Puanteur |  | Moufflair |  |
| 435 | Moufflair | Poison/Ténèbres |  | 63 / 64 | Puanteur | Moufouette |  |  |
| 436 | Archéomire | Acier/Psy |  | 55 / 57 | Lévitation |  | Archéodong |  |
| 437 | Archéodong | Acier/Psy |  | 65 / 67 | Lévitation | Archéomire |  |  |
| 438 | Manzaï | Roche |  | 46 / 47 | Fermeté |  | Simularbre (Gen 2) |  |
| 439 | Mime Jr. | Psy/Fée |  | 55 / 55 | Anti-Bruit |  | M. Mime (Gen 1), mr-mime-galar (Gen 0) |  |
| 440 | Ptiravi | Normal |  | 31 / 32 | Médic Nature |  | Leveinard (Gen 1) |  |
| 441 | Pijako | Normal/Vol |  | 40 / 43 | Regard Vif |  |  |  |
| 442 | Spiritomb | Spectre/Ténèbres |  | 53 / 54 | Pression |  |  |  |
| 443 | Griknot | Dragon/Sol |  | 48 / 49 | Voile Sable |  | Carmache |  |
| 444 | Carmache | Dragon/Sol |  | 52 / 53 | Voile Sable | Griknot | Carchacrok |  |
| 445 | Carchacrok | Dragon/Sol |  | 66 / 67 | Voile Sable | Carmache |  | garchomp-mega (mega), garchomp-mega-z (mega) |
| 446 | Goinfrex | Normal |  | 62 / 63 | Ramassage |  | Ronflex (Gen 1) |  |
| 447 | Riolu | Combat |  | 52 / 53 | Impassible |  | Lucario |  |
| 448 | Lucario | Combat/Acier |  | 88 / 90 | Impassible | Riolu |  | lucario-mega (mega), lucario-mega-z (mega) |
| 449 | Hippopotas | Sol |  | 41 / 42 | Sable Volant |  | Hippodocus |  |
| 450 | Hippodocus | Sol |  | 54 / 55 | Sable Volant | Hippopotas |  |  |
| 451 | Rapion | Poison/Insecte |  | 47 / 48 | Armurbaston |  | Drascore |  |
| 452 | Drascore | Poison/Ténèbres |  | 65 / 66 | Armurbaston | Rapion |  |  |
| 453 | Cradopaud | Poison/Combat |  | 61 / 62 | Anticipation |  | Coatox |  |
| 454 | Coatox | Poison/Combat |  | 83 / 85 | Anticipation | Cradopaud |  |  |
| 455 | Vortente | Plante |  | 48 / 51 | Lévitation |  |  |  |
| 456 | Écayon | Eau |  | 39 / 40 | Glissade |  | Luminéon |  |
| 457 | Luminéon | Eau |  | 44 / 45 | Glissade | Écayon |  |  |
| 458 | Babimanta | Eau/Vol |  | 40 / 40 | Glissade |  | Démanta (Gen 2) |  |
| 459 | Blizzi | Plante/Glace |  | 45 / 46 | Alerte Neige **(non codé)** |  | Blizzaroi |  |
| 460 | Blizzaroi | Plante/Glace |  | 70 / 73 | Alerte Neige **(non codé)** | Blizzi |  | abomasnow-mega (mega) |
| 461 | Dimoret | Ténèbres/Glace |  | 80 / 82 | Pression | Farfuret (Gen 2) |  |  |
| 462 | Magnézone | Électrik/Acier |  | 53 / 54 | Magnépiège | Magnéton (Gen 1) |  |  |
| 463 | Coudlangue | Normal |  | 68 / 68 | Tempo Perso | Excelangue (Gen 1) |  |  |
| 464 | Rhinastoc | Sol/Roche |  | 94 / 97 | Paratonnerre | Rhinoféros (Gen 1) |  |  |
| 465 | Bouldeneu | Plante |  | 54 / 55 | Chlorophylle | Saquedeneu (Gen 1) |  |  |
| 466 | Élekable | Électrik |  | 60 / 61 | Motorisé **(non codé)** | Élektek (Gen 1) |  |  |
| 467 | Maganon | Feu |  | 61 / 62 | Corps Ardent | Magmar (Gen 1) |  |  |
| 468 | Togekiss | Fée/Vol |  | 75 / 75 | Agitation | Togetic (Gen 2) |  |  |
| 469 | Yanmega | Insecte/Vol |  | 49 / 50 | Turbo | Yanma (Gen 2) |  |  |
| 470 | Phyllali | Plante |  | 64 / 65 | Feuille Garde | Évoli (Gen 1) |  |  |
| 471 | Givrali | Glace |  | 64 / 65 | Rideau Neige | Évoli (Gen 1) |  |  |
| 472 | Scorvol | Sol/Vol |  | 84 / 86 | Hyper Cutter | Scorplane (Gen 2) |  |  |
| 473 | Mammochon | Glace/Sol |  | 67 / 68 | Benêt | Cochignon (Gen 2) |  |  |
| 474 | Porygon-Z | Normal |  | 50 / 51 | Adaptabilité | Porygon2 (Gen 2) |  |  |
| 475 | Gallame | Psy/Combat |  | 113 / 116 | Impassible | Kirlia (Gen 3) |  | gallade-mega (mega) |
| 476 | Tarinorme | Roche/Acier |  | 61 / 62 | Fermeté | Tarinor (Gen 3) |  |  |
| 477 | Noctunoir | Spectre |  | 62 / 64 | Pression | Téraclope (Gen 3) |  |  |
| 478 | Momartik | Glace/Spectre |  | 71 / 74 | Rideau Neige | Stalgamin (Gen 3) |  | froslass-mega (mega) |
| 479 | Motisma | Électrik/Spectre |  | 42 / 42 | Lévitation |  |  | rotom-heat (other), rotom-wash (other), rotom-frost (other), rotom-fan (other), rotom-mow (other) |
| 480 | Créhelf | Psy |  | 74 / 76 | Lévitation |  |  |  |
| 481 | Créfollet | Psy |  | 73 / 75 | Lévitation |  |  |  |
| 482 | Créfadet | Psy |  | 75 / 78 | Lévitation |  |  |  |
| 483 | Dialga | Acier/Dragon |  | 63 / 65 | Pression |  |  | dialga-origin (other) |
| 484 | Palkia | Eau/Dragon |  | 68 / 70 | Pression |  |  | palkia-origin (other) |
| 485 | Heatran | Feu/Acier |  | 55 / 57 | Torche |  |  | heatran-mega (mega) |
| 486 | Regigigas | Normal |  | 48 / 51 | Début Calme **(non codé)** |  |  |  |
| 487 | Giratina | Spectre/Dragon |  | 57 / 58 | Pression |  |  | giratina-origin (other) |
| 488 | Cresselia | Psy |  | 54 / 57 | Lévitation |  |  |  |
| 489 | Phione | Eau |  | 40 / 42 | Hydratation |  |  |  |
| 490 | Manaphy | Eau |  | 55 / 57 | Hydratation |  |  |  |
| 491 | Darkrai | Ténèbres |  | 58 / 60 | Mauvais Rêve **(non codé)** |  |  | darkrai-mega (mega) |
| 492 | Shaymin | Plante |  | 45 / 47 | Médic Nature |  |  | shaymin-sky (other) |
| 493 | Arceus | Normal |  | 119 / 121 | Multi-Type **(non codé)** |  |  | arceus-bug (other), arceus-dark (other), arceus-dragon (other), arceus-electric (other), arceus-fairy (other), arceus-fighting (other), arceus-fire (other), arceus-flying (other), arceus-ghost (other), arceus-grass (other), arceus-ground (other), arceus-ice (other), arceus-poison (other), arceus-psychic (other), arceus-rock (other), arceus-steel (other), arceus-water (other) |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 83 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 24 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Tourmente (torment) | 7 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Force Mystique (mystical-power) | 3 | Psy | special | 70 | exprimable | comme Rayon Chargé | 100% chance to raise the user's Sp. Atk by 1. |
| Séduction (captivate) | 3 | Normal | status |  | nouvelle |  | Lowers the foe(s) Sp. Atk by 2 if opposite gender. |
| Ten-Danse (entrainment) | 3 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| Assistance (assist) | 2 | Normal | status |  | nouvelle |  | Uses a random move known by a team member. |
| Extravaillance (take-heart) | 2 | Psy | status |  | nouvelle |  | Cures user's status, raises Sp. Atk, Sp. Def by 1. |
| Saisie (snatch) | 2 | Ténèbres | status |  | nouvelle |  | User steals certain support moves to use itself. |
| Voile Aurore (aurora-veil) | 2 | Glace | status |  | nouvelle |  | For 5 turns, damage to allies halved. Snow only. |
| À la Queue (quash) | 1 | Ténèbres | status |  | nouvelle |  | Forces the target to move last this turn. |
| Appel Attaque (attack-order) | 1 | Insecte | physical | 90 | exprimable | comme Aéroblast | High critical hit ratio. |
| Appel Défense (defend-order) | 1 | Insecte | status |  | exprimable | comme Gonflette | Raises the user's Defense and Sp. Def by 1. |
| Babil (chatter) | 1 | Vol | special | 65 | exprimable | comme Plaquage | 100% chance to confuse the target. |
| Brume Capiteuse (aromatic-mist) | 1 | Fée | status |  | à adapter | allié (précédent : Coup d'Main sur un allié adjacent) | Raises an ally's Sp. Def by 1. |
| Camouflage (camouflage) | 1 | Normal | status |  | nouvelle |  | Changes user's type by terrain (default Normal). |
| Danse Lune (lunar-dance) | 1 | Psy | status |  | nouvelle |  | User faints. Next hurt Pkmn is cured, max HP/PP. |
| Essorage (wring-out) | 1 | Normal | special |  | exprimable | comme Pression Extrême | More power the more HP the target has left. |
| Fertilisation (rototiller) | 1 | Sol | status |  | nouvelle |  | Raises Atk/Sp. Atk of grounded Grass types by 1. |
| Fulmigraine (seed-flare) | 1 | Plante | special | 120 | exprimable | comme Éco-Sphère | 40% chance to lower the target's Sp. Def by 2. |
| Garde Florale (flower-shield) | 1 | Fée | status |  | nouvelle |  | Raises Defense by 1 of all active Grass types. |
| Hurle-Temps (roar-of-time) | 1 | Dragon | special | 150 | exprimable | comme Rafale Feu | User cannot move next turn. |
| Jugement (judgment) | 1 | Normal | special | 100 | nouvelle |  | Type varies based on the held Plate. |
| Lame Sainte (sacred-sword) | 1 | Combat | physical | 90 | exprimable | comme Dark Lariat | Ignores the target's stat stage changes. |
| Lévikinésie (telekinesis) | 1 | Psy | status |  | nouvelle |  | For 3 turns, target floats but moves can't miss it. |
| Marteau de Glace (ice-hammer) | 1 | Glace | physical | 100 | exprimable | comme Draco-Météore | Lowers the user's Speed by 1. |
| Phytomixeur (leaf-tornado) | 1 | Plante | special | 65 | exprimable | comme Éco-Sphère | 50% chance to lower the target's accuracy by 1. |
| Presse (crush-grip) | 1 | Normal | physical |  | exprimable | comme Pression Extrême | More power the more HP the target has left. |
| Prière Lunaire (lunar-blessing) | 1 | Psy | status |  | à adapter | allié (précédent : Coup d'Main sur un allié adjacent) | User and allies: healed 1/4 max HP, status cured. |
| Roc-Boulet (rock-wrecker) | 1 | Roche | physical | 150 | exprimable | comme Rafale Feu | User cannot move next turn. |
| Spatio-Rift (spacial-rend) | 1 | Dragon | special | 100 | exprimable | comme Aéroblast | High critical hit ratio. |
| Synchropeine (synchronoise) | 1 | Psy | special | 120 | nouvelle |  | Hits adjacent Pokemon sharing the user's type. |
| Tranch'Aqua (aqua-cutter) | 1 | Eau | physical | 70 | exprimable | comme Pince-Masse | High critical hit ratio. |
| Trou Noir (dark-void) | 1 | Ténèbres | status |  | nouvelle |  | Darkrai: Causes the foe(s) to fall asleep. |
| Vortex Magma (magma-storm) | 1 | Feu | special | 100 | exprimable | comme Danse Flammes | Traps and damages the target for 4-5 turns. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 24 | mécanique à concevoir |
| Tourmente (torment) | 7 | mécanique à concevoir |
| Séduction (captivate) | 3 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Ten-Danse (entrainment) | 3 | mécanique à concevoir |
| Assistance (assist) | 2 | mécanique à concevoir |
| Extravaillance (take-heart) | 2 | mécanique à concevoir |
| Saisie (snatch) | 2 | mécanique à concevoir ; priorité +4 |
| Voile Aurore (aurora-veil) | 2 | mécanique à concevoir ; cible : côté allié |
| À la Queue (quash) | 1 | mécanique à concevoir |
| Appel Attaque (attack-order) | 1 | cible autre que celle du jumeau (normal, jumeau any) |
| Babil (chatter) | 1 | son ; longue portée ; cible autre que celle du jumeau (any, jumeau normal) |
| Brume Capiteuse (aromatic-mist) | 1 | allié (précédent : Coup d'Main sur un allié adjacent) ; cible : un allié adjacent |
| Camouflage (camouflage) | 1 | mécanique à concevoir |
| Danse Lune (lunar-dance) | 1 | mécanique à concevoir |
| Fertilisation (rototiller) | 1 | mécanique à concevoir ; cible : tout le terrain ; longue portée |
| Garde Florale (flower-shield) | 1 | mécanique à concevoir ; cible : tout le terrain ; longue portée |
| Hurle-Temps (roar-of-time) | 1 | recharge |
| Jugement (judgment) | 1 | mécanique à concevoir |
| Lame Sainte (sacred-sword) | 1 | tranchant |
| Lévikinésie (telekinesis) | 1 | mécanique à concevoir |
| Prière Lunaire (lunar-blessing) | 1 | allié (précédent : Coup d'Main sur un allié adjacent) ; cible : les alliés |
| Roc-Boulet (rock-wrecker) | 1 | projectile ; recharge |
| Spatio-Rift (spacial-rend) | 1 | cible autre que celle du jumeau (normal, jumeau any) |
| Synchropeine (synchronoise) | 1 | mécanique à concevoir ; cible : tous les adjacents |
| Tranch'Aqua (aqua-cutter) | 1 | tranchant |
| Trou Noir (dark-void) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Alerte Neige (snow-warning) | exprimable (comme Sable Volant) | Blizzi, Blizzaroi |  | Summons hail that lasts indefinitely upon entering battle. |
| Début Calme (slow-start) | nouveau | Regigigas |  | Halves Attack and Speed for five turns upon entering battle. |
| Don Floral (flower-gift) | nouveau | Ceriflor |  | Increases friendly Pokémon's Attack and Special Defense to 1.5× during strong sunlight. |
| Mauvais Rêve (bad-dreams) | nouveau | Darkrai |  | Damages sleeping opponents for 1/8 their max HP after each turn. |
| Motorisé (motor-drive) | exprimable (comme Herbivore) | Élekable |  | Absorbs electric moves, raising Speed one stage. |
| Multi-Type (multitype) | nouveau | Arceus |  | Changes arceus's type and form to match its held Plate. |
| Ignifugé (heatproof) | nouveau |  | Archéomire, Archéodong | Halves damage from fire moves and burns. |
| Maladresse (klutz) | nouveau |  | Laporeille, Lockpin | Prevents the Pokémon from using its held item in battle. |
| Rage Brûlure (flare-boost) | nouveau |  | Baudrive, Grodrive | Increases Special Attack to 1.5× when burned. |
| Incisif (sharpness) | nouveau |  | Gallame | Powers up slicing moves. |

### Objets tenus non codés (datés Gen 4 dans la référence)

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Baie Chérim (custap-berry) | utile en combat |  | Held: Consumed at 1/4 max HP when using a move to go first. |
| Baie Jaboca (jaboca-berry) | utile en combat |  | Held: Consumed to deal 1/8 attacker’s max HP when holder is struck by a physical attack. |
| Baie Micle (micle-berry) | utile en combat |  | Held: Consumed at 1/4 max HP to boost accuracy of next move by 20%. (Gen IV: Perfect accuracy) |
| Baie Pommo (rowap-berry) | utile en combat |  | Held: Consumed to deal 1/8 attacker’s max HP when holder is struck by a special attack. |
| Balle Fer (iron-ball) | utile en combat |  | Held: Holder’s Speed is halved. Negates all Ground-type immunities, and makes Flying-types take neutral damage from Ground-type moves. Arena Trap. Spikes, and Toxic Spikes affect the holder. |
| Encens Bizarre (odd-incense) | utile en combat |  | Held: Psychic-Type moves from holder do 20% more damage. Breeding: Mr. Mime begets a Mime Jr. Egg. |
| Encens Fleur (rose-incense) | utile en combat |  | Held: Grass-Type moves from holder do 20% more damage. Breeding: Roselia or Roserade beget a Budew Egg. |
| Encens Plein (full-incense) | utile en combat |  | Held: Holder moves last in its priority bracket. Breeding: Snorlax begets a Munchlax Egg. |
| Encens Roc (rock-incense) | utile en combat |  | Held: Rock-Type moves from holder do 20% more damage. Breeding: Sudowoodo begets a Bonsly Egg. |
| Encens Vague (wave-incense) | utile en combat |  | Held: Water-Type moves from holder do 20% more damage. Breeding: Mantine begets a Mantyke Egg. |
| Herbe Pouvoir (power-herb) | utile en combat |  | Held: Both turns of a two-turn charge move happen at once. Consumed upon use. |
| Nœud Destin (destiny-knot) | utile en combat |  | Held: Infatuates opposing Pokémon when holder is inflicted with infatuation. |
| Orbe Adamant (adamant-orb) | utile en combat | Dialga | Boosts the damage from Dialga’s Dragon-type and Steel-type moves by 20%. |
| Orbe Perlé (lustrous-orb) | utile en combat | Palkia | Boosts the damage from Palkia’s Dragon-type and Water-type moves by 20%. |
| Orbe Platiné (griseous-orb) | utile en combat | Giratina | Boosts the damage from Giratina’s Dragon-type and Ghost-type moves by 20%, and transforms it into Origin Forme. |
| Piquants (sticky-barb) | utile en combat |  | Held: Holder takes 1/8 (12.5%) its max HP at the end of each turn. When the holder is hit by a contact move, the attacking Pokémon takes 1/8 its max HP in damage and receive the item if not holding one. |
| Plaque Ciel (sky-plate) | utile en combat | Arceus | Held: Flying-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Flying. |
| Plaque Draco (draco-plate) | utile en combat | Arceus | Held: Dragon-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Dragon. |
| Plaque Esprit (mind-plate) | utile en combat | Arceus | Held: Psychic-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Psychic. |
| Plaque Fantôme (spooky-plate) | utile en combat | Arceus | Held: Ghost-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Ghost. |
| Plaque Fer (iron-plate) | utile en combat | Arceus | Held: Steel-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Steel. |
| Plaque Flamme (flame-plate) | utile en combat | Arceus | Held: Fire-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Fire. |
| Plaque Glace (icicle-plate) | utile en combat | Arceus | Held: Ice-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Ice. |
| Plaque Herbe (meadow-plate) | utile en combat | Arceus | Held: Grass-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Grass. |
| Plaque Hydro (splash-plate) | utile en combat | Arceus | Held: Water-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Water. |
| Plaque Insecte (insect-plate) | utile en combat | Arceus | Held: Bug-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Bug. |
| Plaque Ombre (dread-plate) | utile en combat | Arceus | Held: Dark-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Dark. |
| Plaque Poing (fist-plate) | utile en combat | Arceus | Held: Fighting-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Fighting. |
| Plaque Roc (stone-plate) | utile en combat | Arceus | Held: Rock-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Rock. |
| Plaque Terre (earth-plate) | utile en combat | Arceus | Held: Ground-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Ground. |
| Plaque Toxicité (toxic-plate) | utile en combat | Arceus | Held: Poison-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Poison. |
| Plaque Volt (zap-plate) | utile en combat | Arceus | Held: Electric-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Electric. |
| Ralentiqueue (lagging-tail) | utile en combat |  | Held: Holder moves last in its priority bracket. |
| Bandeau Pouvoir (power-band) | sans effet en combat |  | Held: Holder gains 4 Special Defense effort values, but has halved Speed in battle. |
| Ceinture Pouvoir (power-belt) | sans effet en combat |  | Held: Holder gains 4 Defense effort values, but has halved Speed in battle. |
| Chaîne Pouvoir (power-anklet) | sans effet en combat |  | Held: Holder gains 4 Speed effort values, but has halved Speed in battle. |
| Encens Veine (luck-incense) | sans effet en combat |  | Held: Doubles the money earned from a battle. Does not stack with Amulet Coin. Breeding: Chansey and Blissey beget a Happiny Egg. |
| Lentille Pouvoir (power-lens) | sans effet en combat |  | Held: Holder gains 4 Special Attack effort values, but has halved Speed in battle. |
| Poids Pouvoir (power-weight) | sans effet en combat |  | Held: Holder gains 4 HP effort values, but has halved Speed in battle. |
| Poignet Pouvoir (power-bracer) | sans effet en combat |  | Held: Holder gains 4 Attack effort values, but has halved Speed in battle. |

### Évolutions croisées avec les générations précédentes

- Rosélia (Gen 3) → Roserade
- Capumain (Gen 2) → Capidextre
- Feuforêve (Gen 2) → Magirêve
- Cornèbre (Gen 2) → Corboss
- Farfuret (Gen 2) → Dimoret
- Magnéton (Gen 1) → Magnézone
- Excelangue (Gen 1) → Coudlangue
- Rhinoféros (Gen 1) → Rhinastoc
- Saquedeneu (Gen 1) → Bouldeneu
- Élektek (Gen 1) → Élekable
- Magmar (Gen 1) → Maganon
- Togetic (Gen 2) → Togekiss
- Yanma (Gen 2) → Yanmega
- Évoli (Gen 1) → Phyllali
- Évoli (Gen 1) → Givrali
- Scorplane (Gen 2) → Scorvol
- Cochignon (Gen 2) → Mammochon
- Porygon2 (Gen 2) → Porygon-Z
- Kirlia (Gen 3) → Gallame
- Tarinor (Gen 3) → Tarinorme
- Téraclope (Gen 3) → Noctunoir
- Stalgamin (Gen 3) → Momartik
- Rozbouton → Rosélia (Gen 3) (pré-évolution d'une espèce existante)
- Cheniti → wormadam-sandy (Gen 0) (pré-évolution d'une espèce existante)
- Cheniti → wormadam-trash (Gen 0) (pré-évolution d'une espèce existante)
- Korillon → Éoko (Gen 3) (pré-évolution d'une espèce existante)
- Manzaï → Simularbre (Gen 2) (pré-évolution d'une espèce existante)
- Mime Jr. → M. Mime (Gen 1) (pré-évolution d'une espèce existante)
- Mime Jr. → mr-mime-galar (Gen 0) (pré-évolution d'une espèce existante)
- Ptiravi → Leveinard (Gen 1) (pré-évolution d'une espèce existante)
- Goinfrex → Ronflex (Gen 1) (pré-évolution d'une espèce existante)
- Babimanta → Démanta (Gen 2) (pré-évolution d'une espèce existante)

Espèces du roster qui cessent d'être « dernière évolution » : Rosélia, Capumain, Feuforêve, Cornèbre, Farfuret, Magnéton, Excelangue, Rhinoféros, Saquedeneu, Élektek, Magmar, Togetic, Yanma, Évoli, Scorplane, Cochignon, Porygon2, Kirlia, Tarinor, Téraclope, Stalgamin. `final-evolution-stage.ts` suit sans édition ; les tirages graine des tests changent.

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 107 ; extraits dans `assets-src/sprites/pokemon` : 0 / 107.
- Sonde PMDCollab : 107 / 107 présentes ; absentes : aucune.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : aucune.
- Sans K.O. (Faint) : 74 / 107, état normal du pipeline.
- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : Cheniselle (wormadam-sandy, wormadam-trash), Ceriflor (cherrim-sunshine), Motisma (rotom-heat, rotom-wash, rotom-frost, rotom-fan, rotom-mow), Dialga (dialga-origin), Palkia (palkia-origin), Giratina (giratina-origin), Shaymin (shaymin-sky), Arceus (arceus-bug, arceus-dark, arceus-dragon, arceus-electric, arceus-fairy, arceus-fighting, arceus-fire, arceus-flying, arceus-ghost, arceus-grass, arceus-ground, arceus-ice, arceus-poison, arceus-psychic, arceus-rock, arceus-steel, arceus-water).

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 100 espèces |
| B | Talents de base manquants : Alerte Neige, Début Calme, Don Floral, Mauvais Rêve, Motorisé, Multi-Type | 6 talents, 7 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 15 capacités |
| C2 | Capacités nouvelles ou à adapter | 19 capacités (17 nouvelle, 2 à adapter) |
| D | Talents des autres emplacements | 4 talents (4 nouveau) |
| E | Cas particuliers : espèces sous le seuil, formes à part | 0 espèces, 8 à formes |
| F | Objets tenus utiles en combat | 33 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Étouraptor, Lockpin, Carchacrok, Lucario, Blizzaroi, Gallame, Momartik, Heatran, Darkrai.

Hors périmètre, non comptés : Téra Explosion (83 esp.).

## Décidé avec l'humain (par analogie avec le plan 257, 2026-12-08)

1. Ordre : A, B, C1, puis D et F, un commit WIP local par lot. C2 et E attendent Michaël.
2. Formes à part : forme de base seule. Motisma, Cheniselle, Ceriflor (forme Soleil), Shaymin (forme Ciel),
   Giratina, Dialga et Palkia (formes Originelles) et Arceus (formes par Plaque) reportées au lot E.
3. `sprites.bin` autour de 125 Mo accepté pour la nuit (même consigne que la 3G).

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **Don Floral** (Ceriflor) : bonus pour le porteur et ses alliés à 2 cases ou moins, appliqué sur les
   dégâts (×1,5 en physique, ÷1,5 subi en spécial) et non sur les stats, sans forme Soleil (lot E). Garder ?
   Défaut : oui, même résultat sauf pour les capacités qui lisent une autre stat.
2. **Début Calme** (Regigigas) : 5 tours du porteur, pas 5 tours de combat. Garder ? Défaut : oui, le tour
   de combat n'existe pas sur la grille (CT) ; le réveil est annoncé dans le journal.
3. **Mauvais Rêve** (Darkrai) : à la fin du tour de Darkrai, sur les ennemis endormis à 2 cases ou moins.
   Garder, sachant qu'il sert peu sans Trou Noir (C2) ? Défaut : oui.
4. **Multi-Type et Plaques** (Arceus) : Arceus reste Normal ; les 16 Plaques donnent ×1,2 sur leur type
   seulement, sans changer le type ni Jugement (C2, E). Orbe Platiné : ×1,2 pour Giratina, sans forme
   Originelle. Garder ? Défaut : oui, jusqu'aux formes.
5. **Alerte Neige** : neige (règle 9G, pas la grêle) pendant 5 tours. Garder ? Défaut : oui.
6. **Ignifugé** : ×0,5 sur les dégâts Feu subis (canon : attaque divisée par deux, même résultat), brûlure
   à 1/32. Garder ? Défaut : oui.
7. **Portées du lot C1** : Appel Attaque et Spatio-Rift à 2 cases, Babil à 3, Roc-Boulet en projectile à 4,
   Vortex Magma à 3, Lame Sainte et Tranch'Aqua en coup de lame. Garder ? Défaut : oui.
8. **Presse et Essorage** : 120 à PV pleins, au prorata des PV restants (Showdown). Garder ? Défaut : oui.
9. **Poids** : `sprites.bin` passe de 96,0 à 117,8 Mo (+21,8 Mo pour 107 espèces). Accepter ? Défaut : oui,
   le plan 266 retire environ un tiers du JSON.
10. **Encens Plein et Ralentiqueue** : « agit en dernier » devient un gain de CT ×0,8 (miroir de Frein) ;
    Balle Fer : CT ×0,5 et porteur au sol. Garder ? Défaut : oui.
    Revue de code : Balle Fer passe par la garde de la Gravité, si bien que son porteur ne peut plus lancer
    Vol, Rebond ni Pied Voltige (Showdown les permet). Les laisser utilisables ? Défaut : oui, à corriger
    au prochain passage (ligne au registre différé).
11. **Baie Chérim** : sans priorité, un porteur qui finit son tour à 1/4 de PV ou moins paie moitié moins
    de CT pour ce tour, puis la baie est mangée. Garder ? Défaut : oui.
12. **Baie Micle** : précision ×1,2 (règle 5G+) jusqu'à la fin du prochain tour du porteur. Garder ?
    Défaut : oui.
13. **Piquants** : 1/8 des PV à la fin du tour du porteur, passent à un attaquant au contact sans objet ;
    **Nœud Destin** renvoie l'attirance à sa source. Garder ? Défaut : oui.
14. **Test anti-traînage** (graine 1) : le combat 6v6 finit désormais en match nul à 150 actions ; le test
    exige une fin de combat sous 1000 actions au lieu d'un vainqueur. Accepter ? Défaut : oui, c'est ce
    qu'il mesure.

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées). Port
du worktree : 5248. Les talents d'un autre emplacement (lot D) ne se voient qu'en sandbox (`playerAbility`,
`dummyAbility`) : le chargeur ne donne que le talent de base.

### État de la recette (2026-12-09, à reprendre)

- Scénario 1 (sprites de Sinnoh) : validé.
- Scénario 2 (Début Calme) : validé après correctif. Le malus était invisible sur la fiche ; badge
  « Début Calme Nt » ajouté (commit `wip: 4G badge Début Calme`). Question 2 : oui, 5 tours du porteur.
- Scénarios 3 (Mauvais Rêve), 4 (Presse), 5 (Baie Chérim) : validés le 2026-12-10, questions 3, 8, 11 : oui.
- Questions 1, 4, 5, 6 : oui, avec ajouts (section « Formes » ci-dessous). Alerte Neige : la Roche Glace
  prolonge déjà à 8 tours. Ignifugé : même convention qu'Isograisse (×0,5 sur les dégâts = attaque ÷2).
- Questions 7, 9, 10, 12, 13, 14 : oui (10 bis : Balle Fer et Vol/Rebond/Pied Voltige corrigés au prochain
  passage, registre différé).
- Formes validées en sandbox (Ceriflor, Arceus + Plaque, Giratina + Orbe verrouillé). Jugement : une cible
  à 1-4 cases ; l'effet de rayon du ciel attend la personnalisation des effets (registre différé).
- Recette 4G close le 2026-12-10.

### Formes (décidé le 2026-12-10)

Deux familles, les Méga-Évolutions viendront plus tard (forme temporaire avec stats et animation).

1. Forme fixée au début du combat : une table de `packages/data` associe espèce + objet tenu à une forme
   (`giratina` + Orbe Platiné → `giratina-origin` ; `arceus` + Plaque → `arceus-<type>`, Plaque Pixie →
   Fée). Au placement, l'instance prend la définition de la forme (stats, types, talent, sprite) ; le
   constructeur d'équipe montre l'espèce de base. Jugement prend le type de la forme.
2. Forme visuelle en combat : champ de forme sur l'instance + événement `FormChanged`, sprite = forme.
   Ceriflor Forme Solaire au soleil ; Morphéo migré sur ce mécanisme ; reprise de partie comprise.
3. Objet verrouillé (règle officielle) : Plaque d'Arceus et Orbe Platiné de Giratina non retirables.
   Sabotage touche sans retirer ni bonus ; Larcin, Implore, Tour de Magie, Passe-Passe échouent.
- Pile : 4G rebasée sur main da952cb1 ; les 5G à 9G restent à rebaser sur la 4G après sa recette.
- État (2026-12-10) : codé, à recetter. Table `HELD_ITEM_FORMS` (`packages/data/src/playable/held-item-forms.ts`) ; Jugement en zone 3×3 visée à 2 à 4 cases (cadre de Bombe Beurk), type de la Plaque tenue, Normal sans ; Plaque Pixie ajoutée ; 19 sprites de forme ajoutés (`sprites.bin` +4,8 Mo).

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites de Sinnoh : Simiabraz contre Pingoléon, attente, marche et attaques animées.
   `pnpm dev:sandbox '{"pokemon":"infernape","moves":["flamethrower","close-combat"],"dummyPokemon":"empoleon"}'`
2. Début Calme (question 2) : Regigigas lent et faible pendant 5 de ses tours, puis « Début Calme » au journal.
   `pnpm dev:sandbox '{"pokemon":"regigigas","moves":["crush-grip","body-slam"],"dummyPokemon":"dummy"}'`
3. Mauvais Rêve (question 3) : le mannequin endormi perd 1/8 de ses PV à la fin du tour de Darkrai.
   `pnpm dev:sandbox '{"pokemon":"darkrai","moves":["dark-pulse"],"dummyPokemon":"dummy","dummyStatus":"asleep"}'`
4. Presse (question 8) : sur un mannequin à 25 % de PV, le prévisionnel montre une Presse faible.
   `pnpm dev:sandbox '{"pokemon":"regigigas","moves":["crush-grip"],"dummyPokemon":"dummy","dummyHp":25}'`
5. Baie Chérim (question 11) : Simiabraz à 20 % finit son tour et revient plus vite dans la timeline.
   `pnpm dev:sandbox '{"pokemon":"infernape","moves":["close-combat"],"heldItem":"custap-berry","hp":20,"dummyPokemon":"dummy"}'`

### Lot A (100 espèces)

- A1. `pnpm dev`, constructeur d'équipe : les espèces de Sinnoh apparaissent (Tortipouss, Ouisticram,
  Tiplouf, Lucario, Carchacrok), portrait et nom FR ; Magnézone, Togekiss, Phyllali et Givrali prolongent
  leurs lignées ; Goinfrex et Ptiravi précèdent Ronflex et Leveinard.
- A2. Combat Sinnoh : `pnpm dev:sandbox '{"pokemon":"infernape","moves":["flamethrower","close-combat"],"dummyPokemon":"empoleon"}'`
- A3. Gros sprites : `pnpm dev:sandbox '{"pokemon":"garchomp","moves":["earthquake","dragon-claw"],"dummyPokemon":"giratina"}'`

### Lot B (6 talents, 7 espèces)

- B1. Alerte Neige : la neige tombe dès le début (HUD « Neige », 5 tours).
  `pnpm dev:sandbox '{"pokemon":"abomasnow","moves":["blizzard","wood-hammer"],"dummyPokemon":"dummy"}'`
- B2. Motorisé : Tonnerre sur Élekable → aucun dégât, sa Vitesse monte.
  `pnpm dev:sandbox '{"pokemon":"jolteon","moves":["thunderbolt","tackle"],"dummyPokemon":"electivire"}'`
- B3. Mauvais Rêve : Darkrai à côté d'un mannequin endormi ; à la fin du tour de Darkrai, le mannequin perd
  1/8 de ses PV.
  `pnpm dev:sandbox '{"pokemon":"darkrai","moves":["dark-pulse"],"dummyPokemon":"dummy","dummyStatus":"asleep"}'`
- B4. Don Floral : au soleil, Ceriflor frappe plus fort en physique (comparer le prévisionnel avec et sans
  Zénith).
  `pnpm dev:sandbox '{"pokemon":"cherrim","moves":["sunny-day","seed-bomb"],"dummyPokemon":"dummy"}'`
- B5. Début Calme : Regigigas lent et faible les 5 premiers tours, puis « Début Calme » dans le journal et
  dégâts normaux.
  `pnpm dev:sandbox '{"pokemon":"regigigas","moves":["crush-grip","body-slam"],"dummyPokemon":"dummy"}'`
- B6. Multi-Type : Arceus jouable, type Normal, rien d'autre.
  `pnpm dev:sandbox '{"pokemon":"arceus","moves":["extreme-speed","earthquake"],"dummyPokemon":"dummy"}'`

### Lot C1 (15 capacités)

- C1-1. Force Mystique : rayon de 3 cases, +1 Atq. Spé. à chaque coup.
  `pnpm dev:sandbox '{"pokemon":"mesprit","moves":["mystical-power"],"dummyPokemon":"dummy"}'`
- C1-2. Appel Attaque (2 cases, critiques fréquents) et Appel Défense (+1 Déf, +1 Déf. Spé.).
  `pnpm dev:sandbox '{"pokemon":"vespiquen","moves":["attack-order","defend-order"],"dummyPokemon":"dummy"}'`
- C1-3. Babil : 3 cases, confusion à chaque coup.
  `pnpm dev:sandbox '{"pokemon":"chatot","moves":["chatter"],"dummyPokemon":"dummy"}'`
- C1-4. Essorage et Phytomixeur : Essorage frappe fort à PV pleins, plus faiblement ensuite ; Phytomixeur
  baisse parfois la Précision.
  `pnpm dev:sandbox '{"pokemon":"carnivine","moves":["wring-out","leaf-tornado"],"dummyPokemon":"dummy"}'`
- C1-5. Presse : même courbe qu'Essorage, au contact.
  `pnpm dev:sandbox '{"pokemon":"regigigas","moves":["crush-grip"],"dummyPokemon":"dummy","dummyHp":25}'`
- C1-6. Fulmigraine : 4 cases, baisse parfois la Déf. Spé. de 2.
  `pnpm dev:sandbox '{"pokemon":"shaymin","moves":["seed-flare"],"dummyPokemon":"dummy"}'`
- C1-7. Hurle-Temps (ligne de 5) et Spatio-Rift (2 cases) : recharge après Hurle-Temps.
  `pnpm dev:sandbox '{"pokemon":"dialga","moves":["roar-of-time","spacial-rend"],"dummyPokemon":"dummy"}'`
- C1-8. Roc-Boulet : projectile à 4 cases, recharge ensuite.
  `pnpm dev:sandbox '{"pokemon":"rampardos","moves":["rock-wrecker"],"dummyPokemon":"dummy"}'`
- C1-9. Lame Sainte et Tranch'Aqua : coups de lame ; Lame Sainte ignore la Défense montée du mannequin.
  `pnpm dev:sandbox '{"pokemon":"gallade","moves":["sacred-sword","aqua-cutter"],"dummyPokemon":"dummy","dummyStatStages":{"defense":2}}'`
- C1-10. Marteau de Glace : la Vitesse de Blizzaroi baisse après le coup.
  `pnpm dev:sandbox '{"pokemon":"abomasnow","moves":["ice-hammer"],"dummyPokemon":"dummy"}'`
- C1-11. Vortex Magma : 3 cases, piège et brûle 1/8 par tour.
  `pnpm dev:sandbox '{"pokemon":"heatran","moves":["magma-storm"],"dummyPokemon":"dummy"}'`

### Lot D (4 talents, en sandbox)

- D1. Ignifugé : Lance-Flammes sur Archéodong fait moitié moins (comparer avec Métalosse).
  `pnpm dev:sandbox '{"pokemon":"infernape","moves":["flamethrower"],"dummyPokemon":"bronzong","dummyAbility":"heatproof"}'`
- D2. Maladresse : Lockpin tient un Orbe Vie, ne prend aucun recul et ne gagne aucun bonus.
  `pnpm dev:sandbox '{"pokemon":"lopunny","moves":["return"],"playerAbility":"klutz","heldItem":"life-orb","dummyPokemon":"dummy"}'`
- D3. Rage Brûlure : Grodrive brûlé, Ball'Ombre plus forte.
  `pnpm dev:sandbox '{"pokemon":"drifblim","moves":["shadow-ball"],"playerAbility":"flare-boost","status":"burned","dummyPokemon":"dummy"}'`
- D4. Incisif : Gallame, Lame Sainte ×1,5.
  `pnpm dev:sandbox '{"pokemon":"gallade","moves":["sacred-sword","close-combat"],"playerAbility":"sharpness","dummyPokemon":"dummy"}'`

### Lot F (33 objets, en sandbox par `heldItem` ou `dummyHeldItem`)

- F1. Plaque : Lucario avec Plaque Poing, Close Combat plus fort (comparer le prévisionnel sans objet).
  `pnpm dev:sandbox '{"pokemon":"lucario","moves":["close-combat"],"heldItem":"fist-plate","dummyPokemon":"dummy"}'`
- F2. Orbe Adamant : Dialga, Draco-Choc ×1,2.
  `pnpm dev:sandbox '{"pokemon":"dialga","moves":["dragon-pulse","flash-cannon"],"heldItem":"adamant-orb","dummyPokemon":"dummy"}'`
- F3. Baie Jaboca : Carchacrok frappe au contact le mannequin qui la tient, perd 1/8 de ses PV, la baie
  disparaît.
  `pnpm dev:sandbox '{"pokemon":"garchomp","moves":["dragon-claw"],"dummyPokemon":"dummy","dummyHeldItem":"jaboca-berry"}'`
- F4. Balle Fer : un mannequin Étouraptor qui la tient est touché par Séisme.
  `pnpm dev:sandbox '{"pokemon":"garchomp","moves":["earthquake"],"dummyPokemon":"staraptor","dummyHeldItem":"iron-ball"}'`
- F5. Herbe Pouvoir : Lance-Soleil part sans tour de charge, une seule fois.
  `pnpm dev:sandbox '{"pokemon":"torterra","moves":["solar-beam"],"heldItem":"power-herb","dummyPokemon":"dummy"}'`
- F6. Piquants : à la fin de son tour, le porteur perd 1/8 de ses PV ; frappé au contact par le mannequin, les
  Piquants changent de main.
  `pnpm dev:sandbox '{"pokemon":"bastiodon","moves":["iron-head"],"heldItem":"sticky-barb","dummyPokemon":"dummy"}'`
- F7. Baie Chérim : porteur à 20 % de ses PV, il finit son tour et revient plus vite (timeline), baie mangée.
  `pnpm dev:sandbox '{"pokemon":"infernape","moves":["close-combat"],"heldItem":"custap-berry","hp":20,"dummyPokemon":"dummy"}'`

## Critères de fin (par lot)

- A : l'inventaire donne « Déjà au roster » = 100 et 0 nom manquant ; `/ci-gate fast` vert.
- B : « Talent de base non codé : 0 espèces » et « Déjà au roster » = 107.
- C1, D, F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et sort de l'inventaire.
- Fin de la 4G (hors C2 et E) : `/ci-gate full` vert.

## Fait

- Lot A : 100 espèces de Sinnoh (`playable-pokemon.ts`, sprites extraits et empaquetés, noms FR/EN/ES).
- Lot B : Alerte Neige, Motorisé, Mauvais Rêve, Don Floral (`flower-gift-system.ts`), Début Calme
  (`slowStartTurns`, `abilityTurnCounter`), Multi-Type (marqueur) ; 7 espèces ajoutées.
  Test `plan-260-talents.integration.test.ts` (14 tests).
- Lot C1 : 15 capacités en fin de `tactical.ts` ; `DynamicPowerSpec.maxPower` ; 15 fichiers
  `core/src/battle/moves/<id>.test.ts` (51 tests).
- Lot D : Ignifugé (`halvesBurnDamage`), Maladresse (`isHeldItemSuppressed`), Rage Brûlure, Incisif.
  Test `plan-260-lot-d.integration.test.ts` (8 tests).
- `/ci-gate fast` vert après A à D (6083 tests unitaires).
- Lot F : 33 objets (4 encens, 16 Plaques, 3 Orbes, Baies Jaboca, Pommo, Chérim, Micle, Balle Fer, Encens
  Plein, Ralentiqueue, Herbe Pouvoir, Nœud Destin, Piquants) ; noyau : `destiny-knot.ts`, Herbe Pouvoir et
  Baie Chérim dans `BattleEngine`, `micleBoost`, Balle Fer dans `isEffectivelyGrounded` ; icônes extraites.
  Test `plan-260-lot-f.integration.test.ts` (86 tests). `/ci-gate fast` vert après F.
- `/ci-gate full` vert en fin de 4G (6083 unitaires, 755 intégration, 23 scénarios, 675 e2e).
