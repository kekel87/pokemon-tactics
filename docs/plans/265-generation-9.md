# Plan 265 : 9e génération (Paldea, n° 906 à 1025) dans le mode Combat

**Statut** : in-progress (lots A, B, C1, D, F ; C2 et E en attente de Michaël)

**Ouvert le** : 2026-12-09, en autonomie, à la suite du plan 264 (8G), à la demande de Michaël relayée par
l'orchestrateur.
**Bloque la release ?** : non.
**Routine** : skill `/generation 9` ; inventaire `pnpm generation:inventory 9 --sprites`. Worktree `generation-9`
créé depuis la branche `generation-8` (port 5219). Un commit WIP et un `/ci-gate fast` par lot.
**Hors périmètre** (consigne de l'orchestrateur) : formes régionales de Paldea des espèces anciennes. Les
lignes de l'inventaire qui touchent aux mécaniques que Michaël refuse sont retirées.

## Ce que tu verras à l'écran

- Dans le sélecteur, les espèces de Paldea (Poussacha, Chochodile, Coiffeton, Gigansel, Glaivodo, Koraidon,
  Fort-Ivoire, Roue-de-Fer…) : portrait, nom FR, types ; jouables en combat avec leur jeu de capacités et
  leur talent de base.
- Les espèces sans sprite PMDCollab restent absentes (voir « À valider »).

## Inventaire (`pnpm generation:inventory 9`, 2026-12-09)

Référence : `packages/data/reference/pokemon.json`, 120 espèces de Gen 9 (n° 906 à 1025). Roster actuel : 877 entrées, générations 1, 2, 3, 4, 5, 6, 7, 8. Codés : 613 capacités, 250 talents, 185 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 9 | 120 (72 sans pré-évolution, 48 évolutions, 12 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 120 (de 17 à 84) |
| Sous le seuil de 4 | 0 |
| Talent de base non codé | 58 espèces, 29 talents |
| Jouables sans code neuf (lot A) | 62 |
| Capacités des learnsets non codées | 54 : 2 hors périmètre, 39 nouvelle, 12 exprimable, 1 à adapter |
| Talents non codés (tous emplacements) | 34 : 31 nouveau, 2 switch, à adapter, 1 exprimable |
| Objets tenus non codés sans génération dans la référence, donc Gen 9 | 6 (6 utiles en combat) ; 1 méga-gemmes hors périmètre |
| Espèces avec formes à part | 11 (hors méga) ; 4 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 906 | Poussacha | Plante |  | 41 / 42 | Engrais |  | Matourgeon |  |
| 907 | Matourgeon | Plante |  | 46 / 47 | Engrais | Poussacha | Miascarade |  |
| 908 | Miascarade | Plante/Ténèbres |  | 74 / 76 | Engrais | Matourgeon |  |  |
| 909 | Chochodile | Feu |  | 42 / 43 | Brasier |  | Crocogril |  |
| 910 | Crocogril | Feu |  | 43 / 44 | Brasier | Chochodile | Flâmigator |  |
| 911 | Flâmigator | Feu/Spectre |  | 63 / 65 | Brasier | Crocogril |  |  |
| 912 | Coiffeton | Eau |  | 36 / 37 | Torrent |  | Canarbello |  |
| 913 | Canarbello | Eau |  | 41 / 42 | Torrent | Coiffeton | Palmaval |  |
| 914 | Palmaval | Eau/Combat |  | 67 / 69 | Torrent | Canarbello |  |  |
| 915 | Gourmelet | Normal |  | 37 / 38 | Aroma-Voile |  | Fragroin, oinkologne-f (Gen 0) |  |
| 916 | Fragroin | Normal |  | 46 / 47 | Odeur Tenace **(non codé)** | Gourmelet |  | oinkologne-f (other) |
| 917 | Tissenboule | Insecte |  | 40 / 41 | Insomnia |  | Filentrappe |  |
| 918 | Filentrappe | Insecte |  | 53 / 55 | Insomnia | Tissenboule |  |  |
| 919 | Lilliterelle | Insecte |  | 29 / 30 | Essaim |  | Gambex |  |
| 920 | Gambex | Insecte/Ténèbres |  | 49 / 50 | Essaim | Lilliterelle |  |  |
| 921 | Pohm | Électrik |  | 43 / 45 | Statik |  | Pohmotte |  |
| 922 | Pohmotte | Électrik/Combat |  | 51 / 53 | Absorbe-Volt | Pohm | Pohmarmotte |  |
| 923 | Pohmarmotte | Électrik/Combat |  | 70 / 74 | Absorbe-Volt | Pohmotte |  |  |
| 924 | Compagnol | Normal |  | 42 / 44 | Fuite |  | Famignol, maushold-four (Gen 0) |  |
| 925 | Famignol | Normal |  | 52 / 55 | Garde-Ami | Compagnol |  | maushold-four (other) |
| 926 | Pâtachiot | Fée |  | 42 / 43 | Tempo Perso |  | Briochien |  |
| 927 | Briochien | Fée |  | 47 / 48 | Bien Cuit **(non codé)** | Pâtachiot |  |  |
| 928 | Olivini | Plante/Normal |  | 32 / 33 | Matinal |  | Olivado |  |
| 929 | Olivado | Plante/Normal |  | 32 / 33 | Matinal | Olivini | Arboliva |  |
| 930 | Arboliva | Plante/Normal |  | 50 / 51 | Semencier **(non codé)** | Olivado |  |  |
| 931 | Tapatoès | Normal/Vol |  | 41 / 43 | Intimidation |  |  | squawkabilly-blue (other), squawkabilly-yellow (other), squawkabilly-white (other) |
| 932 | Selutin | Roche |  | 36 / 37 | Sel Purificateur **(non codé)** |  | Amassel |  |
| 933 | Amassel | Roche |  | 40 / 42 | Sel Purificateur **(non codé)** | Selutin | Gigansel |  |
| 934 | Gigansel | Roche |  | 58 / 60 | Sel Purificateur **(non codé)** | Amassel |  |  |
| 935 | Charbambin | Feu |  | 26 / 27 | Torche |  | Carmadura, Malvalame |  |
| 936 | Carmadura | Feu/Psy |  | 59 / 61 | Torche | Charbambin |  |  |
| 937 | Malvalame | Feu/Spectre |  | 59 / 61 | Torche | Charbambin |  |  |
| 938 | Têtampoule | Électrik |  | 37 / 38 | Tempo Perso |  | Ampibidou |  |
| 939 | Ampibidou | Électrik |  | 44 / 45 | Grecharge **(non codé)** | Têtampoule |  |  |
| 940 | Zapétrel | Électrik/Vol |  | 42 / 43 | Turbine Éolienne **(non codé)** |  | Fulgulairo |  |
| 941 | Fulgulairo | Électrik/Vol |  | 46 / 47 | Turbine Éolienne **(non codé)** | Zapétrel |  |  |
| 942 | Grondogue | Ténèbres |  | 38 / 41 | Intimidation |  | Dogrino |  |
| 943 | Dogrino | Ténèbres |  | 49 / 52 | Intimidation | Grondogue |  |  |
| 944 | Gribouraigne | Poison/Normal |  | 48 / 49 | Délestage |  | Tag-Tag |  |
| 945 | Tag-Tag | Poison/Normal |  | 55 / 57 | Délestage | Gribouraigne |  |  |
| 946 | Virovent | Plante/Spectre |  | 38 / 39 | Aéroporté |  | Virevorreur |  |
| 947 | Virevorreur | Plante/Spectre |  | 41 / 42 | Aéroporté | Virovent |  |  |
| 948 | Terracool | Sol/Plante |  | 51 / 52 | Force Fongique **(non codé)** |  | Terracruel |  |
| 949 | Terracruel | Sol/Plante |  | 55 / 56 | Force Fongique **(non codé)** | Terracool |  |  |
| 950 | Craparoi | Roche |  | 51 / 52 | Courroupace **(non codé)** |  |  |  |
| 951 | Pimito | Plante |  | 33 / 34 | Chlorophylle |  | Scovilain |  |
| 952 | Scovilain | Plante/Feu |  | 53 / 55 | Chlorophylle | Pimito |  | scovillain-mega (mega) |
| 953 | Léboulérou | Insecte |  | 29 / 30 | Œil Composé |  | Bérasca |  |
| 954 | Bérasca | Insecte/Psy |  | 66 / 68 | Synchro | Léboulérou |  |  |
| 955 | Flotillon | Psy |  | 41 / 42 | Anticipation |  | Cléopsytra |  |
| 956 | Cléopsytra | Psy |  | 63 / 65 | Opportuniste **(non codé)** | Flotillon |  |  |
| 957 | Forgerette | Fée/Acier |  | 42 / 43 | Brise Moule |  | Forgella |  |
| 958 | Forgella | Fée/Acier |  | 43 / 44 | Brise Moule | Forgerette | Forgelina |  |
| 959 | Forgelina | Fée/Acier |  | 51 / 54 | Brise Moule | Forgella |  |  |
| 960 | Taupikeau | Eau |  | 36 / 37 | Poisseux |  | Triopikeau |  |
| 961 | Triopikeau | Eau |  | 39 / 41 | Poisseux | Taupikeau |  |  |
| 962 | Lestombaile | Vol/Ténèbres |  | 53 / 57 | Cœur de Coq |  |  |  |
| 963 | Dofin | Eau |  | 39 / 40 | Ignifu-Voile |  | Superdofin |  |
| 964 | Superdofin | Eau |  | 64 / 66 | Supermutation **(non codé)** | Dofin |  | palafin-hero (other) |
| 965 | Vrombi | Acier/Poison |  | 42 / 44 | Envelocape |  | Vrombotor |  |
| 966 | Vrombotor | Acier/Poison |  | 52 / 55 | Envelocape | Vrombi |  |  |
| 967 | Motorizard | Dragon/Normal |  | 50 / 53 | Mue |  |  |  |
| 968 | Ferdeter | Acier |  | 39 / 40 | Absorbe-Terre **(non codé)** |  |  |  |
| 969 | Germéclat | Roche/Poison |  | 38 / 39 | Dépôt Toxique **(non codé)** |  | Floréclat |  |
| 970 | Floréclat | Roche/Poison |  | 46 / 49 | Dépôt Toxique **(non codé)** | Germéclat |  | glimmora-mega (mega) |
| 971 | Toutombe | Spectre |  | 44 / 45 | Ramassage |  | Tomberro |  |
| 972 | Tomberro | Spectre |  | 58 / 59 | Baigne Sable | Toutombe |  |  |
| 973 | Flamenroule | Vol/Combat |  | 49 / 51 | Querelleur |  |  |  |
| 974 | Piétacé | Glace |  | 42 / 43 | Isograisse |  | Balbalèze |  |
| 975 | Balbalèze | Glace |  | 45 / 46 | Isograisse | Piétacé |  |  |
| 976 | Délestin | Eau/Psy |  | 44 / 46 | Brise Moule |  |  |  |
| 977 | Oyacata | Eau |  | 41 / 43 | Inconscient |  |  |  |
| 978 | Nigirigon | Dragon/Eau |  | 33 / 34 | Commandant **(non codé)** |  |  | tatsugiri-droopy (other), tatsugiri-stretchy (other), tatsugiri-curly-mega (mega), tatsugiri-droopy-mega (mega), tatsugiri-stretchy-mega (mega) |
| 979 | Courrousinge | Combat/Spectre |  | 82 / 84 | Esprit Vital | Colossinge (Gen 1) |  |  |
| 980 | Terraiste | Poison/Sol |  | 57 / 58 | Point Poison | wooper-paldea (Gen 0) |  |  |
| 981 | Farigiraf | Normal/Psy |  | 78 / 79 | Ruminant **(non codé)** | Girafarig (Gen 2) |  |  |
| 982 | Deusolourdo | Normal |  | 84 / 86 | Sérénité | Insolourdo (Gen 2) |  | dudunsparce-three-segment (other) |
| 983 | Scalpereur | Ténèbres/Acier |  | 58 / 61 | Acharné | Scalproie (Gen 5) |  |  |
| 984 | Fort-Ivoire | Sol/Combat |  | 57 / 58 | Paléosynthèse **(non codé)** |  |  |  |
| 985 | Hurle-Queue | Fée/Psy |  | 79 / 80 | Paléosynthèse **(non codé)** |  |  |  |
| 986 | Fongus-Furie | Plante/Ténèbres |  | 49 / 51 | Paléosynthèse **(non codé)** |  |  |  |
| 987 | Flotte-Mèche | Spectre/Fée |  | 48 / 49 | Paléosynthèse **(non codé)** |  |  |  |
| 988 | Rampe-Ailes | Insecte/Combat |  | 56 / 57 | Paléosynthèse **(non codé)** |  |  |  |
| 989 | Pelage-Sablé | Électrik/Sol |  | 53 / 54 | Paléosynthèse **(non codé)** |  |  |  |
| 990 | Roue-de-Fer | Sol/Acier |  | 51 / 52 | Charge Quantique **(non codé)** |  |  |  |
| 991 | Hotte-de-Fer | Glace/Eau |  | 38 / 41 | Charge Quantique **(non codé)** |  |  |  |
| 992 | Paume-de-Fer | Combat/Électrik |  | 55 / 56 | Charge Quantique **(non codé)** |  |  |  |
| 993 | Têtes-de-Fer | Ténèbres/Vol |  | 55 / 56 | Charge Quantique **(non codé)** |  |  |  |
| 994 | Mite-de-Fer | Feu/Poison |  | 51 / 52 | Charge Quantique **(non codé)** |  |  |  |
| 995 | Épine-de-Fer | Roche/Électrik |  | 75 / 76 | Charge Quantique **(non codé)** |  |  |  |
| 996 | Frigodo | Dragon/Glace |  | 31 / 32 | Thermodynamique **(non codé)** |  | Cryodo |  |
| 997 | Cryodo | Dragon/Glace |  | 35 / 36 | Thermodynamique **(non codé)** | Frigodo | Glaivodo |  |
| 998 | Glaivodo | Dragon/Glace |  | 54 / 56 | Thermodynamique **(non codé)** | Cryodo |  | baxcalibur-mega (mega) |
| 999 | Mordudor | Spectre |  | 17 / 18 | Phobique |  | Gromago | gimmighoul-roaming (other) |
| 1000 | Gromago | Acier/Spectre |  | 44 / 46 | Corps en Or **(non codé)** | Mordudor |  |  |
| 1001 | Chongjian | Ténèbres/Plante |  | 49 / 52 | Bois du Fléau **(non codé)** |  |  |  |
| 1002 | Baojian | Ténèbres/Glace |  | 42 / 45 | Épée du Fléau **(non codé)** |  |  |  |
| 1003 | Dinglu | Ténèbres/Sol |  | 43 / 46 | Urne du Fléau **(non codé)** |  |  |  |
| 1004 | Yuyu | Ténèbres/Feu |  | 43 / 46 | Perles du Fléau **(non codé)** |  |  |  |
| 1005 | Rugit-Lune | Dragon/Ténèbres |  | 66 / 68 | Paléosynthèse **(non codé)** |  |  |  |
| 1006 | Garde-de-Fer | Fée/Combat |  | 79 / 80 | Charge Quantique **(non codé)** |  |  |  |
| 1007 | Koraidon | Combat/Dragon |  | 70 / 72 | Pouls Orichalque **(non codé)** |  |  |  |
| 1008 | Miraidon | Électrik/Dragon |  | 54 / 56 | Moteur à Hadrons **(non codé)** |  |  |  |
| 1009 | Serpente-Eau | Eau/Dragon |  | 51 / 53 | Paléosynthèse **(non codé)** |  |  |  |
| 1010 | Vert-de-Fer | Plante/Psy |  | 54 / 57 | Charge Quantique **(non codé)** |  |  |  |
| 1011 | Pomdramour | Plante/Dragon |  | 39 / 41 | Nectar Mielleux **(non codé)** | Verpom (Gen 8) | Pomdorochi |  |
| 1012 | Poltchageist | Plante/Spectre |  | 37 / 38 | Aux Petits Soins **(non codé)** |  | Théffroyable | poltchageist-artisan (other) |
| 1013 | Théffroyable | Plante/Spectre |  | 39 / 41 | Aux Petits Soins **(non codé)** | Poltchageist |  | sinistcha-masterpiece (other) |
| 1014 | Félicanis | Poison/Combat |  | 64 / 65 | Chaîne Toxique **(non codé)** |  |  |  |
| 1015 | Fortusimia | Poison/Psy |  | 54 / 56 | Chaîne Toxique **(non codé)** |  |  |  |
| 1016 | Favianos | Poison/Fée |  | 62 / 63 | Chaîne Toxique **(non codé)** |  |  |  |
| 1017 | Ogerpon | Plante |  | 59 / 62 | Acharné |  |  | ogerpon-wellspring, ogerpon-hearthflame, ogerpon-cornerstone (other) |
| 1018 | Pondralugon | Acier/Dragon |  | 56 / 58 | Endurance | Duralugon (Gen 8) |  |  |
| 1019 | Pomdorochi | Plante/Dragon |  | 53 / 56 | Nectar Mielleux **(non codé)** | Pomdramour |  |  |
| 1020 | Feu-Perçant | Feu/Dragon |  | 59 / 61 | Paléosynthèse **(non codé)** |  |  |  |
| 1021 | Ire-Foudre | Électrik/Dragon |  | 52 / 55 | Paléosynthèse **(non codé)** |  |  |  |
| 1022 | Roc-de-Fer | Roche/Psy |  | 47 / 49 | Charge Quantique **(non codé)** |  |  |  |
| 1023 | Chef-de-Fer | Acier/Psy |  | 47 / 49 | Charge Quantique **(non codé)** |  |  |  |
| 1025 | Pêchaminus | Poison/Spectre |  | 32 / 35 | Emprise Toxique **(non codé)** |  |  |  |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Représailles (payback) | 9 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Cataclysme (ruination) | 4 | Ténèbres | special |  | exprimable | comme Ire de la Nature | Does damage equal to 1/2 target's current HP. |
| Dernier Mot (parting-shot) | 4 | Ténèbres | status |  | nouvelle |  | Lowers target's Atk, Sp. Atk by 1. User switches. |
| Tourmente (torment) | 4 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Croque Fort (jaw-lock) | 3 | Ténèbres | physical | 80 | à adapter | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) | Prevents both user and target from switching out. |
| Ten-Danse (entrainment) | 3 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| À la Queue (quash) | 2 | Ténèbres | status |  | nouvelle |  | Forces the target to move last this turn. |
| Bombe au Sirop (syrup-bomb) | 2 | Plante | special | 60 | nouvelle |  | Target's Speed is lowered by 1 stage for 3 turns. |
| Chgt Vitesse (shift-gear) | 2 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2 and Attack by 1. |
| Dérapage (spin-out) | 2 | Acier | physical | 100 | exprimable | comme Vibrécaille | Lowers the user's Speed by 2. |
| Pico-Défense (spiky-shield) | 2 | Plante | status |  | nouvelle |  | Protects from moves. Contact: loses 1/8 max HP. |
| Prolifération (population-bomb) | 2 | Normal | physical | 20 | nouvelle |  | Hits 10 times. Each hit can miss. |
| Queulonage (shed-tail) | 2 | Normal | status |  | nouvelle |  | User takes 1/2 its max HP to pass a substitute. |
| Salaison (salt-cure) | 2 | Roche | physical | 40 | nouvelle |  | Deals 1/8 max HP each turn; 1/4 on Steel, Water. |
| Second Souffle (revival-blessing) | 2 | Normal | status |  | nouvelle |  | Revives a fainted Pokemon to 50% HP. |
| Cadeau (present) | 1 | Normal | physical |  | nouvelle |  | 40, 80, 120 power, or heals target 1/4 max HP. |
| Canon Blindé (armor-cannon) | 1 | Feu | special | 120 | exprimable | comme Close Combat | Lowers the user's Defense and Sp. Def by 1. |
| Chaîne Malsaine (malignant-chain) | 1 | Poison | special | 100 | exprimable | comme Détricanon | 50% chance to badly poison the target. |
| Chant Flamboyant (torch-song) | 1 | Feu | special | 80 | exprimable | comme Danse du Feu | 100% chance to raise the user's Sp. Atk by 1. |
| Charge Glaive (glaive-rush) | 1 | Dragon | physical | 120 | nouvelle |  | User takes sure-hit 2× damage until its next turn. |
| Danse Aquatique (aqua-step) | 1 | Eau | physical | 80 | exprimable | comme Rayon Chargé | 100% chance to raise the user's Speed by 1. |
| Décalquage (doodle) | 1 | Normal | status |  | nouvelle |  | User and ally's Abilities become target's Ability. |
| Décharnement (fillet-away) | 1 | Normal | status |  | nouvelle |  | +2 Attack, Sp. Atk, Speed for 1/2 user's max HP. |
| Double Décharge (double-shock) | 1 | Électrik | physical | 120 | nouvelle |  | User's Electric type: typeless; must be Electric. |
| Draco-Marteau (dragon-hammer) | 1 | Dragon | physical | 100 | exprimable | comme Draco-Griffe | No additional effect. |
| Fulgurayon (electro-shot) | 1 | Électrik | special | 130 | nouvelle |  | Raises Sp. Atk by 1, hits turn 2. Rain: no charge. |
| Génusection (kowtow-cleave) | 1 | Ténèbres | physical | 85 | exprimable | comme Fourbette | This move does not check accuracy. |
| Grand Nettoyage (tidy-up) | 1 | Normal | status |  | nouvelle |  | User +1 Atk, Spe. Clears all substitutes/hazards. |
| Habanerage (spicy-extract) | 1 | Plante | status |  | nouvelle |  | Raises target's Atk by 2 and lowers its Def by 2. |
| Hydrovapeur (hydro-steam) | 1 | Eau | special | 80 | nouvelle |  | During Sun: 1.5× damage instead of half. |
| Hyperceuse (hyper-drill) | 1 | Normal | physical | 120 | nouvelle |  | Bypasses protection without breaking it. |
| Lame en Peine (bitter-blade) | 1 | Feu | physical | 90 | exprimable | comme Vole-Vie | User recovers 50% of the damage dealt. |
| Lame Psychique (psyblade) | 1 | Psy | physical | 80 | nouvelle |  | During Electric Terrain: 1.5× power. |
| Lame Puissante (mighty-cleave) | 1 | Roche | physical | 95 | nouvelle |  | Bypasses protection without breaking it. |
| Lame Tachyonique (tachyon-cutter) | 1 | Acier | special | 50 | nouvelle |  | Hits twice. This move does not check accuracy. |
| Laser Hasard (fickle-beam) | 1 | Dragon | special | 80 | nouvelle |  | Has a 30% chance this move's power is doubled. |
| Lumino-Impact (lumina-crash) | 1 | Psy | special | 80 | exprimable | comme Lumi-Éclat | 100% chance to lower the target's Sp. Def by 2. |
| Magie Florale (flower-trick) | 1 | Plante | physical | 70 | nouvelle |  | Always results in a critical hit; no accuracy check. |
| Marteau Mastoc (gigaton-hammer) | 1 | Acier | physical | 160 | nouvelle |  | Cannot be selected the turn after it's used. |
| Massue Liane (ivy-cudgel) | 1 | Plante | physical | 100 | nouvelle |  | High critical hit ratio. Type depends on user's form. |
| Mortier Matcha (matcha-gotcha) | 1 | Plante | special | 80 | nouvelle |  | 20% burn. Recovers 50% dmg dealt. Thaws foe(s). |
| Nitro Crash (collision-course) | 1 | Combat | physical | 100 | nouvelle |  | Deals 1.3333× damage with supereffective hits. |
| Piège de Fil (silk-trap) | 1 | Insecte | status |  | nouvelle |  | Protects from damaging attacks. Contact: -1 Spe. |
| Plat du Jour (order-up) | 1 | Dragon | physical | 80 | nouvelle |  | Curly/Droopy/Stretchy eaten: +1 Atk/Def/Spe. |
| Poing Sonique (jet-punch) | 1 | Eau | physical | 60 | exprimable | comme Aqua-Jet | Usually goes first. |
| Rempart Brûlant (burning-bulwark) | 1 | Feu | status |  | nouvelle |  | Protects from damaging attacks. Contact: burn. |
| Ruée d'Or (make-it-rain) | 1 | Acier | special | 120 | nouvelle |  | Lowers the user's Sp. Atk by 1. Hits foe(s). |
| Toupie Éclat (mortal-spin) | 1 | Poison | physical | 30 | nouvelle |  | Poisons foes, frees user from hazards/bind/leech. |
| Triple Plongeon (triple-dive) | 1 | Eau | physical | 35 | nouvelle |  | Hits 3 times. |
| Turbo Volt (electro-drift) | 1 | Électrik | special | 100 | nouvelle |  | Deals 1.3333× damage with supereffective hits. |
| Vif Éclair (thunderclap) | 1 | Électrik | special | 70 | exprimable | comme Coup Bas | Usually goes first. Fails if target is not attacking. |
| Voile Aurore (aurora-veil) | 1 | Glace | status |  | nouvelle |  | For 5 turns, damage to allies halved. Snow only. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 9 | mécanique à concevoir |
| Dernier Mot (parting-shot) | 4 | mécanique à concevoir ; son |
| Tourmente (torment) | 4 | mécanique à concevoir |
| Croque Fort (jaw-lock) | 3 | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) |
| Ten-Danse (entrainment) | 3 | mécanique à concevoir |
| À la Queue (quash) | 2 | mécanique à concevoir |
| Bombe au Sirop (syrup-bomb) | 2 | mécanique à concevoir ; projectile |
| Chgt Vitesse (shift-gear) | 2 | mécanique à concevoir |
| Dérapage (spin-out) | 2 | cible autre que celle du jumeau (normal, jumeau allAdjacentFoes) |
| Pico-Défense (spiky-shield) | 2 | mécanique à concevoir ; priorité +4 |
| Prolifération (population-bomb) | 2 | mécanique à concevoir ; tranchant ; coups multiples |
| Queulonage (shed-tail) | 2 | mécanique à concevoir |
| Salaison (salt-cure) | 2 | mécanique à concevoir |
| Second Souffle (revival-blessing) | 2 | mécanique à concevoir |
| Cadeau (present) | 1 | mécanique à concevoir |
| Chant Flamboyant (torch-song) | 1 | son |
| Charge Glaive (glaive-rush) | 1 | mécanique à concevoir |
| Décalquage (doodle) | 1 | mécanique à concevoir |
| Décharnement (fillet-away) | 1 | mécanique à concevoir |
| Double Décharge (double-shock) | 1 | mécanique à concevoir |
| Fulgurayon (electro-shot) | 1 | mécanique à concevoir ; 2 tours |
| Génusection (kowtow-cleave) | 1 | tranchant |
| Grand Nettoyage (tidy-up) | 1 | mécanique à concevoir |
| Habanerage (spicy-extract) | 1 | mécanique à concevoir |
| Hydrovapeur (hydro-steam) | 1 | mécanique à concevoir |
| Hyperceuse (hyper-drill) | 1 | mécanique à concevoir |
| Lame en Peine (bitter-blade) | 1 | tranchant |
| Lame Psychique (psyblade) | 1 | mécanique à concevoir ; tranchant |
| Lame Puissante (mighty-cleave) | 1 | mécanique à concevoir ; tranchant |
| Lame Tachyonique (tachyon-cutter) | 1 | mécanique à concevoir ; tranchant |
| Laser Hasard (fickle-beam) | 1 | mécanique à concevoir |
| Magie Florale (flower-trick) | 1 | mécanique à concevoir |
| Marteau Mastoc (gigaton-hammer) | 1 | mécanique à concevoir |
| Massue Liane (ivy-cudgel) | 1 | mécanique à concevoir |
| Mortier Matcha (matcha-gotcha) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Nitro Crash (collision-course) | 1 | mécanique à concevoir |
| Piège de Fil (silk-trap) | 1 | mécanique à concevoir ; priorité +4 |
| Plat du Jour (order-up) | 1 | mécanique à concevoir |
| Poing Sonique (jet-punch) | 1 | priorité +1 |
| Rempart Brûlant (burning-bulwark) | 1 | mécanique à concevoir ; priorité +4 |
| Ruée d'Or (make-it-rain) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Toupie Éclat (mortal-spin) | 1 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Triple Plongeon (triple-dive) | 1 | mécanique à concevoir ; coups multiples |
| Turbo Volt (electro-drift) | 1 | mécanique à concevoir |
| Vif Éclair (thunderclap) | 1 | priorité +1 |
| Voile Aurore (aurora-veil) | 1 | mécanique à concevoir ; cible : côté allié |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Charge Quantique (quark-drive) | nouveau | Roue-de-Fer, Hotte-de-Fer, Paume-de-Fer, Têtes-de-Fer, Mite-de-Fer, Épine-de-Fer, Garde-de-Fer, Vert-de-Fer, Roc-de-Fer, Chef-de-Fer |  | Raises highest stat on Electric Terrain, or if holding Booster Energy. |
| Paléosynthèse (protosynthesis) | nouveau | Fort-Ivoire, Hurle-Queue, Fongus-Furie, Flotte-Mèche, Rampe-Ailes, Pelage-Sablé, Rugit-Lune, Serpente-Eau, Feu-Perçant, Ire-Foudre |  | Raises highest stat in harsh sunlight, or if holding Booster Energy. |
| Chaîne Toxique (toxic-chain) | nouveau | Félicanis, Fortusimia, Favianos |  | May cause bad poisoning when the Pokémon hits an opponent with a move. |
| Sel Purificateur (purifying-salt) | nouveau | Selutin, Amassel, Gigansel |  | Protects from status conditions and halves damage from Ghost-type moves. |
| Thermodynamique (thermal-exchange) | nouveau | Frigodo, Cryodo, Glaivodo |  | Raises Attack when hit by a Fire-type move. Cannot be burned. |
| Aux Petits Soins (hospitality) | nouveau | Poltchageist, Théffroyable |  | When a Pokémon with Hospitality enters a battle, it restores HP for an ally by 25%. |
| Dépôt Toxique (toxic-debris) | nouveau | Germéclat, Floréclat |  | Scatters poison spikes at the feet of the opposing team when the Pokémon takes damage from physical moves. |
| Force Fongique (mycelium-might) | nouveau | Terracool, Terracruel |  | Status moves go last, but are not affected by the opponent's ability. |
| Nectar Mielleux (supersweet-syrup) | nouveau | Pomdramour, Pomdorochi |  | Once per battle, when a Pokémon with Supersweet Syrup enters the battle, it lowers the evasion stat of all adjacent opponents by one stage.  |
| Turbine Éolienne (wind-power) | nouveau | Zapétrel, Fulgulairo |  | When hit by a wind move, the power of the next Electric-type move it uses is doubled. |
| Absorbe-Terre (earth-eater) | nouveau | Ferdeter |  | Restores HP when hit by a Ground-type move. |
| Bien Cuit (well-baked-body) | nouveau | Briochien |  | Immune to Fire-type moves, and Defense is sharply boosted. |
| Bois du Fléau (tablets-of-ruin) | nouveau | Chongjian |  | Lowers Attack of all Pokémon except itself. |
| Commandant (commander) | nouveau | Nigirigon |  | Goes inside the mouth of an ally Dondozo if one is on the field. |
| Corps en Or (good-as-gold) | nouveau | Gromago |  | Gives immunity to status moves. |
| Courroupace (anger-shell) | nouveau | Craparoi |  | When the Pokémon's HP drops below half, Anger Shell lowers its Defense and Special Defense but its Attack, Special Attack and Speed are raised. |
| Emprise Toxique (poison-puppeteer) | nouveau | Pêchaminus |  | Pokémon poisoned by Pecharunt's moves will also become confused. |
| Épée du Fléau (sword-of-ruin) | nouveau | Baojian |  | Lowers Defense of all Pokémon except itself. |
| Grecharge (electromorphosis) | nouveau | Ampibidou |  | When hit by an attack, the power of the next Electric-type move it uses is doubled. |
| Moteur à Hadrons (hadron-engine) | nouveau | Miraidon |  | Creates an Electric Terrain when entering battle, and boosts Special Attack while active. |
| Odeur Tenace (lingering-aroma) | nouveau | Fragroin |  | Contact changes the attacker's Ability to Lingering Aroma. |
| Opportuniste (opportunist) | nouveau | Cléopsytra |  | Copies stat boosts by the opponent. |
| Perles du Fléau (beads-of-ruin) | nouveau | Yuyu |  | Lowers Special Defense of all Pokémon except itself. |
| Pouls Orichalque (orichalcum-pulse) | nouveau | Koraidon |  | Turns the sunlight harsh when entering battle, and boosts Attack while active. |
| Ruminant (cud-chew) | nouveau | Farigiraf |  | Causes the Pokémon to reuse an already consumed Berry at the end of the next turn. |
| Semencier (seed-sower) | nouveau | Arboliva |  | Turns the ground into Grassy Terrain when the Pokémon is hit by an attack. |
| Supermutation (zero-to-hero) | switch, à adapter | Superdofin |  | Transforms into its Hero Form when switching out. |
| Urne du Fléau (vessel-of-ruin) | nouveau | Dinglu |  | Lowers Special Attack of all Pokémon except itself. |
| Chien de Garde (guard-dog) | switch, à adapter |  | Dogrino, Félicanis | Boosts Attack if intimidated, and prevents being forced to switch out. |
| Armure Caudale (armor-tail) | nouveau |  | Farigiraf | Prevents the opponent from using any moves that have priority, such as Quick Attack. |
| Collab (costar) | nouveau |  | Flamenroule | Copies ally's stat changes on entering battle. |
| Général Suprême (supreme-overlord) | nouveau |  | Scalpereur | Attack and Special Attack are boosted for each party Pokémon that has been defeated. |
| Porte-Roche (rocky-payload) | exprimable (comme Transistor) |  | Lestombaile | Powers up Rock-type moves. |

