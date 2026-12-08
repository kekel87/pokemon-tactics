# Plan 262 : 6e génération (Kalos, n° 650 à 721) dans le mode Combat

**Statut** : in-progress (lots A, B, C1, D, F ; C2 et E en attente de Michaël)

**Ouvert le** : 2026-12-08, en autonomie, à la suite du plan 261 (5G), à la demande de Michaël relayée par
l'orchestrateur.
**Bloque la release ?** : non.
**Routine** : skill `/generation 6` ; inventaire `pnpm generation:inventory 6 --sprites`. Worktree `generation-6`
créé depuis la branche `generation-5` (port 5243). Cette fois un commit WIP et un `/ci-gate fast` par lot.

## Ce que tu verras à l'écran

- Dans le sélecteur, les espèces de Kalos (Marisson, Feunnec, Grenousse, Amphinobi, Dedenne, Exagide, Xerneas,
  Yveltal…) : portrait, nom FR, types ; jouables en combat avec leur jeu de capacités et leur talent de base.
- Les espèces sans sprite PMDCollab restent absentes (voir « À valider »).

## Inventaire (`pnpm generation:inventory 6`, 2026-12-08)

Référence : `packages/data/reference/pokemon.json`, 72 espèces de Gen 6 (n° 650 à 721). Roster actuel : 635 entrées, générations 1, 2, 3, 4, 5. Codés : 586 capacités, 170 talents, 178 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 6 | 72 (37 sans pré-évolution, 35 évolutions, 6 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 72 (de 6 à 93) |
| Sous le seuil de 4 | 0 |
| Talent de base non codé | 20 espèces, 13 talents |
| Jouables sans code neuf (lot A) | 52 |
| Capacités des learnsets non codées | 30 : 1 hors périmètre, 22 nouvelle, 4 exprimable, 3 à adapter |
| Talents non codés (tous emplacements) | 20 : 20 nouveau |
| Objets tenus non codés datés Gen 6 dans la référence | 4 (4 utiles en combat) ; 28 méga-gemmes hors périmètre |
| Espèces avec formes à part | 13 (hors méga) ; 12 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 650 | Marisson | Plante |  | 56 / 57 | Engrais |  | Boguérisse |  |
| 651 | Boguérisse | Plante |  | 62 / 63 | Engrais | Marisson | Blindépique |  |
| 652 | Blindépique | Plante/Combat |  | 93 / 96 | Engrais | Boguérisse |  | chesnaught-mega (mega) |
| 653 | Feunnec | Feu |  | 45 / 46 | Brasier |  | Roussil |  |
| 654 | Roussil | Feu |  | 50 / 51 | Brasier | Feunnec | Goupelin |  |
| 655 | Goupelin | Feu/Psy |  | 79 / 80 | Brasier | Roussil |  | delphox-mega (mega) |
| 656 | Grenousse | Eau |  | 47 / 48 | Torrent |  | Croâporal |  |
| 657 | Croâporal | Eau |  | 51 / 52 | Torrent | Grenousse | Amphinobi |  |
| 658 | Amphinobi | Eau/Ténèbres |  | 72 / 74 | Torrent | Croâporal |  | greninja-bond (other), greninja-ash (other), greninja-mega (mega) |
| 659 | Sapereau | Normal |  | 42 / 43 | Ramassage |  | Excavarenne |  |
| 660 | Excavarenne | Normal/Sol |  | 63 / 64 | Ramassage | Sapereau |  |  |
| 661 | Passerouge | Normal/Vol |  | 37 / 38 | Cœur de Coq |  | Braisillon |  |
| 662 | Braisillon | Feu/Vol |  | 43 / 44 | Corps Ardent | Passerouge | Flambusard |  |
| 663 | Flambusard | Feu/Vol |  | 55 / 56 | Corps Ardent | Braisillon |  |  |
| 664 | Lépidonille | Insecte |  | 6 / 7 | Écran Poudre |  | Pérégrain |  |
| 665 | Pérégrain | Insecte |  | 9 / 10 | Mue | Lépidonille | Prismillon, vivillon-fancy (Gen 0) |  |
| 666 | Prismillon | Insecte/Vol |  | 45 / 46 | Écran Poudre | Pérégrain |  | vivillon-fancy (other), vivillon-pokeball (other) |
| 667 | Hélionceau | Feu/Normal |  | 46 / 47 | Rivalité |  | Némélios |  |
| 668 | Némélios | Feu/Normal |  | 56 / 59 | Rivalité | Hélionceau |  | pyroar-mega (mega) |
| 669 | Flabébé | Fée |  | 42 / 43 | Flora-Voile **(non codé)** |  | Floette |  |
| 670 | Floette | Fée |  | 45 / 46 | Flora-Voile **(non codé)** | Flabébé | Florges | floette-eternal (other), floette-mega (mega) |
| 671 | Florges | Fée |  | 54 / 55 | Flora-Voile **(non codé)** | Floette |  |  |
| 672 | Cabriolaine | Plante |  | 47 / 48 | Herbivore |  | Chevroum |  |
| 673 | Chevroum | Plante |  | 59 / 61 | Herbivore | Cabriolaine |  |  |
| 674 | Pandespiègle | Combat |  | 55 / 58 | Poing de Fer |  | Pandarbare |  |
| 675 | Pandarbare | Combat/Ténèbres |  | 85 / 89 | Poing de Fer | Pandespiègle |  |  |
| 676 | Couafarel | Normal |  | 40 / 40 | Toison Épaisse **(non codé)** |  |  |  |
| 677 | Psystigri | Psy |  | 40 / 41 | Regard Vif |  | Mistigrix, meowstic-f (Gen 0) |  |
| 678 | Mistigrix | Psy |  | 64 / 66 | Regard Vif | Psystigri |  | meowstic-f (other), meowstic-m-mega (mega), meowstic-f-mega (mega) |
| 679 | Monorpale | Acier/Spectre |  | 36 / 38 | Annule Garde |  | Dimoclès |  |
| 680 | Dimoclès | Acier/Spectre |  | 36 / 38 | Annule Garde | Monorpale | Exagide |  |
| 681 | Exagide | Acier/Spectre |  | 48 / 51 | Déclic Tactique **(non codé)** | Dimoclès |  | aegislash-blade (other) |
| 682 | Fluvetin | Fée |  | 38 / 38 | Cœur Soin |  | Cocotine |  |
| 683 | Cocotine | Fée |  | 50 / 51 | Cœur Soin | Fluvetin |  |  |
| 684 | Sucroquin | Fée |  | 38 / 38 | Gluco-Voile **(non codé)** |  | Cupcanaille |  |
| 685 | Cupcanaille | Fée |  | 46 / 46 | Gluco-Voile **(non codé)** | Sucroquin |  |  |
| 686 | Sepiatop | Ténèbres/Psy |  | 53 / 55 | Contestation |  | Sepiatroce |  |
| 687 | Sepiatroce | Ténèbres/Psy |  | 71 / 74 | Contestation | Sepiatop |  | malamar-mega (mega) |
| 688 | Opermine | Roche/Eau |  | 58 / 59 | Griffe Dure **(non codé)** |  | Golgopathe |  |
| 689 | Golgopathe | Roche/Eau |  | 78 / 79 | Griffe Dure **(non codé)** | Opermine |  | barbaracle-mega (mega) |
| 690 | Venalgue | Poison/Eau |  | 47 / 48 | Point Poison |  | Kravarech |  |
| 691 | Kravarech | Poison/Dragon |  | 59 / 60 | Point Poison | Venalgue |  | dragalge-mega (mega) |
| 692 | Flingouste | Eau |  | 43 / 44 | Méga Blaster **(non codé)** |  | Gamblast |  |
| 693 | Gamblast | Eau |  | 56 / 58 | Méga Blaster **(non codé)** | Flingouste |  |  |
| 694 | Galvaran | Électrik/Normal |  | 42 / 43 | Peau Sèche |  | Iguolta |  |
| 695 | Iguolta | Électrik/Normal |  | 65 / 67 | Peau Sèche | Galvaran |  |  |
| 696 | Ptyranidur | Roche/Dragon |  | 57 / 57 | Prognathe **(non codé)** |  | Rexillius |  |
| 697 | Rexillius | Roche/Dragon |  | 67 / 67 | Prognathe **(non codé)** | Ptyranidur |  |  |
| 698 | Amagara | Roche/Glace |  | 50 / 50 | Peau Gelée **(non codé)** |  | Dragmara |  |
| 699 | Dragmara | Roche/Glace |  | 61 / 62 | Peau Gelée **(non codé)** | Amagara |  |  |
| 700 | Nymphali | Fée |  | 61 / 62 | Joli Sourire | Évoli (Gen 1) |  |  |
| 701 | Brutalibré | Combat/Vol |  | 71 / 74 | Échauffement |  |  | hawlucha-mega (mega) |
| 702 | Dedenne | Électrik/Fée |  | 49 / 50 | Bajoues **(non codé)** |  |  |  |
| 703 | Strassie | Roche/Fée |  | 52 / 53 | Corps Sain |  |  |  |
| 704 | Mucuscule | Dragon |  | 29 / 30 | Herbivore |  | Colimucus, sliggoo-hisui (Gen 0) |  |
| 705 | Colimucus | Dragon |  | 35 / 36 | Herbivore | Mucuscule | Muplodocus | sliggoo-hisui (regional) |
| 706 | Muplodocus | Dragon |  | 70 / 71 | Herbivore | Colimucus |  | goodra-hisui (regional) |
| 707 | Trousselin | Acier/Fée |  | 42 / 44 | Farceur |  |  |  |
| 708 | Brocélôme | Spectre/Plante |  | 52 / 55 | Médic Nature |  | Desséliande |  |
| 709 | Desséliande | Spectre/Plante |  | 75 / 78 | Médic Nature | Brocélôme |  |  |
| 710 | Pitrouille | Spectre/Plante |  | 47 / 48 | Ramassage |  | Banshitrouye | pumpkaboo-small (other), pumpkaboo-large (other), pumpkaboo-super (other) |
| 711 | Banshitrouye | Spectre/Plante |  | 61 / 62 | Ramassage | Pitrouille |  | gourgeist-small (other), gourgeist-large (other), gourgeist-super (other) |
| 712 | Grelaçon | Glace |  | 33 / 34 | Tempo Perso |  | Séracrawl, avalugg-hisui (Gen 0) |  |
| 713 | Séracrawl | Glace |  | 52 / 54 | Tempo Perso | Grelaçon |  | avalugg-hisui (regional) |
| 714 | Sonistrelle | Vol/Dragon |  | 48 / 49 | Fouille |  | Bruyverne |  |
| 715 | Bruyverne | Vol/Dragon |  | 71 / 72 | Fouille | Sonistrelle |  |  |
| 716 | Xerneas | Fée |  | 52 / 53 | Aura Féérique **(non codé)** |  |  | xerneas-neutral (other) |
| 717 | Yveltal | Ténèbres/Vol |  | 45 / 47 | Aura Ténébreuse **(non codé)** |  |  |  |
| 718 | Zygarde | Dragon/Sol |  | 48 / 53 | Aura Inversée **(non codé)** |  |  | zygarde-10 (other), zygarde-complete (other), zygarde-mega (mega) |
| 719 | Diancie | Roche/Fée |  | 60 / 62 | Corps Sain |  |  | diancie-mega (mega) |
| 720 | Hoopa | Psy/Spectre |  | 62 / 65 | Magicien **(non codé)** |  |  | hoopa-unbound (other) |
| 721 | Volcanion | Feu/Eau |  | 63 / 65 | Absorbe-Eau |  |  |  |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 44 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 15 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Ten-Danse (entrainment) | 6 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| Allègement (autotomize) | 3 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2; user loses 100 kg. |
| Astuce Force (power-trick) | 3 | Psy | status |  | nouvelle |  | Switches user's Attack and Defense stats. |
| Dernier Mot (parting-shot) | 2 | Ténèbres | status |  | nouvelle |  | Lowers target's Atk, Sp. Atk by 1. User switches. |
| Électrisation (electrify) | 2 | Électrik | status |  | nouvelle |  | Changes the target's move to Electric this turn. |
| Halloween (trick-or-treat) | 2 | Spectre | status |  | nouvelle |  | Adds Ghost to the target's type(s). |
| Maléfice Sylvain (forests-curse) | 2 | Plante | status |  | nouvelle |  | Adds Grass to the target's type(s). |
| Tapotige (branch-poke) | 2 | Plante | physical | 40 | exprimable | comme Feuillage | No additional effect. |
| Tourmente (torment) | 2 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Voile Aurore (aurora-veil) | 2 | Glace | status |  | nouvelle |  | For 5 turns, damage to allies halved. Snow only. |
| À la Queue (quash) | 1 | Ténèbres | status |  | nouvelle |  | Forces the target to move last this turn. |
| Bouclier Royal (kings-shield) | 1 | Acier | status |  | nouvelle |  | Protects from damaging attacks. Contact: -1 Atk. |
| Brume Capiteuse (aromatic-mist) | 1 | Fée | status |  | à adapter | allié (précédent : Coup d'Main sur un allié adjacent) | Raises an ally's Sp. Def by 1. |
| Flying Press (flying-press) | 1 | Combat | physical | 100 | nouvelle |  | Combines Flying in its type effectiveness. |
| Force Chtonienne (lands-wrath) | 1 | Sol | physical | 90 | exprimable | comme Lame Pangéenne | No additional effect. Hits adjacent foes. |
| Furie Dimension (hyperspace-fury) | 1 | Ténèbres | physical | 100 | nouvelle |  | Hoopa-U: Lowers user's Def by 1; breaks protect. |
| Géo-Contrôle (geomancy) | 1 | Fée | status |  | nouvelle |  | Charges, then raises SpA, SpD, Spe by 2 turn 2. |
| Jet de Vapeur (steam-eruption) | 1 | Eau | special | 110 | exprimable | comme Ébullition | 30% chance to burn the target. Thaws target. |
| Mort’Ailes (oblivion-wing) | 1 | Vol | special | 80 | exprimable | comme Vole-Vie | User recovers 75% of the damage dealt. |
| Myria-Flèches (thousand-arrows) | 1 | Sol | physical | 90 | nouvelle |  | Grounds adjacent foes. First hit neutral on Flying. |
| Myria-Vagues (thousand-waves) | 1 | Sol | physical | 90 | à adapter | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) | Hits adjacent foes. Prevents them from switching. |
| Orage Adamantin (diamond-storm) | 1 | Roche | physical | 100 | nouvelle |  | 50% chance to raise user's Defense by 2. |
| Pico-Défense (spiky-shield) | 1 | Plante | status |  | nouvelle |  | Protects from moves. Contact: loses 1/8 max HP. |
| Queulonage (shed-tail) | 1 | Normal | status |  | nouvelle |  | User takes 1/2 its max HP to pass a substitute. |
| Sanction Suprême (core-enforcer) | 1 | Dragon | special | 100 | nouvelle |  | Nullifies the foe(s) Ability if the foe(s) move first. |
| Sheauriken (water-shuriken) | 1 | Eau | special | 15 | nouvelle |  | Usually goes first. Hits 2-5 times in one turn. |
| TrouDimensionnel (hyperspace-hole) | 1 | Psy | special | 80 | nouvelle |  | Breaks the target's protection for this turn. |
| Verrou Enchanté (fairy-lock) | 1 | Fée | status |  | à adapter | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) | Prevents all Pokemon from switching next turn. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 15 | mécanique à concevoir |
| Ten-Danse (entrainment) | 6 | mécanique à concevoir |
| Allègement (autotomize) | 3 | mécanique à concevoir |
| Astuce Force (power-trick) | 3 | mécanique à concevoir |
| Dernier Mot (parting-shot) | 2 | mécanique à concevoir ; son |
| Électrisation (electrify) | 2 | mécanique à concevoir |
| Halloween (trick-or-treat) | 2 | mécanique à concevoir |
| Maléfice Sylvain (forests-curse) | 2 | mécanique à concevoir |
| Tourmente (torment) | 2 | mécanique à concevoir |
| Voile Aurore (aurora-veil) | 2 | mécanique à concevoir ; cible : côté allié |
| À la Queue (quash) | 1 | mécanique à concevoir |
| Bouclier Royal (kings-shield) | 1 | mécanique à concevoir ; priorité +4 |
| Brume Capiteuse (aromatic-mist) | 1 | allié (précédent : Coup d'Main sur un allié adjacent) ; cible : un allié adjacent |
| Flying Press (flying-press) | 1 | mécanique à concevoir ; longue portée |
| Force Chtonienne (lands-wrath) | 1 | cible : tous les adversaires adjacents |
| Furie Dimension (hyperspace-fury) | 1 | mécanique à concevoir |
| Géo-Contrôle (geomancy) | 1 | mécanique à concevoir ; 2 tours |
| Mort’Ailes (oblivion-wing) | 1 | longue portée ; cible autre que celle du jumeau (any, jumeau normal) |
| Myria-Flèches (thousand-arrows) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Myria-Vagues (thousand-waves) | 1 | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) ; cible : tous les adversaires adjacents |
| Orage Adamantin (diamond-storm) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Pico-Défense (spiky-shield) | 1 | mécanique à concevoir ; priorité +4 |
| Queulonage (shed-tail) | 1 | mécanique à concevoir |
| Sanction Suprême (core-enforcer) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Sheauriken (water-shuriken) | 1 | mécanique à concevoir ; coups multiples ; priorité +1 |
| TrouDimensionnel (hyperspace-hole) | 1 | mécanique à concevoir |
| Verrou Enchanté (fairy-lock) | 1 | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) ; cible : tout le terrain |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Flora-Voile (flower-veil) | nouveau | Flabébé, Floette, Florges |  | Protects friendly grass Pokémon from having their stats lowered by other Pokémon. |
| Gluco-Voile (sweet-veil) | nouveau | Sucroquin, Cupcanaille |  | Prevents friendly Pokémon from sleeping. |
| Griffe Dure (tough-claws) | nouveau | Opermine, Golgopathe |  | Strengthens moves that make contact to 1.33× their power. |
| Méga Blaster (mega-launcher) | nouveau | Flingouste, Gamblast |  | Strengthens aura and pulse moves to 1.5× their power. |
| Peau Gelée (refrigerate) | nouveau | Amagara, Dragmara |  | Turns the bearer's normal moves into ice moves and strengthens them to 1.3× their power. |
| Prognathe (strong-jaw) | nouveau | Ptyranidur, Rexillius |  | Strengthens biting moves to 1.5× their power. |
| Magicien (magician) | nouveau | Hoopa | Feunnec, Roussil, Goupelin, Trousselin | Steals the target's held item when the bearer uses a damaging move. |
| Bajoues (cheek-pouch) | nouveau | Dedenne | Sapereau, Excavarenne | Restores HP upon eating a Berry, in addition to the Berry's effect. |
| Aura Féérique (fairy-aura) | nouveau | Xerneas |  | Strengthens fairy moves to 1.33× their power for all friendly and opposing Pokémon. |
| Aura Inversée (aura-break) | nouveau | Zygarde |  | Makes dark aura and fairy aura weaken moves of their respective types. |
| Aura Ténébreuse (dark-aura) | nouveau | Yveltal |  | Strengthens dark moves to 1.33× their power for all friendly and opposing Pokémon. |
| Déclic Tactique (stance-change) | nouveau | Exagide |  | Changes aegislash to Blade Forme before using a damaging move, or Shield Forme before using kings shield. |
| Toison Épaisse (fur-coat) | nouveau | Couafarel |  | Halves damage from physical attacks. |
| Ailes Bourrasque (gale-wings) | nouveau |  | Passerouge, Braisillon, Flambusard | Raises flying moves' priority by one stage. |
| Pare-Balles (bulletproof) | nouveau |  | Marisson, Boguérisse, Blindépique | Protects against bullet, ball, and bomb-based moves. |
| Poisseux (gooey) | nouveau |  | Mucuscule, Colimucus, Muplodocus | Lowers attacking Pokémon's Speed by one stage on contact. |
| Symbiose (symbiosis) | nouveau |  | Flabébé, Floette, Florges | Passes the bearer's held item to an ally when the ally uses up its item. |
| Aroma-Voile (aroma-veil) | nouveau |  | Fluvetin, Cocotine | Protects allies against moves that affect their mental state. |
| Toison Herbue (grass-pelt) | nouveau |  | Cabriolaine, Chevroum | Boosts Defense while grassy terrain is in effect. |
| Peau Féérique (pixilate) | nouveau |  | Nymphali | Turns the bearer's normal moves into fairy moves and strengthens them to 1.3× their power. |

