# Plan 264 : 8e génération (Galar, n° 810 à 905) dans le mode Combat

**Statut** : in-progress (lots A, B, C1, D, F ; C2 et E en attente de Michaël)

**Ouvert le** : 2026-12-09, en autonomie, à la suite du plan 263 (7G), à la demande de Michaël relayée par
l'orchestrateur.
**Bloque la release ?** : non.
**Routine** : skill `/generation 8` ; inventaire `pnpm generation:inventory 8 --sprites`. Worktree `generation-8`
créé depuis la branche `generation-7` (port 5207). Un commit WIP et un `/ci-gate fast` par lot.
**Hors périmètre** (consigne de l'orchestrateur) : formes régionales de Galar des espèces anciennes.

## Ce que tu verras à l'écran

- Dans le sélecteur, les espèces de Galar (Ouistempo, Flambino, Larméléon, Corvaillus, Lanssorien, Zacian,
  Zamazenta, Shifours…) : portrait, nom FR, types ; jouables en combat avec leur jeu de capacités et leur
  talent de base.
- Les espèces sans sprite PMDCollab restent absentes (voir « À valider »).

## Inventaire (`pnpm generation:inventory 8`, 2026-12-09)

Référence : `packages/data/reference/pokemon.json`, 96 espèces de Gen 8 (n° 810 à 905). Roster actuel : 788 entrées, générations 1, 2, 3, 4, 5, 6, 7. Codés : 599 capacités, 224 talents, 183 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 8 | 96 (48 sans pré-évolution, 48 évolutions, 12 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 94 (de 1 à 91) |
| Sous le seuil de 4 | 2 : Larvadar (1), Verpom (3) |
| Talent de base non codé | 24 espèces, 18 talents |
| Jouables sans code neuf (lot A) | 71 |
| Capacités des learnsets non codées | 44 : 1 hors périmètre, 26 nouvelle, 3 à adapter, 14 exprimable |
| Talents non codés (tous emplacements) | 26 : 25 nouveau, 1 switch, à adapter |
| Objets tenus non codés datés Gen 8 dans la référence | 7 (7 utiles en combat) |
| Espèces avec formes à part | 15 (hors méga) ; 1 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 810 | Ouistempo | Plante |  | 42 / 43 | Engrais |  | Badabouin |  |
| 811 | Badabouin | Plante |  | 45 / 46 | Engrais | Ouistempo | Gorythmic |  |
| 812 | Gorythmic | Plante |  | 76 / 78 | Engrais | Badabouin |  |  |
| 813 | Flambino | Feu |  | 42 / 43 | Brasier |  | Lapyro |  |
| 814 | Lapyro | Feu |  | 46 / 47 | Brasier | Flambino | Pyrobut |  |
| 815 | Pyrobut | Feu |  | 70 / 73 | Brasier | Lapyro |  |  |
| 816 | Larméléon | Eau |  | 31 / 32 | Torrent |  | Arrozard |  |
| 817 | Arrozard | Eau |  | 33 / 34 | Torrent | Larméléon | Lézargus |  |
| 818 | Lézargus | Eau |  | 67 / 69 | Torrent | Arrozard |  |  |
| 819 | Rongourmand | Normal |  | 32 / 34 | Bajoues |  | Rongrigou |  |
| 820 | Rongrigou | Normal |  | 49 / 51 | Bajoues | Rongourmand |  |  |
| 821 | Minisange | Vol |  | 32 / 33 | Regard Vif |  | Bleuseille |  |
| 822 | Bleuseille | Vol |  | 34 / 35 | Regard Vif | Minisange | Corvaillus |  |
| 823 | Corvaillus | Vol/Acier |  | 60 / 62 | Pression | Bleuseille |  |  |
| 824 | Larvadar | Insecte |  | 1 / 1 | Essaim |  | Coléodôme |  |
| 825 | Coléodôme | Insecte/Psy |  | 39 / 40 | Essaim | Larvadar | Astronelle |  |
| 826 | Astronelle | Insecte/Psy |  | 51 / 53 | Essaim | Coléodôme |  |  |
| 827 | Goupilou | Ténèbres |  | 31 / 31 | Fuite |  | Roublenard |  |
| 828 | Roublenard | Ténèbres |  | 52 / 54 | Fuite | Goupilou |  |  |
| 829 | Tournicoton | Plante |  | 32 / 32 | Effilochage **(non codé)** |  | Blancoton |  |
| 830 | Blancoton | Plante |  | 38 / 38 | Effilochage **(non codé)** | Tournicoton |  |  |
| 831 | Moumouton | Normal |  | 26 / 27 | Boule de Poils |  | Moumouflon |  |
| 832 | Moumouflon | Normal |  | 37 / 38 | Boule de Poils | Moumouton |  |  |
| 833 | Khélocrok | Eau |  | 30 / 32 | Prognathe |  | Torgamord |  |
| 834 | Torgamord | Eau/Roche |  | 59 / 61 | Prognathe | Khélocrok |  |  |
| 835 | Voltoutou | Électrik |  | 33 / 33 | Ramasse Ball **(non codé)** |  | Fulgudog |  |
| 836 | Fulgudog | Électrik |  | 42 / 43 | Prognathe | Voltoutou |  |  |
| 837 | Charbi | Roche |  | 36 / 37 | Turbine **(non codé)** |  | Wagomine |  |
| 838 | Wagomine | Roche/Feu |  | 48 / 49 | Turbine **(non codé)** | Charbi | Monthracite |  |
| 839 | Monthracite | Roche/Feu |  | 55 / 57 | Turbine **(non codé)** | Wagomine |  |  |
| 840 | Verpom | Plante/Dragon |  | 3 / 4 | Mûrissement **(non codé)** |  | Pomdrapi, Dratatin, Pomdramour (Gen 9) |  |
| 841 | Pomdrapi | Plante/Dragon |  | 45 / 47 | Mûrissement **(non codé)** | Verpom |  |  |
| 842 | Dratatin | Plante/Dragon |  | 52 / 54 | Mûrissement **(non codé)** | Verpom |  |  |
| 843 | Dunaja | Sol |  | 35 / 36 | Expul’Sable **(non codé)** |  | Dunaconda |  |
| 844 | Dunaconda | Sol |  | 53 / 54 | Expul’Sable **(non codé)** | Dunaja |  |  |
| 845 | Nigosier | Vol/Eau |  | 49 / 50 | Dégobage **(non codé)** |  |  | cramorant-gulping (other), cramorant-gorging (other) |
| 846 | Embrochet | Eau |  | 33 / 34 | Glissade |  | Hastacuda |  |
| 847 | Hastacuda | Eau |  | 39 / 40 | Glissade | Embrochet |  |  |
| 848 | Toxizap | Électrik/Poison |  | 16 / 17 | Phobique |  | Salarsen, toxtricity-low-key (Gen 0) |  |
| 849 | Salarsen | Électrik/Poison |  | 67 / 71 | Punk Rock **(non codé)** | Toxizap |  | toxtricity-low-key (other) |
| 850 | Grillepattes | Feu/Insecte |  | 33 / 33 | Torche |  | Scolocendre |  |
| 851 | Scolocendre | Feu/Insecte |  | 46 / 46 | Torche | Grillepattes |  |  |
| 852 | Poulpaf | Combat |  | 34 / 36 | Échauffement |  | Krakos |  |
| 853 | Krakos | Combat |  | 54 / 57 | Échauffement | Poulpaf |  |  |
| 854 | Théffroi | Spectre |  | 38 / 40 | Armurouillée |  | Polthégeist | sinistea-antique (other) |
| 855 | Polthégeist | Spectre |  | 49 / 53 | Armurouillée | Théffroi |  | polteageist-antique (other) |
| 856 | Bibichut | Psy |  | 40 / 42 | Cœur Soin |  | Chapotus |  |
| 857 | Chapotus | Psy |  | 41 / 43 | Cœur Soin | Bibichut | Sorcilence |  |
| 858 | Sorcilence | Psy/Fée |  | 63 / 67 | Cœur Soin | Chapotus |  |  |
| 859 | Grimalin | Ténèbres/Fée |  | 39 / 41 | Farceur |  | Fourbelin |  |
| 860 | Fourbelin | Ténèbres/Fée |  | 41 / 44 | Farceur | Grimalin | Angoliath |  |
| 861 | Angoliath | Ténèbres/Fée |  | 65 / 70 | Farceur | Fourbelin |  |  |
| 862 | Ixon | Ténèbres/Normal |  | 78 / 81 | Téméraire | linoone-galar (Gen 0) |  |  |
| 863 | Berserkatt | Acier |  | 73 / 74 | Armurbaston | meowth-galar (Gen 0) |  |  |
| 864 | Corayôme | Spectre |  | 69 / 69 | Armurouillée | corsola-galar (Gen 0) |  |  |
| 865 | Palarticho | Combat |  | 47 / 49 | Impassible | farfetch-d-galar (Gen 0) |  |  |
| 866 | M. Glaquette | Glace/Psy |  | 91 / 93 | Pieds Confus | mr-mime-galar (Gen 0) |  |  |
| 867 | Tutétékri | Sol/Spectre |  | 68 / 69 | Âme Vagabonde **(non codé)** | yamask-galar (Gen 0) |  |  |
| 868 | Crèmy | Fée |  | 18 / 21 | Gluco-Voile |  | Charmilly |  |
| 869 | Charmilly | Fée |  | 47 / 51 | Gluco-Voile | Crèmy |  |  |
| 870 | Hexadron | Combat |  | 49 / 51 | Armurbaston |  |  | falinks-mega (mega) |
| 871 | Wattapik | Électrik |  | 47 / 48 | Paratonnerre |  |  |  |
| 872 | Frissonille | Glace/Insecte |  | 14 / 15 | Écran Poudre |  | Beldeneige |  |
| 873 | Beldeneige | Glace/Insecte |  | 49 / 51 | Écran Poudre | Frissonille |  |  |
| 874 | Dolman | Roche |  | 44 / 45 | Cercle d’Énergie **(non codé)** |  |  |  |
| 875 | Bekaglaçon | Glace |  | 42 / 44 | Tête de Gel **(non codé)** |  |  | eiscue-noice (other) |
| 876 | Wimessir | Psy/Normal |  | 46 / 46 | Attention |  |  | indeedee-f (other) |
| 877 | Morpeko | Électrik/Ténèbres |  | 60 / 65 | Déclic Fringale **(non codé)** |  |  | morpeko-hangry (other) |
| 878 | Charibari | Acier |  | 41 / 42 | Sans Limite |  | Pachyradjah |  |
| 879 | Pachyradjah | Acier |  | 51 / 52 | Sans Limite | Charibari |  |  |
| 880 | Galvagon | Électrik/Dragon |  | 58 / 58 | Absorbe-Volt |  |  |  |
| 881 | Galvagla | Électrik/Glace |  | 53 / 54 | Absorbe-Volt |  |  |  |
| 882 | Hydragon | Eau/Dragon |  | 50 / 50 | Absorbe-Eau |  |  |  |
| 883 | Hydragla | Eau/Glace |  | 44 / 45 | Absorbe-Eau |  |  |  |
| 884 | Duralugon | Acier/Dragon |  | 49 / 50 | Light Metal |  | Pondralugon (Gen 9) |  |
| 885 | Fantyrm | Dragon/Spectre |  | 18 / 19 | Corps Sain |  | Dispareptil |  |
| 886 | Dispareptil | Dragon/Spectre |  | 50 / 51 | Corps Sain | Fantyrm | Lanssorien |  |
| 887 | Lanssorien | Dragon/Spectre |  | 65 / 67 | Corps Sain | Dispareptil |  |  |
| 888 | Zacian | Fée |  | 50 / 51 | Lame Indomptable **(non codé)** |  |  | zacian-crowned (other) |
| 889 | Zamazenta | Combat |  | 54 / 55 | Égide Inflexible **(non codé)** |  |  | zamazenta-crowned (other) |
| 890 | Éthernatos | Poison/Dragon |  | 42 / 44 | Pression |  |  |  |
| 891 | Wushours | Combat |  | 37 / 38 | Attention |  | Shifours, urshifu-rapid-strike (Gen 0) |  |
| 892 | Shifours | Combat/Ténèbres |  | 60 / 62 | Poing Invisible **(non codé)** | Wushours |  | urshifu-rapid-strike (other) |
| 893 | Zarude | Ténèbres/Plante |  | 69 / 71 | Feuille Garde |  |  | zarude-dada (other) |
| 894 | Regieleki | Électrik |  | 38 / 40 | Transistor **(non codé)** |  |  |  |
| 895 | Regidrago | Dragon |  | 37 / 39 | Dent de Dragon **(non codé)** |  |  |  |
| 896 | Blizzeval | Glace |  | 44 / 46 | Blanche Ruade **(non codé)** |  |  |  |
| 897 | Spectreval | Spectre |  | 43 / 44 | Sombre Ruade **(non codé)** |  |  |  |
| 898 | Sylveroy | Psy/Plante |  | 56 / 57 | Tension |  |  | calyrex-ice (other), calyrex-shadow (other) |
| 899 | Cerbyllin | Normal/Psy |  | 68 / 70 | Intimidation | Cerfrousse (Gen 2) |  |  |
| 900 | Hachécateur | Insecte/Roche |  | 62 / 64 | Essaim | Insécateur (Gen 1) |  |  |
| 901 | Ursaking | Sol/Normal |  | 73 / 75 | Cran | Ursaring (Gen 2) |  | ursaluna-bloodmoon (other) |
| 902 | Paragruel | Eau/Spectre |  | 49 / 49 | Glissade | basculin-white-striped (Gen 0) |  | basculegion-f (other) |
| 903 | Farfurex | Combat/Poison |  | 61 / 62 | Pression | sneasel-hisui (Gen 0) |  |  |
| 904 | Qwilpik | Ténèbres/Poison |  | 59 / 60 | Point Poison | qwilfish-hisui (Gen 0) |  |  |
| 905 | Amovénus | Fée/Vol |  | 48 / 51 | Joli Sourire |  |  | enamorus-therian (other) |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 64 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 18 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Tourmente (torment) | 8 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Brume Capiteuse (aromatic-mist) | 7 | Fée | status |  | à adapter | allié (précédent : Coup d'Main sur un allié adjacent) | Raises an ally's Sp. Def by 1. |
| Dernier Mot (parting-shot) | 3 | Ténèbres | status |  | nouvelle |  | Lowers target's Atk, Sp. Atk by 1. User switches. |
| Sacrifice (submission) | 3 | Combat | physical | 80 | exprimable | comme Peignée | Has 1/4 recoil. |
| Voile Aurore (aurora-veil) | 3 | Glace | status |  | nouvelle |  | For 5 turns, damage to allies halved. Snow only. |
| À la Queue (quash) | 2 | Ténèbres | status |  | nouvelle |  | Forces the target to move last this turn. |
| Croque Fort (jaw-lock) | 2 | Ténèbres | physical | 80 | à adapter | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) | Prevents both user and target from switching out. |
| Fourbette (false-surrender) | 2 | Ténèbres | physical | 80 | exprimable | comme Feinte | This move does not check accuracy. |
| Garde-à-Joues (stuff-cheeks) | 2 | Normal | status |  | nouvelle |  | Must hold Berry to use. User eats Berry, Def +2. |
| Ten-Danse (entrainment) | 2 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| Acide Malique (apple-acid) | 1 | Plante | special | 90 | exprimable | comme Éco-Sphère | 100% chance to lower the target's Sp. Def by 1. |
| Ballon Brûlant (pyro-ball) | 1 | Feu | physical | 120 | exprimable | comme Roue de Feu | 10% chance to burn the target. Thaws user. |
| Blocage (obstruct) | 1 | Ténèbres | status |  | nouvelle |  | Protects from damaging attacks. Contact: -2 Def. |
| Canon Dynamax (dynamax-cannon) | 1 | Dragon | special | 100 | exprimable | comme Draco-Griffe | No additional effect. |
| Change-Côté (court-change) | 1 | Normal | status |  | nouvelle |  | Swaps user's field effects with the opposing side. |
| Chgt Vitesse (shift-gear) | 1 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2 and Attack by 1. |
| Choc Émotionnel (spirit-break) | 1 | Fée | physical | 75 | exprimable | comme Pouvoir Lunaire | 100% chance to lower the target's Sp. Atk by 1. |
| Draco-Énergie (dragon-energy) | 1 | Dragon | special | 150 | exprimable | comme Éruption | Less power as user's HP decreases. Hits foe(s). |
| Draco-Flèches (dragon-darts) | 1 | Dragon | physical | 50 | nouvelle |  | Hits twice. Doubles: Tries to hit each foe once. |
| Électrisation (electrify) | 1 | Électrik | status |  | nouvelle |  | Changes the target's move to Electric this turn. |
| Force G (grav-apple) | 1 | Plante | physical | 90 | nouvelle |  | Target: 100% -1 Def. During Gravity: 1.5× power. |
| Goudronnage (tar-shot) | 1 | Roche | status |  | nouvelle |  | Target gets -1 Spe and becomes weaker to Fire. |
| Griffes Funestes (dire-claw) | 1 | Poison | physical | 80 | nouvelle |  | 50% chance to sleep, poison, or paralyze target. |
| Hache de Pierre (stone-axe) | 1 | Roche | physical | 65 | nouvelle |  | Sets Stealth Rock on the target's side. |
| Joute Astrale (meteor-assault) | 1 | Combat | physical | 170 | exprimable | comme Rafale Feu | User cannot move next turn. |
| Multitoxik (barb-barrage) | 1 | Poison | physical | 60 | nouvelle |  | 50% psn. 2× power if target already poisoned. |
| Nappage (decorate) | 1 | Fée | status |  | nouvelle |  | Raises the target's Attack and Sp. Atk by 2. |
| Octoprise (octolock) | 1 | Combat | status |  | nouvelle |  | Traps target, lowers Def and SpD by 1 each turn. |
| Overdrive (overdrive) | 1 | Électrik | special | 80 | nouvelle |  | No additional effect. Hits foe(s). |
| Poing Obscur (wicked-blow) | 1 | Ténèbres | physical | 75 | exprimable | comme Souffle Glacé | Always results in a critical hit. |
| Poudre Magique (magic-powder) | 1 | Psy | status |  | exprimable | comme Détrempage | Changes the target's type to Psychic. |
| Rayon Simple (simple-beam) | 1 | Normal | status |  | nouvelle |  | The target's Ability becomes Simple. |
| Reflet Magik (magic-coat) | 1 | Psy | status |  | nouvelle |  | Bounces back certain non-damaging moves. |
| Roue Libre (aura-wheel) | 1 | Électrik | physical | 110 | nouvelle |  | Morpeko: Electric; Hangry: Dark; 100% +1 Spe. |
| Selve Salvatrice (jungle-healing) | 1 | Plante | status |  | à adapter | allié (précédent : Coup d'Main sur un allié adjacent) | User and allies: healed 1/4 max HP, status cured. |
| Sprint Bouclier (psyshield-bash) | 1 | Psy | physical | 90 | exprimable | comme Force Mystique | 100% chance to raise the user's Defense by 1. |
| Tambour Battant (drum-beating) | 1 | Plante | physical | 80 | exprimable | comme Éco-Sphère | 100% chance to lower the target's Speed by 1. |
| Thérémonie (teatime) | 1 | Normal | status |  | nouvelle |  | All active Pokemon consume held Berries. |
| Tir de Précision (snipe-shot) | 1 | Eau | special | 85 | nouvelle |  | High critical hit ratio. Cannot be redirected. |
| Typhon Passionné (springtide-storm) | 1 | Fée | special | 100 | exprimable | comme Acide | 30% chance to lower the foe(s) Attack by 1. |
| Ultime Bastion (no-retreat) | 1 | Combat | status |  | nouvelle |  | Raises all stats by 1 (not acc/eva). Traps user. |
| Voltageôle (thunder-cage) | 1 | Électrik | special | 80 | exprimable | comme Étreinte | Traps and damages the target for 4-5 turns. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 18 | mécanique à concevoir |
| Tourmente (torment) | 8 | mécanique à concevoir |
| Brume Capiteuse (aromatic-mist) | 7 | allié (précédent : Coup d'Main sur un allié adjacent) ; cible : un allié adjacent |
| Dernier Mot (parting-shot) | 3 | mécanique à concevoir ; son |
| Voile Aurore (aurora-veil) | 3 | mécanique à concevoir ; cible : côté allié |
| À la Queue (quash) | 2 | mécanique à concevoir |
| Croque Fort (jaw-lock) | 2 | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) |
| Garde-à-Joues (stuff-cheeks) | 2 | mécanique à concevoir |
| Ten-Danse (entrainment) | 2 | mécanique à concevoir |
| Ballon Brûlant (pyro-ball) | 1 | projectile |
| Blocage (obstruct) | 1 | mécanique à concevoir ; priorité +4 |
| Change-Côté (court-change) | 1 | mécanique à concevoir ; cible : tout le terrain |
| Chgt Vitesse (shift-gear) | 1 | mécanique à concevoir |
| Draco-Énergie (dragon-energy) | 1 | cible : tous les adversaires adjacents |
| Draco-Flèches (dragon-darts) | 1 | mécanique à concevoir |
| Électrisation (electrify) | 1 | mécanique à concevoir |
| Force G (grav-apple) | 1 | mécanique à concevoir |
| Goudronnage (tar-shot) | 1 | mécanique à concevoir |
| Griffes Funestes (dire-claw) | 1 | mécanique à concevoir |
| Hache de Pierre (stone-axe) | 1 | mécanique à concevoir ; tranchant |
| Joute Astrale (meteor-assault) | 1 | recharge |
| Multitoxik (barb-barrage) | 1 | mécanique à concevoir |
| Nappage (decorate) | 1 | mécanique à concevoir |
| Octoprise (octolock) | 1 | mécanique à concevoir |
| Overdrive (overdrive) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents ; son |
| Rayon Simple (simple-beam) | 1 | mécanique à concevoir |
| Reflet Magik (magic-coat) | 1 | mécanique à concevoir ; priorité +4 |
| Roue Libre (aura-wheel) | 1 | mécanique à concevoir |
| Selve Salvatrice (jungle-healing) | 1 | allié (précédent : Coup d'Main sur un allié adjacent) ; cible : les alliés |
| Thérémonie (teatime) | 1 | mécanique à concevoir ; cible : tout le terrain |
| Tir de Précision (snipe-shot) | 1 | mécanique à concevoir |
| Typhon Passionné (springtide-storm) | 1 | cible : tous les adversaires adjacents ; vent |
| Ultime Bastion (no-retreat) | 1 | mécanique à concevoir |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Mûrissement (ripen) | nouveau | Verpom, Pomdrapi, Dratatin |  | Doubles the effect of berries. |
| Turbine (steam-engine) | nouveau | Charbi, Wagomine, Monthracite |  | Boosts the Speed stat drastically when the Pokémon is hit by a Fire- or Water-type move. |
| Effilochage (cotton-down) | nouveau | Tournicoton, Blancoton |  | When Ignores moves and abilities that draw in moves. |
| Expul’Sable (sand-spit) | nouveau | Dunaja, Dunaconda |  | Creates a sandstorm when hit by an attack. |
| Âme Vagabonde (wandering-spirit) | nouveau | Tutétékri |  | Swaps abilities with opponents on contact. |
| Blanche Ruade (chilling-neigh) | nouveau | Blizzeval |  | Boosts Attack after knocking out a Pokémon. |
| Cercle d’Énergie (power-spot) | nouveau | Dolman |  | Just being next to the Pokémon powers up moves. |
| Déclic Fringale (hunger-switch) | nouveau | Morpeko |  | Causes Morpeko to change its form each turn, alternating between Full Belly Mode and Hangry Mode |
| Dégobage (gulp-missile) | nouveau | Nigosier |  | If a Cramorant with Gulp Missile uses Surf or Dive, it catches prey and changes its form depending on its remaining HP. |
| Dent de Dragon (dragons-maw) | nouveau | Regidrago |  | Powers up Dragon-type moves. |
| Égide Inflexible (dauntless-shield) | nouveau | Zamazenta |  | Boosts Defense in battle. |
| Lame Indomptable (intrepid-sword) | nouveau | Zacian |  | Boosts Attack in battle. |
| Poing Invisible (unseen-fist) | nouveau | Shifours |  | Contact moves can strike through Protect/Detect. |
| Punk Rock (punk-rock) | nouveau | Salarsen |  | Boosts sound-based moves and halves damage from the same moves. |
| Ramasse Ball (ball-fetch) | nouveau | Voltoutou |  | If the Pokémon is not holding an item, it will fetch the Poké Ball from the first failed throw of the battle. |
| Sombre Ruade (grim-neigh) | nouveau | Spectreval |  | Boosts Special Attack after knocking out a Pokémon. |
| Tête de Gel (ice-face) | nouveau | Bekaglaçon |  | The Pokémon’s ice head can take a physical attack as a substitute, but the attack also changes the Pokémon’s appearance. The ice will be restored when it snows. |
| Transistor (transistor) | nouveau | Regieleki |  | Powers up Electric-type moves. |
| Libéro (libero) | nouveau |  | Flambino, Lapyro, Pyrobut | Libero changes the Pokémon's type to that of its previously used attack. |
| Écailles Glacées (ice-scales) | nouveau |  | Frissonille, Beldeneige | Halves damage from Special moves. |
| Propulseur (propeller-tail) | nouveau |  | Embrochet, Hastacuda | Ignores moves and abilities that draw in moves. |
| Armure Miroir (mirror-armor) | nouveau |  | Corvaillus | Reflects any stat-lowering effects. |
| Boost Acier (steely-spirit) | nouveau |  | Berserkatt | Powers up ally Pokémon's Steel-type moves. |
| Brise-Barrière (screen-cleaner) | nouveau |  | M. Glaquette | Nullifies effects of Light Screen, Reflect, and Aurora Veil. |
| Corps Condamné (perish-body) | switch, à adapter |  | Corayôme | When hit by a move that makes direct contact, the Pokémon and the attacker will faint after three turns unless they switch out of battle. |
| Nerfs d’Acier (stalwart) | nouveau |  | Duralugon | Ignores moves and abilities that draw in moves. |

### Objets tenus non codés (datés Gen 8 dans la référence)

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Assurance Échec (blunder-policy) | utile en combat |  |  |
| Bouclier Rouillé (rusted-shield) | utile en combat |  |  |
| Chariot Distordu (room-service) | utile en combat |  |  |
| Épée Rouillée (rusted-sword) | utile en combat |  |  |
| Maxi Champi (max-mushrooms) | utile en combat |  |  |
| Parapluie Solide (utility-umbrella) | utile en combat |  |  |
| Sac Fuite (eject-pack) | utile en combat |  |  |

### Évolutions croisées avec les générations précédentes

- linoone-galar (Gen 0) → Ixon
- meowth-galar (Gen 0) → Berserkatt
- corsola-galar (Gen 0) → Corayôme
- farfetch-d-galar (Gen 0) → Palarticho
- mr-mime-galar (Gen 0) → M. Glaquette
- yamask-galar (Gen 0) → Tutétékri
- Cerfrousse (Gen 2) → Cerbyllin
- Insécateur (Gen 1) → Hachécateur
- Ursaring (Gen 2) → Ursaking
- basculin-white-striped (Gen 0) → Paragruel
- sneasel-hisui (Gen 0) → Farfurex
- qwilfish-hisui (Gen 0) → Qwilpik
- Toxizap → toxtricity-low-key (Gen 0) (pré-évolution d'une espèce existante)
- Wushours → urshifu-rapid-strike (Gen 0) (pré-évolution d'une espèce existante)

Espèces du roster qui cessent d'être « dernière évolution » : Cerfrousse, Insécateur, Ursaring. `final-evolution-stage.ts` suit sans édition ; les tirages graine des tests changent.

Évolutions vers une génération future : Verpom → Pomdramour (Gen 9), Duralugon → Pondralugon (Gen 9).

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 96 ; extraits dans `assets-src/sprites/pokemon` : 0 / 96.
- Sonde PMDCollab : 91 / 96 présentes ; absentes : Wagomine, Monthracite, M. Glaquette, Hexadron, Zarude.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : Palarticho (Attack, Hurt, Sleep, Faint), Dolman (Hurt, Sleep, Faint), Pachyradjah (Attack, Hurt, Sleep, Faint), Hydragla (Hurt, Sleep, Faint).
- Sans K.O. (Faint) : 79 / 91, état normal du pipeline.
- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : Nigosier (cramorant-gulping, cramorant-gorging), Salarsen (toxtricity-low-key), Théffroi (sinistea-antique), Polthégeist (polteageist-antique), Bekaglaçon (eiscue-noice), Wimessir (indeedee-f), Morpeko (morpeko-hangry), Zacian (zacian-crowned), Zamazenta (zamazenta-crowned), Shifours (urshifu-rapid-strike), Zarude (zarude-dada), Sylveroy (calyrex-ice, calyrex-shadow), Ursaking (ursaluna-bloodmoon), Paragruel (basculegion-f), Amovénus (enamorus-therian).

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 71 espèces |
| B | Talents de base manquants : Mûrissement, Turbine, Effilochage, Expul’Sable, Âme Vagabonde, Blanche Ruade, Cercle d’Énergie, Déclic Fringale, Dégobage, Dent de Dragon, Égide Inflexible, Lame Indomptable, Poing Invisible, Punk Rock, Ramasse Ball, Sombre Ruade, Tête de Gel, Transistor | 18 talents, 23 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 14 capacités |
| C2 | Capacités nouvelles ou à adapter | 29 capacités (26 nouvelle, 3 à adapter) |
| D | Talents des autres emplacements | 8 talents (7 nouveau, 1 switch, à adapter) |
| E | Cas particuliers : espèces sous le seuil (Larvadar, Verpom), formes à part | 2 espèces, 15 à formes |
| F | Objets tenus utiles en combat | 7 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Hexadron.

Hors périmètre, non comptés : Téra Explosion (64 esp.).

## Décidé avec l'humain (par analogie avec les plans 257 à 263, 2026-12-09)

1. Ordre : A, B, C1, puis D et F, un commit WIP local et un `/ci-gate fast` par lot. C2 et E attendent Michaël.
2. Formes à part : forme de base seule.
3. Taille de `sprites.bin` notée à chaque lot.

## Taille de sprites.bin

| Étape | Taille |
|---|---|
| Départ (fin de la 7G) | 185,6 Mo |
| Lot A (68 espèces) | 200,6 Mo (+15,0 Mo) |
| Lot B (21 espèces) | 205,6 Mo (+5,0 Mo) |
| Lot C1 | 205,6 Mo (inchangé) |
| Lot D | 205,6 Mo (inchangé) |
| Lot F | 205,6 Mo (inchangé) |

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **Espèces sans sprite PMDCollab** (M. Glaquette, Hexadron, Zarude, Wagomine, Monthracite) : les laisser
   hors du jeu comme en 6G et 7G ? Défaut : oui.
2. **Formes régionales de Galar** hors périmètre : Ixon, Berserkatt, Corayôme, Palarticho et Tutétékri
   entrent sans leur pré-évolution régionale ; Larvadar (1 capacité) et Verpom (3) restent sous le seuil
   (lot E). Garder ainsi ? Défaut : oui.
3. **Talents sans effet pour l'instant** : Mûrissement, Déclic Fringale, Dégobage, Ramasse Ball,
   Propulseur, Nerfs d'Acier, Brise-Barrière. Les garder en marqueurs ? Défaut : oui, chacun attend une
   brique absente (baies une à une, formes, redirection, écrans au départ).
4. **Lectures tactiques** : Effilochage sur tous les autres Pokémon à 2 cases, alliés compris ; Cercle
   d'Énergie à 1 case, Boost Acier à 2 ; Corps Condamné en aura Requiem de rayon 1 pendant 3 tours ; Tête
   de Gel sans reconstitution sous la neige ; Transistor à ×1,3 (valeur 9G) ; Lame Indomptable et Égide
   Inflexible une fois au début du combat. Garder ? Défaut : oui.
5. **Objets** : Assurance Échec et Parapluie Solide codés ; Épée et Bouclier Rouillés, Chariot Distordu,
   Sac Fuite et Maxi Champi laissés de côté (formes, zone fixe à cadrer, changement de Pokémon, aucun effet
   tenu). Garder ainsi ? Défaut : oui.
6. **Capacités** : Draco-Énergie en cône de 2 selon les PV, Typhon Passionné en cône de 3, Poudre Magique
   à 2 cases, le canon d'Éthernatos en rayon de 5. Garder ? Défaut : oui.
7. **Effilochage et Flora-Voile** : corrigé pendant la revue (Effilochage respecte Flora-Voile), ligne
   retirée du registre différé. Rien à décider.
8. **Cercle d'Énergie et Boost Acier** (revue de code) : un seul bonus même avec deux porteurs, comme
   Batterie ; Showdown cumule un bonus par porteur. Garder un seul bonus ? Défaut : oui, plus lisible sur
   la grille.

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées,
talents et objets connus). Port du worktree : 5207.

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites de Galar : Pyrobut contre Gorythmic, attente, marche et attaques animées.
   `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["pyro-ball","high-jump-kick"],"dummyPokemon":"rillaboom"}'`
2. Effilochage (question 4) : frapper Blancoton baisse la Vitesse de l'attaquant.
   `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"eldegoss"}'`
3. Tête de Gel (question 4) : le premier coup physique sur Bekaglaçon ne fait rien, le second porte.
   `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"eiscue"}'`
4. Lame Indomptable et Égide Inflexible (question 4) : Zacian commence à Atq. +1, Zamazenta à Déf. +1 en vrai combat ;
   le bac à sable rejoue le début de combat et affiche +2 (défaut connu, au registre différé).
   `pnpm dev:sandbox '{"pokemon":"zacian","moves":["play-rough"],"dummyPokemon":"zamazenta"}'`
5. Draco-Énergie (question 6) : à 30 % de PV, Regidrago frappe nettement moins fort (prévisionnel).
   `pnpm dev:sandbox '{"pokemon":"regidrago","moves":["dragon-energy"],"hp":30,"dummyPokemon":"dummy"}'`

### Lot A (68 espèces)

- A1. `pnpm dev`, constructeur d'équipe : les espèces de Galar apparaissent (Ouistempo, Flambino, Larméléon,
  Corvaillus, Lanssorien), portrait et nom FR ; M. Glaquette, Hexadron et Zarude sont absents.
- A2. Combat Galar : `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["pyro-ball","high-jump-kick"],"dummyPokemon":"rillaboom"}'`

### Lot B (18 talents, 21 espèces)

- B1. Turbine : Charbi touché par Flammèche gagne Vit. +6. `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["ember"],"dummyPokemon":"rolycoly"}'`
- B2. Effilochage : frapper Blancoton baisse la Vitesse de l'attaquant. `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"eldegoss"}'`
- B3. Expul'Sable : frapper Dunaconda déclenche une tempête de sable. `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"sandaconda"}'`
- B4. Âme Vagabonde : Charge sur Tutétékri échange les talents (fiche du lanceur). `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"runerigus"}'`
- B5. Blanche Ruade : Blizzeval met K.O. le mannequin à 5 % et gagne Atq. +1. `pnpm dev:sandbox '{"pokemon":"glastrier","moves":["icicle-crash"],"dummyPokemon":"dummy","dummyHp":5}'`
- B6. Sombre Ruade : Spectreval, Atq. Spé. +1 après un K.O. `pnpm dev:sandbox '{"pokemon":"spectrier","moves":["shadow-ball"],"dummyPokemon":"dummy","dummyHp":5}'`
- B7. Dent de Dragon, Transistor : Regidrago et Regieleki frappent fort dans leur type. `pnpm dev:sandbox '{"pokemon":"regidrago","moves":["dragon-pulse"],"dummyPokemon":"regieleki"}'`
- B8. Punk Rock : Salarsen, Bang Sonique ×1,3. `pnpm dev:sandbox '{"pokemon":"toxtricity","moves":["boomburst"],"dummyPokemon":"dummy"}'`
- B9. Lame Indomptable, Égide Inflexible : Zacian commence à Atq. +1, Zamazenta à Déf. +1. `pnpm dev:sandbox '{"pokemon":"zacian","moves":["play-rough"],"dummyPokemon":"zamazenta"}'`
- B10. Poing Invisible : Shifours frappe à travers l'Abri du mannequin. `pnpm dev:sandbox '{"pokemon":"urshifu","moves":["close-combat"],"dummyPokemon":"dummy","dummyMove":"protect"}'`
- B11. Tête de Gel : le premier coup physique sur Bekaglaçon ne fait rien, le second porte. `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"eiscue"}'`
- B12. Cercle d'Énergie : demande un combat d'équipe (allié adjacent à Dolman), pas la sandbox.

### Lot C1 (14 capacités)

- C1. Ballon Brûlant, tir à 4 cases. `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["pyro-ball"],"dummyPokemon":"dummy"}'`
- C2. Tambour Battant (-1 Vit.) et Acide Malique (-1 Déf. Spé.). `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["drum-beating","apple-acid"],"dummyPokemon":"dummy"}'`
- C3. Poing Obscur, toujours critique. `pnpm dev:sandbox '{"pokemon":"urshifu","moves":["wicked-blow"],"dummyPokemon":"dummy"}'`
- C4. Draco-Énergie, plus faible à PV bas. `pnpm dev:sandbox '{"pokemon":"regidrago","moves":["dragon-energy"],"hp":30,"dummyPokemon":"dummy"}'`
- C5. Joute Astrale, recharge au tour suivant. `pnpm dev:sandbox '{"pokemon":"zamazenta","moves":["meteor-assault","close-combat"],"dummyPokemon":"dummy"}'`
- C6. Choc Émotionnel et Fourbette. `pnpm dev:sandbox '{"pokemon":"grimmsnarl","moves":["spirit-break","false-surrender"],"dummyPokemon":"dummy"}'`
- C7. Poudre Magique : le mannequin devient Psy. `pnpm dev:sandbox '{"pokemon":"hatterene","moves":["magic-powder","psychic"],"dummyPokemon":"dummy"}'`
- C8. Voltageôle : piège à 3 cases. `pnpm dev:sandbox '{"pokemon":"regieleki","moves":["thunder-cage"],"dummyPokemon":"dummy"}'`
- C9. Canon d'Éthernatos, rayon de 5. `pnpm dev:sandbox '{"pokemon":"eternatus","moves":["dynamax-cannon"],"dummyPokemon":"dummy"}'`
- C10. Typhon Passionné (cône) et Sprint Bouclier (ruée, Déf. +1). `pnpm dev:sandbox '{"pokemon":"enamorus","moves":["springtide-storm"],"dummyPokemon":"dummy"}'`
- C11. Sacrifice, recul d'un quart. `pnpm dev:sandbox '{"pokemon":"grapploct","moves":["submission"],"dummyPokemon":"dummy"}'`

### Lot D (8 talents)

- D1. Libéro : Pyrobut devient Combat en lançant Pied Voltige. `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["high-jump-kick"],"playerAbility":"libero","dummyPokemon":"dummy"}'`
- D2. Écailles Glacées : Beldeneige encaisse deux fois moins de Flammèche. `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["ember"],"dummyPokemon":"frosmoth","dummyAbility":"ice-scales"}'`
- D3. Armure Miroir : Rugissement sur Corvaillus fait baisser l'Attaque du lanceur. `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["growl"],"dummyPokemon":"corviknight","dummyAbility":"mirror-armor"}'`
- D4. Corps Condamné : Charge sur Corayôme pose une aura Requiem de rayon 1. `pnpm dev:sandbox '{"pokemon":"rillaboom","moves":["tackle"],"dummyPokemon":"cursola","dummyAbility":"perish-body"}'`
- D5. Boost Acier : Berserkatt, Luminocanon ×1,5. `pnpm dev:sandbox '{"pokemon":"perrserker","moves":["flash-cannon"],"playerAbility":"steely-spirit","dummyPokemon":"dummy"}'`

### Lot F (2 objets)

- F1. Assurance Échec : Hydrocanon raté donne Vit. +2 et consomme l'objet (rejouer jusqu'à un raté). `pnpm dev:sandbox '{"pokemon":"inteleon","moves":["hydro-pump"],"heldItem":"blunder-policy","dummyPokemon":"dummy"}'`
- F2. Parapluie Solide : sous le soleil, Flammèche sur le mannequin au parapluie ne gagne pas le bonus. `pnpm dev:sandbox '{"pokemon":"cinderace","moves":["ember"],"weather":"sun","dummyPokemon":"dummy","dummyHeldItem":"utility-umbrella"}'`

## Critères de fin (par lot)

- A : l'inventaire donne « Déjà au roster » = espèces du lot A avec sprite, 0 nom manquant ; `/ci-gate fast` vert.
- B : « Talent de base non codé : 0 espèces » (hors espèces sans sprite).
- C1, D, F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et sort de l'inventaire.
- Fin de la 8G (hors C2 et E) : `/ci-gate full` vert.

## Fait

- Lot A : 68 espèces au roster (bloc « Gen 8 (plan 264) » de `playable-pokemon.ts`), sprites extraits et
  empaquetés, noms FR/EN/ES. M. Glaquette, Hexadron et Zarude sans sprite PMDCollab. Roster : 856.
  `/ci-gate fast` vert.
- Lot B : 18 talents (14 avec effet, 4 marqueurs), 21 espèces (Wagomine et Monthracite sans sprite). Core :
  `ally-move-boost` (Cercle d'Énergie, Boost Acier), Poing Invisible dans `resolveEffectiveMove`, Tête de Gel
  dans `handle-damage`, registres passés aux talents réactifs. Test `plan-264-talents.integration.test.ts`
  (23). Roster : 877. `/ci-gate fast` vert.
- Lot C1 : 14 capacités exprimables (Sacrifice, Fourbette, Acide Malique, Ballon Brûlant, Choc Émotionnel,
  Draco-Énergie, Joute Astrale, Poing Obscur, Poudre Magique, Sprint Bouclier, Tambour Battant, Typhon
  Passionné, Voltageôle, et le canon d'Éthernatos) ; 14 fichiers `core/src/battle/moves/<id>.test.ts`
  (46 tests). `/ci-gate fast` vert.
- Lot D : Libéro, Écailles Glacées, Armure Miroir, Corps Condamné (aura Requiem de rayon 1), Boost Acier
  (code dans `ally-move-boost`, commité au lot B) ; Propulseur, Nerfs d'Acier et Brise-Barrière en
  marqueurs. Test `plan-264-lot-d.integration.test.ts` (9). `/ci-gate fast` vert.
- Lot F : Assurance Échec (crochet `onMoveMissed`), Parapluie Solide (lu par `damage-context`), icônes
  ajoutées à `item-icons.png`. Test `plan-264-lot-f.integration.test.ts` (3). `/ci-gate fast` vert.
- `/ci-gate full` vert : 6219 unitaires, 898 intégration, 23 scénarios, 675 e2e.