### Objets tenus non codés (sans génération dans la référence, donc Gen 9)

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Énergie Booster (booster-energy) | utile en combat |  |  |
| Feuille Copieuse (mirror-herb) | utile en combat |  |  |
| Garde-Talent (ability-shield) | utile en combat |  |  |
| Masque de la Pierre (cornerstone-mask) | utile en combat |  |  |
| Masque du Fourneau (hearthflame-mask) | utile en combat |  |  |
| Masque du Puits (wellspring-mask) | utile en combat |  |  |

### Évolutions croisées avec les générations précédentes

- Colossinge (Gen 1) → Courrousinge
- wooper-paldea (Gen 0) → Terraiste
- Girafarig (Gen 2) → Farigiraf
- Insolourdo (Gen 2) → Deusolourdo
- Scalproie (Gen 5) → Scalpereur
- Verpom (Gen 8) → Pomdramour
- Duralugon (Gen 8) → Pondralugon
- Gourmelet → oinkologne-f (Gen 0) (pré-évolution d'une espèce existante)
- Compagnol → maushold-four (Gen 0) (pré-évolution d'une espèce existante)

Espèces du roster qui cessent d'être « dernière évolution » : Colossinge, Girafarig, Insolourdo, Scalproie, Duralugon. `final-evolution-stage.ts` suit sans édition ; les tirages graine des tests changent.

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 120 ; extraits dans `assets-src/sprites/pokemon` : 0 / 120.
- Sonde PMDCollab : 101 / 120 présentes ; absentes : Tapatoès, Grondogue, Dogrino, Gribouraigne, Virevorreur, Terracruel, Craparoi, Bérasca, Cléopsytra, Flamenroule, Fongus-Furie, Têtes-de-Fer, Mordudor, Chongjian, Baojian, Miraidon, Félicanis, Roc-de-Fer, Chef-de-Fer.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : Olivado (Walk, Attack, Hurt, Sleep, Faint), Tag-Tag (Walk, Attack, Hurt, Sleep, Faint), Terracool (Attack, Hurt, Faint), Ferdeter (Hurt, Faint), Roue-de-Fer (Walk, Attack, Hurt, Faint), Dinglu (Walk, Attack, Hurt, Sleep, Faint), Feu-Perçant (Walk, Attack, Hurt, Sleep, Faint), Ire-Foudre (Walk, Attack, Hurt, Faint), Pêchaminus (Attack, Faint).
- Sans K.O. (Faint) : 93 / 101, état normal du pipeline.

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 62 espèces |
| B | Talents de base manquants : Charge Quantique, Paléosynthèse, Chaîne Toxique, Sel Purificateur, Thermodynamique, Aux Petits Soins, Dépôt Toxique, Force Fongique, Nectar Mielleux, Turbine Éolienne, Absorbe-Terre, Bien Cuit, Bois du Fléau, Commandant, Corps en Or, Courroupace, Emprise Toxique, Épée du Fléau, Grecharge, Moteur à Hadrons, Odeur Tenace, Opportuniste, Perles du Fléau, Pouls Orichalque, Ruminant, Semencier, Supermutation, Urne du Fléau | 29 talents, 58 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 12 capacités |
| C2 | Capacités nouvelles ou à adapter | 40 capacités (39 nouvelle, 1 à adapter) |
| D | Talents des autres emplacements | 5 talents (1 switch, à adapter, 3 nouveau, 1 exprimable) |
| E | Cas particuliers : espèces sous le seuil, formes à part | 0 espèces, 11 à formes |
| F | Objets tenus utiles en combat | 6 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Scovilain, Floréclat, Nigirigon, Glaivodo.

Hors périmètre, non comptés : 1 méga-gemme.

## Décidé avec l'humain (par analogie avec les plans 257 à 264, 2026-12-09)

1. Ordre : A, B, C1, puis D et F, un commit WIP local et un `/ci-gate fast` par lot. C2 et E attendent Michaël.
2. Formes à part : forme de base seule.
3. Taille de `sprites.bin` notée à chaque lot.

## Taille de sprites.bin

| Étape | Taille |
|---|---|
| Départ (fin de la 8G) | 205,6 Mo |
| Lot A (54 espèces) | 217,3 Mo (+11,7 Mo) |
| Lot B (46 espèces) | 227,5 Mo (+10,2 Mo) |

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **Espèces sans sprite PMDCollab** (Tapatoès, Grondogue, Dogrino, Gribouraigne, Virevorreur,
   Terracruel, Craparoi, Bérasca, Cléopsytra, Flamenroule, Fongus-Furie, Têtes-de-Fer, Mordudor,
   Chongjian, Baojian, Miraidon, Félicanis, Roc-de-Fer, Chef-de-Fer) : les laisser hors du jeu comme en
   8G ? Défaut : oui.
2. **Terapagos** : le laisser hors du jeu, son talent et ses formes tenant à une mécanique hors
   périmètre ? Défaut : oui.
3. **Formes régionales de Paldea** hors périmètre : Terraiste entre sans pré-évolution régionale, lot E
   non fait. Garder ainsi ? Défaut : oui.
4. **Talents sans porteur au roster** (Bois et Épée du Fléau, Moteur à Hadrons, Courroupace, Chien de
   Garde, Collab) : garder le code testé, prêt pour un sprite futur ? Défaut : oui.
5. **Talents sans effet pour l'instant** : Aux Petits Soins, Supermutation, Commandant, Ruminant,
   Opportuniste, Force Fongique, Armure Caudale, Emprise Toxique, Collab. Les garder en marqueurs ?
   Défaut : oui, chacun attend une brique absente.
6. **Lectures tactiques** : Fléaux à 2 cases, alliés compris ; Paléosynthèse et Charge Quantique lues
   après le jet (un pic de Vitesse ne donne rien), Énergie Booster active tant qu'elle est tenue (canon :
   consommée) ; Charge Quantique lit le Champ Électrifié sous la case du porteur ; Moteur à Hadrons sans
   bonus d'Atq. Spé. ; Dépôt Toxique pose les Pics Toxik sous l'attaquant ; Nectar Mielleux une fois aux
   adversaires adjacents ; Semencier pose le Champ Herbu autour du porteur ; Général Suprême recompte les
   alliés K.O. à chaque coup ; Chien de Garde garde son Atq. +1. Garder ? Défaut : oui.
7. **Capacités** : Canon Blindé en ligne de 3, Chaîne Malsaine à 2 cases, Chant Flamboyant et Vif Éclair à
   3 cases, Danse Aquatique et Poing Sonique en ruée de 2. Garder ? Défaut : oui.
8. **Objets laissés de côté** : Bouclier Talent (garde à poser dans les 9 changements de talent), Herbe
   Miroir (aucun crochet « l'adversaire monte une stat »), Masques d'Ogerpon (formes). Garder ainsi ?
   Défaut : oui.

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées,
talents et objets connus). Port du worktree : 5219.

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites de Paldea : Miascarade contre Flâmigator, attente, marche et attaque animées.
   `pnpm dev:sandbox '{"pokemon":"meowscarada","moves":["tackle"],"dummyPokemon":"skeledirge"}'`
2. Paléosynthèse (question 6) : au soleil, Fort-Ivoire frappe plus fort (prévisionnel comparé sans `"weather"`).
   `pnpm dev:sandbox '{"pokemon":"great-tusk","moves":["tackle"],"weather":"sun","dummyPokemon":"dummy"}'`
3. Perles du Fléau (question 6) : Yuyu frappe fort en spécial, Déf. Spé. du mannequin ×0,75.
   `pnpm dev:sandbox '{"pokemon":"chi-yu","moves":["ember"],"dummyPokemon":"dummy"}'`
4. Dépôt Toxique (question 6) : Charge sur Floréclat pose des Pics Toxik sous Scalpereur.
   `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["tackle"],"dummyPokemon":"glimmora"}'`
5. Corps en Or : Rugissement de Scalpereur sur Gromago est sans effet.
   `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["growl"],"dummyPokemon":"gholdengo"}'`

### Lot A (54 espèces)

- A1. `pnpm dev`, constructeur d'équipe : les espèces de Paldea apparaissent (Poussacha, Chochodile, Coiffeton,
  Miascarade, Flâmigator, Palmaval), portrait et nom FR ; Tapatoès et Miraidon (pas de sprite) sont absents.