### Objets tenus non codés (datés Gen 6 dans la référence)

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Baie Éka (kee-berry) | utile en combat |  | Held: When the holder is hit by a physical move, increases its Defense by one stage. |
| Baie Rangma (maranga-berry) | utile en combat |  | Held: When the holder is hit by a special move, increases its Special Defense by one stage. |
| Joyau Fée (fairy-gem) | utile en combat |  | Held: When the holder uses a damaging Fairy move, the move has 1.5× power and this item is consumed. |
| Plaque Pixie (pixie-plate) | utile en combat | Arceus | Held: Fairy-Type moves from holder do 20% more damage. Changes Arceus’s and Judgment’s type to Fairy. |

### Évolutions croisées avec les générations précédentes

- Évoli (Gen 1) → Nymphali
- Pérégrain → vivillon-fancy (Gen 0) (pré-évolution d'une espèce existante)
- Psystigri → meowstic-f (Gen 0) (pré-évolution d'une espèce existante)
- Mucuscule → sliggoo-hisui (Gen 0) (pré-évolution d'une espèce existante)
- Grelaçon → avalugg-hisui (Gen 0) (pré-évolution d'une espèce existante)

Espèces du roster qui cessent d'être « dernière évolution » : Évoli. `final-evolution-stage.ts` suit sans édition ; les tirages graine des tests changent.

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 72 ; extraits dans `assets-src/sprites/pokemon` : 0 / 72.
- Sonde PMDCollab : 71 / 72 présentes ; absentes : Némélios.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : Cocotine (Walk, Attack, Hurt, Sleep, Faint).
- Sans K.O. (Faint) : 56 / 71, état normal du pipeline.
- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : Amphinobi (greninja-bond, greninja-ash), Prismillon (vivillon-fancy, vivillon-pokeball), Floette (floette-eternal), Mistigrix (meowstic-f), Exagide (aegislash-blade), Colimucus (sliggoo-hisui), Muplodocus (goodra-hisui), Pitrouille (pumpkaboo-small, pumpkaboo-large, pumpkaboo-super), Banshitrouye (gourgeist-small, gourgeist-large, gourgeist-super), Séracrawl (avalugg-hisui), Xerneas (xerneas-neutral), Zygarde (zygarde-10, zygarde-complete), Hoopa (hoopa-unbound).

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 52 espèces |
| B | Talents de base manquants : Flora-Voile, Gluco-Voile, Griffe Dure, Méga Blaster, Peau Gelée, Prognathe, Magicien, Bajoues, Aura Féérique, Aura Inversée, Aura Ténébreuse, Déclic Tactique, Toison Épaisse | 13 talents, 20 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 4 capacités |
| C2 | Capacités nouvelles ou à adapter | 25 capacités (22 nouvelle, 3 à adapter) |
| D | Talents des autres emplacements | 7 talents (7 nouveau) |
| E | Cas particuliers : espèces sous le seuil, formes à part | 0 espèces, 13 à formes |
| F | Objets tenus utiles en combat | 4 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Blindépique, Goupelin, Amphinobi, Némélios, Floette, Mistigrix, Sepiatroce, Golgopathe, Kravarech, Brutalibré, Zygarde, Diancie.

Hors périmètre, non comptés : Téra Explosion (44 esp.) ; 28 méga-gemmes.

## Décidé avec l'humain (par analogie avec les plans 257, 260 et 261, 2026-12-08)

1. Ordre : A, B, C1, puis D et F, un commit WIP local et un `/ci-gate fast` par lot. C2 et E attendent Michaël.
2. Formes à part : forme de base seule (les formes de Hisui sont hors plan).
3. Taille de `sprites.bin` notée à chaque lot.

## Taille de sprites.bin

| Étape | Taille |
|---|---|
| Départ (fin de la 5G) | 149,9 Mo |
| Lots A et B (71 espèces) | 166,2 Mo (+16,3 Mo) |
| Lot C1 | 166,2 Mo (inchangé) |
| Lot D | 166,2 Mo (inchangé) |
| Lot F (icônes dans `item-icons.png`, empaquetées dès le lot A) | 166,2 Mo (inchangé) |

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **Némélios**, sans sprite PMDCollab : le laisser hors du jeu jusqu'à sa publication ? Défaut : oui,
   Hélionceau reste jouable.
2. **Auras** (Xerneas, Yveltal, Zygarde) : sur tout le terrain comme le canon (×4/3, alliés comme
   adversaires ; Aura Inversée les passe à ×3/4). Garder plutôt qu'un rayon comme les autres auras ?
   Défaut : oui, ce sont des légendaires qui pèsent sur tout le combat.
3. **Voiles** (Flora-Voile, Gluco-Voile, Aroma-Voile) : le porteur et ses alliés à 2 cases ou moins,
   traversés par Brise Moule. Garder ? Défaut : oui, même rayon que Garde Amie et Victorieux.
4. **Bajoues** : le soin d'un tiers des PV s'ajoute à la fin de l'action où la baie est mangée. Garder ?
   Défaut : oui, seul l'ordre du journal change.
5. **Ailes Bourrasque** : la priorité +1 devient un coût CT ×0,75 sur les capacités Vol à PV pleins, comme
   Farceur ; une capacité Vol avec recul (Rapace) perd le bonus si le recul arrive avant la facturation.
   Garder ? Défaut : oui.
6. **Peau Gelée, Peau Féérique** : capacités Normal converties, ×1,2 (règle 7G+). Garder ? Défaut : oui.
7. **Déclic Tactique et Symbiose** : sans effet pour l'instant (forme Assaut au lot E, don d'objet non
   modélisé). Garder ainsi ? Défaut : oui.
8. **Toison Herbue** : sur une case de Champ Herbu, sans exiger que le porteur touche le sol. Garder ?
   Défaut : oui, le terrain est posé case par case.
9. **Portées du lot C1** : Tapotige au contact, Force Chtonienne en cône de 3, Jet de Vapeur à 3 cases,
   Mort'Ailes à 4 cases avec drain des 3/4. Garder ? Défaut : oui.
10. **Flora-Voile et statuts** (revue de code) : le talent ne protège ses alliés Plante que des baisses de
    stats ; Showdown les protège aussi des statuts (sauf Bâillement). Ajouter la protection des statuts ?
    Défaut : oui, au prochain passage (ligne au registre différé).

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées). Port
du worktree : 5243. Les talents d'un autre emplacement (lot D) se testent en sandbox (`playerAbility`,
`dummyAbility`).

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites de Kalos : Amphinobi contre Blindépique, attente, marche et attaques animées.
   `pnpm dev:sandbox '{"pokemon":"greninja","moves":["surf","dark-pulse"],"dummyPokemon":"chesnaught"}'`
2. Auras (question 2) : Pouvoir Lunaire de Xerneas à ×4/3, ramené à ×3/4 par Aura Inversée de Zygarde en face.
   `pnpm dev:sandbox '{"pokemon":"xerneas","moves":["moonblast"],"dummyPokemon":"zygarde"}'`
3. Ailes Bourrasque (question 5) : à PV pleins, Flambusard rejoue plus vite après Rapace (frise).
   `pnpm dev:sandbox '{"pokemon":"talonflame","moves":["brave-bird","flare-blitz"],"playerAbility":"gale-wings","dummyPokemon":"dummy"}'`
4. Bajoues (question 4) : Dedenne à 40 % mange la Baie Oran du mannequin avec Piqûre et récupère un tiers de PV en plus.
   `pnpm dev:sandbox '{"pokemon":"dedenne","moves":["bug-bite"],"hp":40,"dummyPokemon":"dummy","dummyHeldItem":"oran-berry"}'`
5. Gluco-Voile (question 3) : Spore de Chapignon sur Cupcanaille échoue (journal).
   `pnpm dev:sandbox '{"pokemon":"breloom","moves":["spore"],"dummyPokemon":"slurpuff"}'`

### Lot A (71 espèces)

- A1. `pnpm dev`, constructeur d'équipe : les espèces de Kalos apparaissent (Marisson, Feunnec, Grenousse,
  Amphinobi, Dedenne, Exagide, Xerneas, Yveltal), portrait et nom FR ; Némélios est absent, Hélionceau
  présent.
- A2. Combat Kalos : `pnpm dev:sandbox '{"pokemon":"greninja","moves":["surf","dark-pulse"],"dummyPokemon":"chesnaught"}'`

### Lot B (13 talents)

- B1. Méga Blaster : Pinchapeau, Vibraqua frappe ×1,5. `pnpm dev:sandbox '{"pokemon":"clawitzer","moves":["water-pulse","dark-pulse"],"dummyPokemon":"dummy"}'`
- B2. Prognathe : Rexillius, Mâchouille ×1,5. `pnpm dev:sandbox '{"pokemon":"tyrantrum","moves":["crunch","rock-slide"],"dummyPokemon":"dummy"}'`
- B3. Griffe Dure : Golgopathe, capacités de contact ×1,3. `pnpm dev:sandbox '{"pokemon":"barbaracle","moves":["cross-chop","stone-edge"],"dummyPokemon":"dummy"}'`
- B4. Peau Gelée : Amagara, Charge devient Glace (couleur et efficacité). `pnpm dev:sandbox '{"pokemon":"amaura","moves":["take-down","ice-beam"],"dummyPokemon":"dummy"}'`
- B5. Toison Épaisse : Couafarel encaisse deux fois moins de coups physiques. `pnpm dev:sandbox '{"pokemon":"tyrantrum","moves":["crunch"],"dummyPokemon":"furfrou"}'`
- B6. Bajoues : Dedenne à 40 PV mange la Baie Oran du mannequin avec Piqûre et récupère un tiers de ses PV en plus. `pnpm dev:sandbox '{"pokemon":"dedenne","moves":["bug-bite"],"hp":40,"dummyPokemon":"dummy","dummyHeldItem":"oran-berry"}'`
- B7. Magicien : Hoopa vole les Restes du mannequin en le frappant. `pnpm dev:sandbox '{"pokemon":"hoopa","moves":["psychic","shadow-ball"],"dummyPokemon":"dummy","dummyHeldItem":"leftovers"}'`
- B8. Aura Féérique : Xerneas, Pouvoir Lunaire ×4/3 ; Aura Inversée de Zygarde en face le passe à ×3/4. `pnpm dev:sandbox '{"pokemon":"xerneas","moves":["moonblast"],"dummyPokemon":"zygarde"}'`
- B9. Aura Ténébreuse : Yveltal, Vibrobscur ×4/3. `pnpm dev:sandbox '{"pokemon":"yveltal","moves":["dark-pulse","oblivion-wing"],"dummyPokemon":"dummy"}'`
- B10. Gluco-Voile : Spore sur Cupcanaille échoue (journal). `pnpm dev:sandbox '{"pokemon":"breloom","moves":["spore"],"dummyPokemon":"slurpuff"}'`
- B11. Flora-Voile : Florges jouable ; l'effet (un allié Plante à 2 cases ou moins ne subit pas de baisse de stat) demande un combat d'équipe, pas la sandbox.
- B12. Déclic Tactique : Exagide jouable, reste en forme Parade. `pnpm dev:sandbox '{"pokemon":"aegislash","moves":["shadow-claw","iron-head"],"dummyPokemon":"dummy"}'`