- A2. Combat Paldea : `pnpm dev:sandbox '{"pokemon":"meowscarada","moves":["tackle"],"dummyPokemon":"skeledirge"}'`

### Lot B (28 talents, 46 espèces)

- B1. Sel Purificateur : Gigansel encaisse deux fois moins de Ball’Ombre. `pnpm dev:sandbox '{"pokemon":"gholdengo","moves":["shadow-ball"],"dummyPokemon":"garganacl"}'`
- B2. Corps en Or : Rugissement sur Gromago est sans effet (lancé par Scalpereur). `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["growl"],"dummyPokemon":"gholdengo"}'`
- B3. Thermodynamique : Flammèche sur Glaivodo lui donne Atq. +1. `pnpm dev:sandbox '{"pokemon":"skeledirge","moves":["ember"],"dummyPokemon":"baxcalibur"}'`
- B4. Dépôt Toxique : Charge sur Floréclat pose des Pics Toxik sous l'attaquant. `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["tackle"],"dummyPokemon":"glimmora"}'`
- B5. Absorbe-Terre : Tir de Boue soigne Ferdeter. `pnpm dev:sandbox '{"pokemon":"great-tusk","moves":["mud-shot"],"dummyPokemon":"orthworm"}'`
- B6. Bien Cuit : Flammèche sur Briochien est sans effet, Déf. +2. `pnpm dev:sandbox '{"pokemon":"skeledirge","moves":["ember"],"dummyPokemon":"dachsbun"}'`
- B7. Turbine Éolienne : Tornade sur Zapétrel le charge (prochaine capacité Électrik ×2). `pnpm dev:sandbox '{"pokemon":"kilowattrel","moves":["gust"],"dummyPokemon":"wattrel"}'`
- B8. Odeur Tenace : Charge sur Fragroin passe le talent au lanceur. `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["tackle"],"dummyPokemon":"oinkologne"}'`
- B9. Pouls Orichalque : Koraidon pose le soleil au début du combat. `pnpm dev:sandbox '{"pokemon":"koraidon","moves":["tackle"],"dummyPokemon":"dummy"}'`
- B10. Perles du Fléau : Yuyu frappe fort en spécial (Déf. Spé. du mannequin ×0,75). `pnpm dev:sandbox '{"pokemon":"chi-yu","moves":["ember"],"dummyPokemon":"dummy"}'`
- B11. Semencier : Charge sur Arboliva pose un Champ Herbu autour de lui. `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["tackle"],"dummyPokemon":"arboliva"}'`
- B12. Paléosynthèse : Fort-Ivoire au soleil frappe plus fort. `pnpm dev:sandbox '{"pokemon":"great-tusk","moves":["tackle"],"weather":"sun","dummyPokemon":"dummy"}'`