### Lot C1 (4 capacités)

- C1-1. Mort'Ailes : 4 cases, Yveltal récupère les 3/4 des dégâts. `pnpm dev:sandbox '{"pokemon":"yveltal","moves":["oblivion-wing"],"hp":50,"dummyPokemon":"dummy"}'`
- C1-2. Force Chtonienne : cône de 3. `pnpm dev:sandbox '{"pokemon":"zygarde","moves":["lands-wrath"],"dummyPokemon":"dummy"}'`
- C1-3. Tapotige : contact. `pnpm dev:sandbox '{"pokemon":"trevenant","moves":["branch-poke"],"dummyPokemon":"dummy"}'`
- C1-4. Jet de Vapeur : 3 cases, brûle parfois. `pnpm dev:sandbox '{"pokemon":"volcanion","moves":["steam-eruption"],"dummyPokemon":"dummy"}'`

### Lot D (7 talents, en sandbox)

- D1. Ailes Bourrasque : PV pleins, Flambusard rejoue plus vite après une capacité Vol (frise). `pnpm dev:sandbox '{"pokemon":"talonflame","moves":["brave-bird","flare-blitz"],"playerAbility":"gale-wings","dummyPokemon":"dummy"}'`
- D2. Pare-Balles : Ball'Ombre sans effet sur un Blindépique. `pnpm dev:sandbox '{"pokemon":"gengar","moves":["shadow-ball","sludge-bomb"],"dummyPokemon":"chesnaught","dummyAbility":"bulletproof"}'`
- D3. Poisseux : frapper Muplodocus au contact baisse la Vitesse. `pnpm dev:sandbox '{"pokemon":"barbaracle","moves":["cross-chop"],"dummyPokemon":"goodra","dummyAbility":"gooey"}'`
- D4. Peau Féérique : Nymphali, Météores devient Fée. `pnpm dev:sandbox '{"pokemon":"sylveon","moves":["swift","moonblast"],"playerAbility":"pixilate","dummyPokemon":"dummy"}'`
- D5. Aroma-Voile : Provoc échoue sur Cocotine. `pnpm dev:sandbox '{"pokemon":"klefki","moves":["taunt"],"dummyPokemon":"aromatisse","dummyAbility":"aroma-veil"}'`
- D6. Toison Herbue : Chevroum sur Champ Herbu encaisse moins de coups physiques. `pnpm dev:sandbox '{"pokemon":"gogoat","moves":["grassy-terrain","horn-leech"],"playerAbility":"grass-pelt","dummyPokemon":"dummy"}'`