### Lot C1 (12 capacités)

- C1. Cataclysme, moitié des PV à 3 cases. `pnpm dev:sandbox '{"pokemon":"chi-yu","moves":["ruination"],"dummyPokemon":"dummy"}'`
- C2. Canon Blindé (ligne de 3, Déf. et Déf. Spé. -1) et Chant Flamboyant (Atq. Spé. +1). `pnpm dev:sandbox '{"pokemon":"skeledirge","moves":["armor-cannon","torch-song"],"dummyPokemon":"dummy"}'`
- C3. Danse Aquatique (ruée, Vit. +1) et Poing Sonique (ruée). `pnpm dev:sandbox '{"pokemon":"quaquaval","moves":["aqua-step","jet-punch"],"dummyPokemon":"dummy"}'`
- C4. Génusection, ne rate jamais. `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["kowtow-cleave"],"dummyPokemon":"dummy"}'`
- C5. Dérapage (Vit. -2), Chaîne Malsaine (poison grave), Lame en Peine (soin), Lumino-Impact (Déf. Spé. -2), Draco-Marteau, Vif Éclair (échoue sur une cible passive). `pnpm dev:sandbox '{"pokemon":"iron-valiant","moves":["spin-out","malignant-chain","bitter-blade","lumina-crash"],"dummyPokemon":"dummy"}'`

### Lot D (5 talents)

- D1. Porte-Roche : Lestombaile, Jet-Pierres ×1,5. `pnpm dev:sandbox '{"pokemon":"bombirdier","moves":["rock-throw"],"dummyPokemon":"dummy"}'`
- D2. Chien de Garde : face à un mannequin à Intimidation, l'Attaque monte. `pnpm dev:sandbox '{"pokemon":"kingambit","moves":["tackle"],"playerAbility":"guard-dog","dummyPokemon":"dummy","dummyAbility":"intimidate"}'`
- D3. Général Suprême : demande un combat d'équipe avec des alliés K.O., pas la sandbox.

### Lot F (1 objet)

- F1. Énergie Booster : Fort-Ivoire tenant l'objet frappe plus fort sans soleil. `pnpm dev:sandbox '{"pokemon":"great-tusk","moves":["tackle"],"heldItem":"booster-energy","dummyPokemon":"dummy"}'`

## Critères de fin (par lot)

- A : l'inventaire donne « Déjà au roster » = espèces du lot A avec sprite, 0 nom manquant ; `/ci-gate fast` vert.
- B : « Talent de base non codé : 0 espèces » (hors espèces sans sprite et Terapagos).
- C1, D, F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et sort de l'inventaire.
- Fin de la 9G (hors C2 et E) : `/ci-gate full` vert.