### Lot F (4 objets, en sandbox par `heldItem`)

- F1. Joyau Fée : première capacité Fée ×1,3, puis consommé. `pnpm dev:sandbox '{"pokemon":"sylveon","moves":["moonblast","draining-kiss"],"heldItem":"fairy-gem","dummyPokemon":"dummy"}'`
- F2. Plaque Pixie : capacités Fée ×1,2, reste tenue. `pnpm dev:sandbox '{"pokemon":"sylveon","moves":["moonblast"],"heldItem":"pixie-plate","dummyPokemon":"dummy"}'`
- F3. Baie Éka : le mannequin frappé physiquement gagne +1 Déf. `pnpm dev:sandbox '{"pokemon":"tyrantrum","moves":["crunch"],"dummyPokemon":"dummy","dummyHeldItem":"kee-berry"}'`
- F4. Baie Rangma : frappé par une capacité spéciale, +1 Déf. Spé. `pnpm dev:sandbox '{"pokemon":"clawitzer","moves":["water-pulse"],"dummyPokemon":"dummy","dummyHeldItem":"maranga-berry"}'`

## Critères de fin (par lot)

- A : l'inventaire donne « Déjà au roster » = espèces du lot A avec sprite, 0 nom manquant ; `/ci-gate fast` vert.
- B : « Talent de base non codé : 0 espèces » (hors espèces sans sprite).
- C1, D, F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et sort de l'inventaire.
- Fin de la 6G (hors C2 et E) : `/ci-gate full` vert.

## Fait

- Lots A et B : 71 espèces de Kalos (Némélios sans sprite), noms FR/EN/ES. Talents : Griffe Dure, Méga
  Blaster, Prognathe, Toison Épaisse, Peau Gelée, Magicien, Bajoues, les trois auras, Flora-Voile,
  Gluco-Voile, Déclic Tactique (marqueur). Test `plan-262-talents.integration.test.ts` (18).
- Lot C1 : Tapotige, Force Chtonienne, Jet de Vapeur, Mort'Ailes en fin de `tactical.ts` ; 4 fichiers `core/src/battle/moves/<id>.test.ts` (12 tests).
- Lot D : Ailes Bourrasque, Pare-Balles, Poisseux, Peau Féérique, Aroma-Voile, Toison Herbue, Symbiose
  (marqueur). Test `plan-262-lot-d.integration.test.ts` (9).
- Lot F : Joyau Fée, Plaque Pixie, Baie Éka, Baie Rangma (fabrique `categoryReactionBerry`). Test
  `plan-262-lot-f.integration.test.ts` (6). Leurs icônes sont entrées dans le paquet dès le lot A
  (`pack-sprites` exige les icônes de tous les objets de l'énumération).
- Un commit WIP et un `/ci-gate fast` vert par lot (A et B ensemble, leurs espèces dépendant des talents).
- `/ci-gate full` vert en fin de 6G (6148 unitaires, 822 intégration, 23 scénarios, 675 e2e).