## Fait

- Avant le lot A : Effilochage respecte Flora-Voile (test rouge puis correction, ligne retirée de
  `.claude/deferred-findings.md`) ; lignes d'inventaire hors périmètre retirées des plans 260 à 264.
- Lot A : 54 espèces au roster (bloc « Gen 9 (plan 265) » de `playable-pokemon.ts`), sprites extraits et
  empaquetés, noms FR/EN/ES. Roster : 931. `/ci-gate fast` vert.
- Lot B : 28 talents de base codés (`paradox-boost`, `ruin-system` dans le core ; le reste dans
  `ability-definitions.ts`), 26 tests dans `plan-265-talents.integration.test.ts`, descriptions adaptées dans
  `description-overrides.ts`, lignes dans `docs/abilities-system.md`. 46 espèces de plus : roster 977.
  L'inventaire donne « Talent de base non codé : 1 » (Terapagos, laissé de côté). `/ci-gate fast` vert.
- Lot C1 : 12 capacités dans `overrides/tactical.ts` (bloc « Plan 265 »), chacune sur le motif de son jumeau,
  un test par capacité dans `packages/core/src/battle/moves/<id>.test.ts` (16 tests). Capacités : 625.
- Lot D : Chien de Garde, Porte-Roche, Général Suprême (`supreme-overlord` dans le core) codés ; Armure
  Caudale et Collab en marqueurs. 5 tests de plus dans `plan-265-talents.integration.test.ts`.
- Lot F : Énergie Booster (lue par `paradox-boost`). Les 5 autres objets attendent (« À valider », point 8).
  `sprites.bin` inchangé (227,5 Mo). `/ci-gate fast` vert : 6235 unitaires, 930 intégration.
- Fin de la 9G (hors C2 et E) : `/ci-gate full` vert : 6235 unitaires, 930 intégration, 23 scénarios, 675 e2e.
