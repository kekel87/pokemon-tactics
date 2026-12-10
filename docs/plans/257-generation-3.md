# Plan 257 : 3e génération (Hoenn, n° 252 à 386) dans le mode Combat

**Statut** : done (lots A, B, C1, D et F intégrés le 2026-12-09, 63cfece4 ; C2 et E restent ouverts)

**Ouvert le** : 2026-12-08.
**Bloque la release ?** : non.
**Routine** : skill `/generation 3` ; cet inventaire sort de `pnpm generation:inventory 3 --sprites`.

## Ce que tu verras à l'écran

- Dans le sélecteur de Pokémon, un onglet « Gen 3 » avec les espèces de Hoenn : portrait, nom FR, types ; on peut
  les mettre dans une équipe et les jouer en combat.
- Chaque espèce arrive avec un jeu de capacités déjà fourni (de 6 à 92 selon l'espèce) et son talent de base ;
  les talents ou capacités pas encore codés n'apparaissent pas dans les menus.
- Les liens avec les générations déjà là fonctionnent : Azurill devant Marill, Okéoké devant Qulbutoké.
- Le téléchargement de départ grossit encore : environ +37 Mo pour 135 espèces (règle de trois sur la 2G, qui a
  fait passer `sprites.bin` de 35,8 à 63,4 Mo pour 100 espèces), soit autour de 100 Mo.

## Inventaire (`pnpm generation:inventory 3`, 2026-12-08)

Référence : `packages/data/reference/pokemon.json`, 135 espèces de Gen 3 (n° 252 à 386). Roster actuel : 250 entrées, générations 1, 2. Codés : 535 capacités, 132 talents, 119 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 3 | 135 (73 sans pré-évolution, 62 évolutions, 10 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 135 (de 6 à 92) |
| Sous le seuil de 4 | 0 |
| Talent de base non codé | 12 espèces, 9 talents |
| Jouables sans code neuf (lot A) | 123 |
| Capacités des learnsets non codées | 44 : 1 hors périmètre, 20 nouvelle, 1 à adapter, 22 exprimable |
| Talents non codés (tous emplacements) | 19 : 14 nouveau, 5 exprimable |
| Objets tenus non codés datés Gen 3 dans la référence | 18 (11 utiles en combat) |
| Espèces avec formes à part | 6 (hors méga) ; 21 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 252 | Arcko | Plante |  | 50 / 52 | Engrais |  | Massko |  |
| 253 | Massko | Plante |  | 57 / 59 | Engrais | Arcko | Jungko |  |
| 254 | Jungko | Plante |  | 87 / 90 | Engrais | Massko |  | sceptile-mega (mega) |
| 255 | Poussifeu | Feu |  | 44 / 45 | Brasier |  | Galifeu |  |
| 256 | Galifeu | Feu/Combat |  | 59 / 60 | Brasier | Poussifeu | Braségali |  |
| 257 | Braségali | Feu/Combat |  | 87 / 88 | Brasier | Galifeu |  | blaziken-mega (mega) |
| 258 | Gobou | Eau |  | 43 / 44 | Torrent |  | Flobio |  |
| 259 | Flobio | Eau/Sol |  | 52 / 53 | Torrent | Gobou | Laggron |  |
| 260 | Laggron | Eau/Sol |  | 85 / 86 | Torrent | Flobio |  | swampert-mega (mega) |
| 261 | Medhyèna | Ténèbres |  | 45 / 46 | Fuite |  | Grahyèna |  |
| 262 | Grahyèna | Ténèbres |  | 49 / 50 | Intimidation | Medhyèna |  |  |
| 263 | Zigzaton | Normal |  | 49 / 49 | Ramassage |  | Linéon | zigzagoon-galar (regional) |
| 264 | Linéon | Normal |  | 59 / 59 | Ramassage | Zigzaton |  | linoone-galar (regional) |
| 265 | Chenipotte | Insecte |  | 6 / 6 | Écran Poudre |  | Armulys, Blindalys |  |
| 266 | Armulys | Insecte |  | 8 / 8 | Mue | Chenipotte | Charmillon |  |
| 267 | Charmillon | Insecte/Vol |  | 50 / 53 | Essaim | Armulys |  |  |
| 268 | Blindalys | Insecte |  | 8 / 8 | Mue | Chenipotte | Papinox |  |
| 269 | Papinox | Insecte/Poison |  | 50 / 52 | Écran Poudre | Blindalys |  |  |
| 270 | Nénupiot | Eau/Plante |  | 44 / 45 | Glissade |  | Lombre |  |
| 271 | Lombre | Eau/Plante |  | 60 / 61 | Glissade | Nénupiot | Ludicolo |  |
| 272 | Ludicolo | Eau/Plante |  | 68 / 69 | Glissade | Lombre |  |  |
| 273 | Grainipiot | Plante |  | 42 / 44 | Chlorophylle |  | Pifeuil |  |
| 274 | Pifeuil | Plante/Ténèbres |  | 67 / 70 | Chlorophylle | Grainipiot | Tengalice |  |
| 275 | Tengalice | Plante/Ténèbres |  | 90 / 93 | Chlorophylle | Pifeuil |  |  |
| 276 | Nirondelle | Normal/Vol |  | 39 / 40 | Cran |  | Hélédelle |  |
| 277 | Hélédelle | Normal/Vol |  | 43 / 44 | Cran | Nirondelle |  |  |
| 278 | Goélise | Eau/Vol |  | 43 / 44 | Regard Vif |  | Bekipan |  |
| 279 | Bekipan | Eau/Vol |  | 60 / 61 | Regard Vif | Goélise |  |  |
| 280 | Tarsal | Psy/Fée |  | 61 / 62 | Synchro |  | Kirlia |  |
| 281 | Kirlia | Psy/Fée |  | 63 / 64 | Synchro | Tarsal | Gardevoir, Gallame (Gen 4) |  |
| 282 | Gardevoir | Psy/Fée |  | 89 / 90 | Synchro | Kirlia |  | gardevoir-mega (mega) |
| 283 | Arakdo | Insecte/Eau |  | 45 / 46 | Glissade |  | Maskadra |  |
| 284 | Maskadra | Insecte/Vol |  | 63 / 64 | Intimidation | Arakdo |  |  |
| 285 | Balignon | Plante |  | 39 / 40 | Pose Spore |  | Chapignon |  |
| 286 | Chapignon | Plante/Combat |  | 67 / 69 | Pose Spore | Balignon |  |  |
| 287 | Parecool | Normal |  | 55 / 56 | Absentéisme **(non codé)** |  | Vigoroth |  |
| 288 | Vigoroth | Normal |  | 79 / 80 | Esprit Vital | Parecool | Monaflèmit |  |
| 289 | Monaflèmit | Normal |  | 92 / 93 | Absentéisme **(non codé)** | Vigoroth |  |  |
| 290 | Ningale | Insecte/Sol |  | 26 / 27 | Œil Composé |  | Ninjask, Munja |  |
| 291 | Ninjask | Insecte/Vol |  | 44 / 45 | Turbo | Ningale |  |  |
| 292 | Munja | Insecte/Spectre |  | 41 / 42 | Garde Mystik **(non codé)** | Ningale |  |  |
| 293 | Chuchmur | Normal |  | 39 / 39 | Anti-Bruit |  | Ramboum |  |
| 294 | Ramboum | Normal |  | 49 / 49 | Anti-Bruit | Chuchmur | Brouhabam |  |
| 295 | Brouhabam | Normal |  | 62 / 63 | Anti-Bruit | Ramboum |  |  |
| 296 | Makuhita | Combat |  | 57 / 60 | Isograisse |  | Hariyama |  |
| 297 | Hariyama | Combat |  | 65 / 69 | Isograisse | Makuhita |  |  |
| 298 | Azurill | Normal/Fée |  | 30 / 31 | Isograisse |  | Marill (Gen 2) |  |
| 299 | Tarinor | Roche |  | 51 / 52 | Fermeté |  | Tarinorme (Gen 4) |  |
| 300 | Skitty | Normal |  | 53 / 61 | Joli Sourire |  | Delcatty |  |
| 301 | Delcatty | Normal |  | 57 / 65 | Joli Sourire | Skitty |  |  |
| 302 | Ténéfix | Ténèbres/Spectre |  | 85 / 88 | Regard Vif |  |  | sableye-mega (mega) |
| 303 | Mysdibule | Acier/Fée |  | 70 / 71 | Hyper Cutter |  |  | mawile-mega (mega) |
| 304 | Galekid | Acier/Roche |  | 41 / 42 | Fermeté |  | Galegon |  |
| 305 | Galegon | Acier/Roche |  | 45 / 46 | Fermeté | Galekid | Galeking |  |
| 306 | Galeking | Acier/Roche |  | 87 / 89 | Fermeté | Galegon |  | aggron-mega (mega) |
| 307 | Méditikka | Combat/Psy |  | 62 / 65 | Force Pure **(non codé)** |  | Charmina |  |
| 308 | Charmina | Combat/Psy |  | 82 / 85 | Force Pure **(non codé)** | Méditikka |  | medicham-mega (mega) |
| 309 | Dynavolt | Électrik |  | 41 / 41 | Statik |  | Élecsprint |  |
| 310 | Élecsprint | Électrik |  | 53 / 53 | Statik | Dynavolt |  | manectric-mega (mega) |
| 311 | Posipi | Électrik |  | 47 / 49 | Plus |  |  |  |
| 312 | Négapi | Électrik |  | 45 / 47 | Moins **(non codé)** |  |  |  |
| 313 | Muciole | Insecte |  | 57 / 59 | Lumiattirance |  |  |  |
| 314 | Lumivole | Insecte |  | 62 / 63 | Benêt |  |  |  |
| 315 | Rosélia | Plante/Poison |  | 48 / 48 | Médic Nature | Rozbouton (Gen 4) | Roserade (Gen 4) |  |
| 316 | Gloupti | Poison |  | 48 / 49 | Suintement |  | Avaltout |  |
| 317 | Avaltout | Poison |  | 65 / 67 | Suintement | Gloupti |  |  |
| 318 | Carvanha | Eau/Ténèbres |  | 47 / 48 | Peau Dure **(non codé)** |  | Sharpedo |  |
| 319 | Sharpedo | Eau/Ténèbres |  | 63 / 64 | Peau Dure **(non codé)** | Carvanha |  | sharpedo-mega (mega) |
| 320 | Wailmer | Eau |  | 42 / 42 | Ignifu-Voile |  | Wailord |  |
| 321 | Wailord | Eau |  | 47 / 48 | Ignifu-Voile | Wailmer |  |  |
| 322 | Chamallot | Feu/Sol |  | 55 / 56 | Benêt |  | Camérupt |  |
| 323 | Camérupt | Feu/Sol |  | 72 / 73 | Armumagma | Chamallot |  | camerupt-mega (mega) |
| 324 | Chartor | Feu |  | 57 / 57 | Écran Fumée **(non codé)** |  |  |  |
| 325 | Spoink | Psy |  | 54 / 56 | Isograisse |  | Groret |  |
| 326 | Groret | Psy |  | 81 / 83 | Isograisse | Spoink |  |  |
| 327 | Spinda | Normal |  | 59 / 63 | Tempo Perso |  |  |  |
| 328 | Kraknoix | Sol |  | 32 / 33 | Hyper Cutter |  | Vibraninf |  |
| 329 | Vibraninf | Sol/Dragon |  | 55 / 57 | Lévitation | Kraknoix | Libégon |  |
| 330 | Libégon | Sol/Dragon |  | 71 / 73 | Lévitation | Vibraninf |  |  |
| 331 | Cacnea | Plante |  | 59 / 62 | Voile Sable |  | Cacturne |  |
| 332 | Cacturne | Plante/Ténèbres |  | 69 / 73 | Voile Sable | Cacnea |  |  |
| 333 | Tylton | Normal/Vol |  | 45 / 46 | Médic Nature |  | Altaria |  |
| 334 | Altaria | Dragon/Vol |  | 73 / 74 | Médic Nature | Tylton |  | altaria-mega (mega) |
| 335 | Mangriff | Normal |  | 82 / 84 | Vaccin |  |  |  |
| 336 | Séviper | Poison |  | 65 / 66 | Mue |  |  |  |
| 337 | Séléroc | Roche/Psy |  | 65 / 65 | Lévitation |  |  |  |
| 338 | Solaroc | Roche/Psy |  | 68 / 68 | Lévitation |  |  |  |
| 339 | Barloche | Eau/Sol |  | 44 / 45 | Benêt |  | Barbicha |  |
| 340 | Barbicha | Eau/Sol |  | 55 / 56 | Benêt | Barloche |  |  |
| 341 | Écrapince | Eau |  | 48 / 49 | Hyper Cutter |  | Colhomard |  |
| 342 | Colhomard | Eau/Ténèbres |  | 61 / 62 | Hyper Cutter | Écrapince |  |  |
| 343 | Balbuto | Sol/Psy |  | 58 / 59 | Lévitation |  | Kaorine |  |
| 344 | Kaorine | Sol/Psy |  | 67 / 68 | Lévitation | Balbuto |  |  |
| 345 | Lilia | Roche/Plante |  | 40 / 40 | Ventouse |  | Vacilys |  |
| 346 | Vacilys | Roche/Plante |  | 50 / 50 | Ventouse | Lilia |  |  |
| 347 | Anorith | Roche/Insecte |  | 37 / 37 | Armurbaston |  | Armaldo |  |
| 348 | Armaldo | Roche/Insecte |  | 50 / 50 | Armurbaston | Anorith |  |  |
| 349 | Barpau | Eau |  | 27 / 28 | Glissade |  | Milobellus |  |
| 350 | Milobellus | Eau |  | 64 / 65 | Écaille Spéciale | Barpau |  |  |
| 351 | Morphéo | Normal |  | 37 / 37 | Météo **(non codé)** |  |  | castform-sunny (other), castform-rainy (other), castform-snowy (other) |
| 352 | Kecleon | Normal |  | 71 / 77 | Homochromie **(non codé)** |  |  |  |
| 353 | Polichombr | Spectre |  | 50 / 51 | Insomnia |  | Branette |  |
| 354 | Branette | Spectre |  | 68 / 71 | Insomnia | Polichombr |  | banette-mega (mega) |
| 355 | Skelénox | Spectre |  | 44 / 46 | Lévitation |  | Téraclope |  |
| 356 | Téraclope | Spectre |  | 55 / 57 | Pression | Skelénox | Noctunoir (Gen 4) |  |
| 357 | Tropius | Plante/Vol |  | 57 / 58 | Chlorophylle |  |  |  |
| 358 | Éoko | Psy |  | 68 / 71 | Lévitation | Korillon (Gen 4) |  | chimecho-mega (mega) |
| 359 | Absol | Ténèbres |  | 71 / 72 | Pression |  |  | absol-mega (mega), absol-mega-z (mega) |
| 360 | Okéoké | Psy |  | 8 / 8 | Marque Ombre |  | Qulbutoké (Gen 2) |  |
| 361 | Stalgamin | Glace |  | 36 / 38 | Attention |  | Oniglali, Momartik (Gen 4) |  |
| 362 | Oniglali | Glace |  | 57 / 60 | Attention | Stalgamin |  | glalie-mega (mega) |
| 363 | Obalie | Glace/Eau |  | 34 / 34 | Isograisse |  | Phogleur |  |
| 364 | Phogleur | Glace/Eau |  | 36 / 36 | Isograisse | Obalie | Kaimorse |  |
| 365 | Kaimorse | Glace/Eau |  | 48 / 48 | Isograisse | Phogleur |  |  |
| 366 | Coquiperl | Eau |  | 27 / 29 | Coque Armure |  | Serpang, Rosabyss |  |
| 367 | Serpang | Eau |  | 46 / 50 | Glissade | Coquiperl |  |  |
| 368 | Rosabyss | Eau |  | 46 / 51 | Glissade | Coquiperl |  |  |
| 369 | Relicanth | Eau/Roche |  | 56 / 56 | Glissade |  |  |  |
| 370 | Lovdisc | Eau |  | 35 / 36 | Glissade |  |  |  |
| 371 | Draby | Dragon |  | 43 / 44 | Tête de Roc |  | Drackhaus |  |
| 372 | Drackhaus | Dragon |  | 44 / 45 | Tête de Roc | Draby | Drattak |  |
| 373 | Drattak | Dragon/Vol |  | 67 / 68 | Intimidation | Drackhaus |  | salamence-mega (mega) |
| 374 | Terhal | Acier/Psy |  | 6 / 7 | Corps Sain |  | Métang |  |
| 375 | Métang | Acier/Psy |  | 58 / 59 | Corps Sain | Terhal | Métalosse |  |
| 376 | Métalosse | Acier/Psy |  | 75 / 76 | Corps Sain | Métang |  | metagross-mega (mega) |
| 377 | Regirock | Roche |  | 55 / 56 | Corps Sain |  |  |  |
| 378 | Regice | Glace |  | 46 / 47 | Corps Sain |  |  |  |
| 379 | Registeel | Acier |  | 53 / 54 | Corps Sain |  |  |  |
| 380 | Latias | Dragon/Psy |  | 76 / 78 | Lévitation |  |  | latias-mega (mega) |
| 381 | Latios | Dragon/Psy |  | 72 / 75 | Lévitation |  |  | latios-mega (mega) |
| 382 | Kyogre | Eau |  | 43 / 45 | Crachin |  |  | kyogre-primal (other) |
| 383 | Groudon | Sol |  | 67 / 69 | Sécheresse |  |  | groudon-primal (other) |
| 384 | Rayquaza | Dragon/Vol |  | 71 / 73 | Air Lock **(non codé)** |  |  | rayquaza-mega (mega) |
| 385 | Jirachi | Acier/Psy |  | 72 / 74 | Sérénité |  |  |  |
| 386 | Deoxys | Psy |  | 81 / 83 | Pression |  |  | deoxys-attack (other), deoxys-defense (other), deoxys-speed (other) |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 85 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 19 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Puissance Cachée (hidden-power) | 11 | Normal | special | 60 | à adapter | IV (inexistants dans le jeu) | Varies in type based on the user's IVs. |
| Feinte (feint-attack) | 5 | Ténèbres | physical | 60 | exprimable | comme Aéropique | This move does not check accuracy. |
| Forte-Paume (force-palm) | 5 | Combat | physical | 60 | exprimable | comme Dynamo-Poing | 30% chance to paralyze the target. |
| Astuce Force (power-trick) | 4 | Psy | status |  | nouvelle |  | Switches user's Attack and Defense stats. |
| Bang Sonique (boomburst) | 4 | Normal | special | 140 | exprimable | comme Centrifugifle | No additional effect. Hits adjacent Pokemon. |
| Tourmente (torment) | 4 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Allègement (autotomize) | 3 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2; user loses 100 kg. |
| Arrogance (power-trip) | 3 | Ténèbres | physical | 20 | exprimable | comme Force Ajoutée |  + 20 power for each of the user's stat boosts. |
| Claquoir (clamp) | 3 | Eau | physical | 35 | exprimable | comme Siphon | Traps and damages the target for 4-5 turns. |
| Feuillage (leafage) | 3 | Plante | physical | 40 | exprimable | comme Mégafouet | No additional effect. |
| Lire-Esprit (mind-reader) | 3 | Normal | status |  | exprimable | comme Verrouillage | User's next move will not miss the target. |
| Rayon Signal (signal-beam) | 3 | Insecte | special | 75 | exprimable | comme Plaquage | 10% chance to confuse the target. |
| Saisie (snatch) | 3 | Ténèbres | status |  | nouvelle |  | User steals certain support moves to use itself. |
| Séduction (captivate) | 3 | Normal | status |  | nouvelle |  | Lowers the foe(s) Sp. Atk by 2 if opposite gender. |
| Ten-Danse (entrainment) | 3 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| Assistance (assist) | 2 | Normal | status |  | nouvelle |  | Uses a random move known by a team member. |
| Clairvoyance (foresight) | 2 | Normal | status |  | nouvelle |  | Fighting, Normal hit Ghost. Evasiveness ignored. |
| Cogne (arm-thrust) | 2 | Combat | physical | 15 | exprimable | comme Charge Os | Hits 2-5 times in one turn. |
| Réveil Forcé (wake-up-slap) | 2 | Combat | physical | 70 | nouvelle |  | Power doubles if target is asleep, and wakes it. |
| Souffle Glacé (frost-breath) | 2 | Glace | special | 60 | exprimable | comme Yama Arashi | Always results in a critical hit. |
| Torgnoles (double-slap) | 2 | Normal | physical | 15 | exprimable | comme Poing Comète | Hits 2-5 times in one turn. |
| À la Queue (quash) | 1 | Ténèbres | status |  | nouvelle |  | Forces the target to move last this turn. |
| Assaut Frontal (headlong-rush) | 1 | Sol | physical | 120 | exprimable | comme Close Combat | Lowers the user's Defense and Sp. Def by 1. |
| Ball’Brume (mist-ball) | 1 | Psy | special | 95 | exprimable | comme Psyko | 50% chance to lower the target's Sp. Atk by 1. |
| Camouflage (camouflage) | 1 | Normal | status |  | nouvelle |  | Changes user's type by terrain (default Normal). |
| Draco-Ascension (dragon-ascent) | 1 | Vol | physical | 120 | exprimable | comme Close Combat | Lowers the user's Defense and Sp. Def by 1. |
| Frénésie (rage) | 1 | Normal | physical | 20 | nouvelle |  | Raises the user's Attack by 1 if hit during use. |
| Garde-à-Joues (stuff-cheeks) | 1 | Normal | status |  | nouvelle |  | Must hold Berry to use. User eats Berry, Def +2. |
| Lame Pangéenne (precipice-blades) | 1 | Sol | physical | 120 | exprimable | comme Éclat Magique | No additional effect. Hits adjacent foes. |
| Lumi-Éclat (luster-purge) | 1 | Psy | special | 95 | exprimable | comme Psyko | 50% chance to lower the target's Sp. Def by 1. |
| Lumi-Queue (tail-glow) | 1 | Insecte | status |  | exprimable | comme Acidarmure | Raises the user's Sp. Atk by 3. |
| Onde Originelle (origin-pulse) | 1 | Eau | special | 110 | exprimable | comme Éclat Magique | No additional effect. Hits adjacent foes. |
| Pico-Défense (spiky-shield) | 1 | Plante | status |  | nouvelle |  | Protects from moves. Contact: loses 1/8 max HP. |
| Psycho-Boost (psycho-boost) | 1 | Psy | special | 140 | exprimable | comme Draco-Météore | Lowers the user's Sp. Atk by 2. |
| Queulonage (shed-tail) | 1 | Normal | status |  | nouvelle |  | User takes 1/2 its max HP to pass a substitute. |
| Râle Mâle (noble-roar) | 1 | Normal | status |  | exprimable | comme Larme à l’Œil | Lowers the target's Attack and Sp. Atk by 1. |
| Rayon Simple (simple-beam) | 1 | Normal | status |  | nouvelle |  | The target's Ability becomes Simple. |
| Reflet Magik (magic-coat) | 1 | Psy | status |  | nouvelle |  | Bounces back certain non-damaging moves. |
| Synchropeine (synchronoise) | 1 | Psy | special | 120 | nouvelle |  | Hits adjacent Pokemon sharing the user's type. |
| Tourniquet (water-sport) | 1 | Eau | status |  | nouvelle |  | For 5 turns, Fire-type attacks have 1/3 power. |
| Uppercut (dizzy-punch) | 1 | Normal | physical | 70 | exprimable | comme Plaquage | 20% chance to confuse the target. |
| Vœu Destructeur (doom-desire) | 1 | Acier | special | 140 | exprimable | comme Prescience | Hits two turns after being used. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 19 | mécanique à concevoir |
| Puissance Cachée (hidden-power) | 11 | IV (inexistants dans le jeu) |
| Feinte (feint-attack) | 5 | cible autre que celle du jumeau (normal, jumeau any) |
| Astuce Force (power-trick) | 4 | mécanique à concevoir |
| Bang Sonique (boomburst) | 4 | cible : tous les adjacents ; son |
| Tourmente (torment) | 4 | mécanique à concevoir |
| Allègement (autotomize) | 3 | mécanique à concevoir |
| Saisie (snatch) | 3 | mécanique à concevoir ; priorité +4 |
| Séduction (captivate) | 3 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Ten-Danse (entrainment) | 3 | mécanique à concevoir |
| Assistance (assist) | 2 | mécanique à concevoir |
| Clairvoyance (foresight) | 2 | mécanique à concevoir |
| Cogne (arm-thrust) | 2 | coups multiples |
| Réveil Forcé (wake-up-slap) | 2 | mécanique à concevoir |
| Torgnoles (double-slap) | 2 | coups multiples |
| À la Queue (quash) | 1 | mécanique à concevoir |
| Ball’Brume (mist-ball) | 1 | projectile |
| Camouflage (camouflage) | 1 | mécanique à concevoir |
| Draco-Ascension (dragon-ascent) | 1 | longue portée ; cible autre que celle du jumeau (any, jumeau normal) |
| Frénésie (rage) | 1 | mécanique à concevoir |
| Garde-à-Joues (stuff-cheeks) | 1 | mécanique à concevoir |
| Lame Pangéenne (precipice-blades) | 1 | cible : tous les adversaires adjacents |
| Onde Originelle (origin-pulse) | 1 | cible : tous les adversaires adjacents ; onde |
| Pico-Défense (spiky-shield) | 1 | mécanique à concevoir ; priorité +4 |
| Queulonage (shed-tail) | 1 | mécanique à concevoir |
| Râle Mâle (noble-roar) | 1 | son |
| Rayon Simple (simple-beam) | 1 | mécanique à concevoir |
| Reflet Magik (magic-coat) | 1 | mécanique à concevoir ; priorité +4 |
| Synchropeine (synchronoise) | 1 | mécanique à concevoir ; cible : tous les adjacents |
| Tourniquet (water-sport) | 1 | mécanique à concevoir ; cible : tout le terrain |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Absentéisme (truant) | nouveau | Parecool, Monaflèmit |  | Skips every second turn. |
| Force Pure (pure-power) | exprimable (comme Coloforce) | Méditikka, Charmina |  | Doubles Attack in battle. |
| Peau Dure (rough-skin) | nouveau | Carvanha, Sharpedo |  | Damages attacking Pokémon for 1/8 their max HP on contact. |
| Moins (minus) | nouveau | Négapi | Dynavolt, Élecsprint | Increases Special Attack to 1.5× when a friendly Pokémon has plus or minus. |
| Air Lock (air-lock) | exprimable (comme Ciel Gris) | Rayquaza |  | Negates all effects of weather, but does not prevent the weather itself. |
| Écran Fumée (white-smoke) | exprimable (comme Corps Sain) | Chartor |  | Prevents stats from being lowered by other Pokémon. |
| Garde Mystik (wonder-guard) | nouveau | Munja |  | Protects against damaging moves that are not super effective. |
| Homochromie (color-change) | nouveau | Kecleon |  | Changes type to match when hit by a damaging move. |
| Météo (forecast) | nouveau | Morphéo |  | Changes castform's type and form to match the weather. |
| Heavy Metal (heavy-metal) | nouveau |  | Galekid, Galegon, Galeking | Doubles the Pokémon's weight. |
| Lavabo (storm-drain) | exprimable (comme Paratonnerre) |  | Lilia, Vacilys | Redirects single-target water moves to this Pokémon where possible.  Absorbs Water moves, raising Special Attack one stage. |
| Normalise (normalize) | nouveau |  | Skitty, Delcatty | Makes the Pokémon's moves all act normal-type. |
| Soin Poison (poison-heal) | nouveau |  | Balignon, Chapignon | Heals for 1/8 max HP after each turn when poisoned in place of damage. |
| Aéroporté (wind-rider) | nouveau |  | Tengalice | Gives immunity to wind moves, and causes the Pokémon's Attack to increase by one stage when hit by one. |
| Frein (stall) | nouveau |  | Ténéfix | Makes the Pokémon move last within its move's priority bracket. |
| Protéen (protean) | nouveau |  | Kecleon | Changes the bearer's type to match each move it uses. |
| Rage Poison (toxic-boost) | nouveau |  | Mangriff | Increases Attack to 1.5× when poisoned. |
| Simple (simple) | nouveau |  | Chamallot | Doubles the Pokémon's stat modifiers.  These doubled modifiers are still capped at -6 or 6 stages. |
| Solide Roc (solid-rock) | exprimable (comme Filtre) |  | Camérupt | Decreases damage taken from super-effective moves by 1/4. |

### Objets tenus non codés (datés Gen 3 dans la référence)

La référence date les objets de Gen 2 et de Gen 3 tous en Gen 3 : la liste mêle les deux.

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Baie Enigma (enigma-berry) | utile en combat |  | Held: Consumed when struck by a super-effective attack to restore 1/4 max HP. |
| Baie Figuy (figy-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike spicy flavor. |
| Baie Gowav (aguav-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike bitter flavor. |
| Baie Mago (mago-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike sweet flavor. |
| Baie Mepo (leppa-berry) | utile en combat |  | Held: Consumed when a move runs out of PP to restore its PP by 10. |
| Baie Papaya (iapapa-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike sour flavor. |
| Baie Wiki (wiki-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike dry flavor. |
| Dent Océan (deep-sea-tooth) | utile en combat | Coquiperl | Doubles Clamperl’s Special Attack. Traded on a Clamperl: Holder evolves into Huntail. |
| Écaille Océan (deep-sea-scale) | utile en combat | Coquiperl | Doubles Clamperl’s Special Defense. Traded on a Clamperl: Holder evolves into Gorebyss. |
| Encens Mer (sea-incense) | utile en combat |  | Held: Water-Type moves from holder do 20% more damage. Breeding: Marill or Azumarill beget an Azurill Egg. |
| Rosée Âme (soul-dew) | utile en combat | Latias | Raises Latias and Latios’s Special Attack and Special Defense by 50%. |
| Boule Fumée (smoke-ball) | sans effet en combat |  | Held: Allows the Holder to escape from any wild battle. |
| Bracelet Macho (macho-brace) | sans effet en combat |  | Held: Holder gains double effort values from battles, but has halved Speed in battle. |
| Grelot Zen (soothe-bell) | sans effet en combat |  | Held: Doubles the happiness earned by the holder. |
| Multi Exp (exp-share) | sans effet en combat |  | Held: Half the experience from a battle is split between Pokémon holding this item. |
| Œuf Chance (lucky-egg) | sans effet en combat |  | Held: Increases EXP earned in battle by 50%. |
| Pièce Rune (amulet-coin) | sans effet en combat |  | Held: Doubles the money earned from a battle. Does not stack with Luck Incense. |
| Pierre Stase (everstone) | sans effet en combat |  | Held: Prevents level-based evolution from occuring. |

### Évolutions croisées avec les générations précédentes

- Azurill → Marill (Gen 2) (pré-évolution d'une espèce existante)
- Okéoké → Qulbutoké (Gen 2) (pré-évolution d'une espèce existante)

Évolutions vers une génération future : Kirlia → Gallame (Gen 4), Tarinor → Tarinorme (Gen 4), Rosélia → Roserade (Gen 4), Téraclope → Noctunoir (Gen 4), Stalgamin → Momartik (Gen 4).

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 135 ; extraits dans `assets-src/sprites/pokemon` : 0 / 135.
- Sonde PMDCollab : 135 / 135 présentes ; absentes : aucune.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : aucune.
- Sans K.O. (Faint) : 101 / 135, état normal du pipeline.
- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : Zigzaton (zigzagoon-galar), Linéon (linoone-galar), Morphéo (castform-sunny, castform-rainy, castform-snowy), Kyogre (kyogre-primal), Groudon (groudon-primal), Deoxys (deoxys-attack, deoxys-defense, deoxys-speed).

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 123 espèces |
| B | Talents de base manquants : Absentéisme, Force Pure, Peau Dure, Moins, Air Lock, Écran Fumée, Garde Mystik, Homochromie, Météo | 9 talents, 12 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 22 capacités |
| C2 | Capacités nouvelles ou à adapter | 21 capacités (20 nouvelle, 1 à adapter) |
| D | Talents des autres emplacements | 10 talents (8 nouveau, 2 exprimable) |
| E | Cas particuliers : espèces sous le seuil, formes à part | 0 espèces, 6 à formes |
| F | Objets tenus utiles en combat | 11 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Jungko, Braségali, Laggron, Gardevoir, Ténéfix, Mysdibule, Galeking, Charmina, Élecsprint, Sharpedo, Camérupt, Altaria, Branette, Éoko, Absol, Oniglali, Drattak, Métalosse, Latias, Latios, Rayquaza.

Hors périmètre, non comptés : Téra Explosion (85 esp.).

## Décidé avec l'humain (2026-12-08)

1. Ordre : A, B, C1, puis D et F, en une nuit, un commit WIP local par lot. C2 et E attendent Michaël.
2. Frustration, Retour et Puissance Cachée : puissance fixe 102, comme en 2G. Frustration et Retour sont déjà
   codés depuis la 2G ; Puissance Cachée passe donc de C2 à C1 (type Normal, puissance 102).
3. Formes à part : forme de base seule. Morphéo et Deoxys plus tard (lot E) ; formes Primo et de Galar hors plan.
4. `sprites.bin` vers 100 Mo accepté pour cette nuit ; mesurer, sans les coder, le gain d'une meilleure
   compression et d'un chargement par génération (section « Mesures sprites.bin »).

## Mesures sprites.bin (rien de codé)

Mesuré le 2026-12-08 sur les 387 atlas de `assets-src/sprites/pokemon` (script jetable, `sharp` du dépôt). Le
paquet concatène pour chaque espèce un `atlas.png` et un `atlas.json` bruts.

| Gén. | Espèces | PNG actuels | JSON actuels | PNG palette (`sharp`, effort 10) | WebP sans perte |
|---|---|---|---|---|---|
| 1 | 151 | 11,2 Mo | 24,1 Mo | 6,5 Mo | 4,8 Mo |
| 2 | 100 | 7,4 Mo | 16,4 Mo | 4,3 Mo | 3,2 Mo |
| 3 | 135 | 10,3 Mo | 22,3 Mo | 5,9 Mo | 4,4 Mo |
| Total (+ Dummy) | 387 | 29,0 Mo | 63,0 Mo | 16,7 Mo | 12,4 Mo |

- **Les deux tiers du paquet sont du JSON indenté** (63 Mo sur 96) : chaque cadre répète `frame`,
  `spriteSourceSize`, `sourceSize`. Minifié : 31,1 Mo ; minifié puis gzip : 1,3 Mo. Un format compact (une grille
  par animation et direction, ou le JSON gzippé dans le paquet) ramènerait le JSON à environ 1 Mo.
- **`sprites.bin` entier compressé** : gzip -9 31,3 Mo, brotli 9 30,4 Mo. Si itch.io sert le fichier compressé
  (à vérifier sur la page publiée, en-tête `Content-Encoding`), le téléchargement réel serait déjà proche de
  31 Mo ; sinon, il est de 96 Mo.
- **Images** : réencodage en PNG palette ÷1,7 (à vérifier visuellement : sans perte seulement si chaque atlas
  tient en 256 couleurs, ce qui est le cas courant des sprites PMD), WebP sans perte ÷2,3 (Babylon lit le WebP).
- **Projection cumulée** : JSON compact + WebP sans perte ≈ 12,4 + 1 ≈ 14 Mo pour les 3 générations, au lieu
  de 96 Mo, soit environ 4,5 Mo par génération.
- **Chargement par génération** : découper le paquet en un fichier par génération (35 Mo, 24 Mo, 33 Mo
  aujourd'hui ; environ 5 Mo chacun après compactage) ne télécharge que les générations des équipes en jeu. Le
  gain dépend de la composition des équipes (une équipe mixte charge tout) ; il pèse surtout si le compactage
  n'est pas fait. Ordre conseillé : compacter le JSON d'abord (gain ÷3 pour un changement local au packer et au
  chargeur), puis WebP, et le découpage seulement si la 4G et au-delà le justifient (4G estimée à +25 Mo bruts).

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **Absentéisme** (Parecool, Monaflèmit) : après chaque capacité, le tour suivant le porteur peut se
   déplacer mais pas agir (verrou de la recharge d'Ultralaser, non cumulé avec elle). Garder le
   déplacement ? Défaut : oui, sinon Monaflèmit reste planté un tour sur deux.
2. **Météo** (Morphéo) : le type et le sprite suivent la météo (formes Soleil, Pluie et Neige de PMDCollab
   depuis la recette du 2026-12-09, stats de la forme de base), relus après chaque action plutôt qu'en fin
   de tour. Validé par Michaël ; l'écart d'une action est au registre différé.
3. **Garde Mystik** (Munja) : les coups non super efficaces sont sans effet, les dégâts indirects passent
   (canon). L'IA ne le sait pas encore : la laisser ainsi pour l'instant ? Défaut : oui, noté au registre.
4. **Homochromie** (Kecleon) : le type change sur toute capacité offensive reçue, contact ou non, sauf
   celle qui le met K.O. Garder ? Défaut : oui, c'est le canon.
5. **Dresseurs** : `pnpm pack-sprites` réempaquette aussi les dresseurs depuis `assets-src`. Regarder un
   combat avec dresseur pendant la recette ? Défaut : oui, scénario du mode Aventure en option.
6. **Puissance Cachée** : type Normal, puissance 102, portée 1 comme Retour. Passer en portée 1 à 3
   (attaque spéciale sans contact) ? Défaut : oui, proposé par l'agent de motifs, non appliqué ce soir.
7. **Ball'Brume** : cible unique 1 à 4 comme toutes les « Ball » du jeu, pas l'explosion 2-4 de la
   réflexion 3.1. Garder la famille cohérente ? Défaut : oui.
8. **Motifs** : Draco-Ascension en ruée de 4 cases, Lame Pangéenne en cône 1 à 3, Râle Mâle en cône 1 à 3
   (règle « Cri »). Garder ? Défaut : oui.
9. **Bang Sonique** : 140 de puissance en rayon 2 avec tir ami. Garder sans passe d'équilibrage ?
   Défaut : oui, à surveiller en partie (scénario 5 du cahier).
10. **Ruée sans cible** (Assaut Frontal, Draco-Ascension) : hors de portée, la ruée avance au maximum et
    le lanceur subit ses baisses de Défense. Garder (moteur existant) ? Défaut : oui.
11. **Zarbi** : sa seule capacité (Puissance Cachée) est codée. L'ajouter au roster ? Défaut : non ce soir,
    hors plan.
12. **Talents du lot D** : visibles seulement en sandbox (le chargeur prend le talent de base). Garder
    Frein en coût CT ×1,25, Protéen à chaque capacité, Lavabo sans redirection, Aéroporté sans Vent
    Arrière ? Défaut : oui.
13. **Baies de confusion** (Figuy, Wiki, Mago, Gowav, Papaya) en règle Gen 7+ avec confusion de 3 tours
    fixes, et **Rosée Âme** en règle Gen 7+ (×1,2 Dragon et Psy) ? Défaut : oui, règles actuelles.
14. **Baie Mepo** (rend 10 PP) : la laisser hors du jeu, qui n'a pas de PP ? Défaut : oui. Tranché autrement en
    recette : codée en remboursement de CT (voir les réponses ci-dessous).

### Réponses de Michaël (recette du 2026-12-09)

1 oui. 2 formes météo de Morphéo ajoutées (sprites PMDCollab). 3 oui. 4 oui. 5 non. 6 Puissance Cachée
retirée du jeu (pas d'IV, absente de Champions). 7 oui. 8 Draco-Ascension n'est pas une ruée : vol en un
tour (motif Téléport, case libre à 4 cases au plus, frappe autour de l'atterrissage, comme Vol) ; Lame
Pangéenne et Râle Mâle oui. 9 oui. 10 oui, la ruée dans le vide garde ses baisses de stats. 11 non, Zarbi
reste hors du roster. 12 oui, et Protéen ne joue qu'une fois par combat (règle Gen 9). 13 oui. 14 Baie Mepo
codée : mangée à la fin d'un tour qui coûte 700 CT ou plus, ce tour coûte 250 CT de moins.

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées). Port
du worktree : 5238.

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites de Hoenn : Braségali contre Laggron, attente, marche et attaques animées.
   `pnpm dev:sandbox '{"pokemon":"blaziken","moves":["flamethrower","close-combat"],"dummyPokemon":"swampert"}'`
2. Absentéisme (question 1) : Monaflèmit attaque, le tour suivant il peut seulement se déplacer.
   `pnpm dev:sandbox '{"pokemon":"slaking","moves":["body-slam"],"dummyPokemon":"dummy"}'`
3. Garde Mystik (question 3) : Charge sur Munja sans effet, Lance-Flammes le met K.O.
   `pnpm dev:sandbox '{"pokemon":"blaziken","moves":["tackle","flamethrower"],"dummyPokemon":"shedinja"}'`
4. Météo (question 2) : Morphéo lance Zénith puis Danse Pluie, son type et son sprite passent Feu puis Eau.
   `pnpm dev:sandbox '{"pokemon":"castform","moves":["sunny-day","rain-dance","weather-ball"],"dummyPokemon":"dummy"}'`
5. Bang Sonique (question 9) : zone autour de Brouhabam, Ramboum allié compris.
   `pnpm dev:sandbox '{"teams":[{"control":"player","members":[{"pokemon":"exploud","moves":["boomburst","noble-roar"]},{"pokemon":"loudred","moves":["tackle"]}]},{"control":"passive","members":[{"pokemon":"dummy"},{"pokemon":"dummy"}]}]}'`

### Lot A (123 espèces)

- A1. `pnpm dev`, constructeur d'équipe : un onglet ou filtre Gen 3 liste les espèces de Hoenn, portrait et nom
  FR (Arcko, Galifeu, Laggron, Gardevoir, Drattak, Métalosse) ; Azurill et Okéoké apparaissent dans les
  lignées de Marill et Qulbutoké.
- A2. Combat Hoenn, sprites et animations : `pnpm dev:sandbox '{"pokemon":"blaziken","moves":["flamethrower","close-combat"],"dummyPokemon":"swampert"}'`
- A3. Légendaire à gros sprite : `pnpm dev:sandbox '{"pokemon":"groudon","moves":["earthquake"],"dummyPokemon":"metagross"}'`

### Lot B (9 talents, 12 espèces)

- B1. Absentéisme : Monaflèmit attaque, le tour suivant il peut seulement se déplacer, puis il attaque à
  nouveau. `pnpm dev:sandbox '{"pokemon":"slaking","moves":["body-slam"],"dummyPokemon":"dummy"}'`
- B2. Garde Mystik : Charge sur Munja → « aucun effet » ; Lance-Flammes → K.O.
  `pnpm dev:sandbox '{"pokemon":"blaziken","moves":["tackle","flamethrower"],"dummyPokemon":"shedinja"}'`
- B3. Peau Dure : Hariyama frappe Sharpedo au contact et perd 1/8 de ses PV.
  `pnpm dev:sandbox '{"pokemon":"hariyama","moves":["close-combat","fake-out"],"dummyPokemon":"sharpedo"}'`
- B4. Homochromie : Lance-Flammes sur Kecleon → il devient Feu (log « devient de type Feu »).
  `pnpm dev:sandbox '{"pokemon":"blaziken","moves":["flamethrower","close-combat"],"dummyPokemon":"kecleon"}'`
- B5. Météo : Morphéo lance Zénith → type Feu ; Danse Pluie → type Eau.
  `pnpm dev:sandbox '{"pokemon":"castform","moves":["sunny-day","rain-dance","weather-ball"],"dummyPokemon":"dummy"}'`
- B6. Air Lock : sous le Soleil, Rayquaza présent, Morphéo reste Normal après une action.
  `pnpm dev:sandbox '{"pokemon":"castform","moves":["weather-ball","tackle"],"dummyPokemon":"rayquaza","weather":"sun"}'`
- B7. Force Pure : Charmina tape fort en physique (comparer avec Méditikka dans le prévisionnel).
  `pnpm dev:sandbox '{"pokemon":"medicham","moves":["high-jump-kick","zen-headbutt"],"dummyPokemon":"dummy"}'`
- B8. Moins : Négapi à 2 cases de Posipi, Tonnerre plus fort qu'à 3 cases.
  `pnpm dev:sandbox '{"teams":[{"control":"player","members":[{"pokemon":"minun","moves":["thunderbolt"]},{"pokemon":"plusle","moves":["thunderbolt"]}]},{"control":"passive","members":[{"pokemon":"dummy"}]}]}'`
- B9. Écran Fumée : Grincement de l'adversaire sur Chartor → bloqué.
  `pnpm dev:sandbox '{"pokemon":"torkoal","moves":["flamethrower"],"dummyPokemon":"dummy","dummyMove":"screech"}'`

### Lot C1 (23 capacités)

- C1-1. Bang Sonique en zone autour du lanceur, alliés compris ; Râle Mâle en cône.
  `pnpm dev:sandbox '{"teams":[{"control":"player","members":[{"pokemon":"exploud","moves":["boomburst","noble-roar"]},{"pokemon":"loudred","moves":["tackle"]}]},{"control":"passive","members":[{"pokemon":"dummy"},{"pokemon":"dummy"}]}]}'`
- C1-2. Cogne (2 à 5 coups), Forte-Paume (paralysie), Assaut Frontal (ruée, baisses de défense du lanceur).
  `pnpm dev:sandbox '{"pokemon":"hariyama","moves":["arm-thrust","force-palm","headlong-rush"],"dummyPokemon":"dummy"}'`
- C1-3. Souffle Glacé toujours critique, en cône.
  `pnpm dev:sandbox '{"pokemon":"glalie","moves":["frost-breath"],"dummyPokemon":"dummy"}'`
- C1-4. Ball'Brume et Lumi-Éclat (baisses à 50 %), Draco-Ascension (ruée longue).
  `pnpm dev:sandbox '{"pokemon":"latias","moves":["mist-ball","dragon-ascent"],"dummyPokemon":"latios","dummyMoves":["luster-purge"]}'`
- C1-5. Vœu Destructeur frappe deux tours plus tard ; Psycho-Boost baisse l'Atq. Spé. du lanceur.
  `pnpm dev:sandbox '{"pokemon":"jirachi","moves":["doom-desire"],"dummyPokemon":"dummy"}'` puis `pnpm dev:sandbox '{"pokemon":"deoxys","moves":["psycho-boost"],"dummyPokemon":"dummy"}'`
- C1-6. Onde Originelle (zone) et Lame Pangéenne (cône).
  `pnpm dev:sandbox '{"pokemon":"kyogre","moves":["origin-pulse"],"dummyPokemon":"groudon","dummyMoves":["precipice-blades"]}'`
- C1-7. Lumi-Queue (+3 Atq. Spé.) puis Rayon Signal (ligne).
  `pnpm dev:sandbox '{"pokemon":"volbeat","moves":["tail-glow","signal-beam"],"dummyPokemon":"dummy"}'`
- C1-8. Feinte (ne rate pas), Arrogance (plus forte après des boosts).
  `pnpm dev:sandbox '{"pokemon":"absol","moves":["feint-attack","power-trip","swords-dance"],"dummyPokemon":"dummy"}'`

### Lot D (10 talents, en sandbox par `playerAbility` ou `dummyAbility`)

- D1. Frein : le coût CT affiché de Lance-Flammes est 25 % plus élevé qu'avec Brasier.
  `pnpm dev:sandbox '{"pokemon":"sableye","moves":["shadow-ball","will-o-wisp"],"playerAbility":"stall","dummyPokemon":"dummy"}'`
- D2. Protéen : Kecleon lance Ball'Ombre → devient Spectre, puis Lance-Flammes → devient Feu.
  `pnpm dev:sandbox '{"pokemon":"kecleon","moves":["shadow-ball","flamethrower"],"playerAbility":"protean","dummyPokemon":"dummy"}'`
- D3. Normalise : Delcatty lance Ball'Ombre (devenue Normal) sur Branette → aucun effet.
  `pnpm dev:sandbox '{"pokemon":"delcatty","moves":["shadow-ball","double-edge"],"playerAbility":"normalize","dummyPokemon":"banette"}'`
- D4. Soin Poison : Chapignon empoisonné récupère des PV à chaque tour.
  `pnpm dev:sandbox '{"pokemon":"breloom","moves":["mach-punch"],"playerAbility":"poison-heal","status":"poisoned","hp":50,"dummyPokemon":"dummy"}'`
- D5. Rage Poison : Mangriff empoisonné tape plus fort (prévisionnel).
  `pnpm dev:sandbox '{"pokemon":"zangoose","moves":["crush-claw"],"playerAbility":"toxic-boost","status":"poisoned","dummyPokemon":"dummy"}'`
- D6. Simple : Chamallot lance Croissance → +2 en Attaque et Attaque Spéciale au lieu de +1.
  `pnpm dev:sandbox '{"pokemon":"numel","moves":["growth"],"playerAbility":"simple","dummyPokemon":"dummy"}'`
- D7. Lavabo : Pistolet à O sur Vacilys → sans effet, soin, Atq. Spé. +1.
  `pnpm dev:sandbox '{"pokemon":"swampert","moves":["water-gun"],"dummyPokemon":"cradily","dummyAbility":"storm-drain"}'`
- D8. Aéroporté : Vent Violent sur Tengalice → sans effet, Attaque +1.
  `pnpm dev:sandbox '{"pokemon":"pelipper","moves":["hurricane"],"dummyPokemon":"shiftry","dummyAbility":"wind-rider"}'`
- D9. Solide Roc : coup super efficace réduit sur Camérupt (prévisionnel comparé sans le talent).
  `pnpm dev:sandbox '{"pokemon":"swampert","moves":["surf"],"dummyPokemon":"camerupt","dummyAbility":"solid-rock"}'`
- D10. Heavy Metal : Galeking plus lourd, Nœud Herbe plus fort sur lui.
  `pnpm dev:sandbox '{"pokemon":"sceptile","moves":["grass-knot"],"dummyPokemon":"aggron","dummyAbility":"heavy-metal"}'`

### Lot F (10 objets)

- F1. Baie Figuy : Galeking à 35 % de PV tenant la baie, nature Modeste ; touché, il passe sous le quart, mange la
  baie (+1/3 des PV) et devient confus.
  `pnpm dev:sandbox '{"pokemon":"blaziken","moves":["ember"],"dummyPokemon":"aggron","dummyHp":35,"dummyHeldItem":"figy-berry","dummyNature":"modest"}'`
- F2. Baie Enigma : touché par un coup super efficace, Galeking récupère un quart de ses PV.
  `pnpm dev:sandbox '{"pokemon":"swampert","moves":["earthquake"],"dummyPokemon":"aggron","dummyHeldItem":"enigma-berry"}'`
- F3. Dent Océan : Coquiperl avec Surf, dégâts doublés dans le prévisionnel (comparer sans objet).
  `pnpm dev:sandbox '{"pokemon":"clamperl","moves":["surf","water-gun"],"heldItem":"deep-sea-tooth","dummyPokemon":"dummy"}'`
- F4. Écaille Océan : Coquiperl reçoit moitié moins de dégâts spéciaux.
  `pnpm dev:sandbox '{"pokemon":"manectric","moves":["thunderbolt"],"dummyPokemon":"clamperl","dummyHeldItem":"deep-sea-scale"}'`
- F5. Encens Mer et Rosée Âme : bonus ×1,2 visible dans le prévisionnel.
  `pnpm dev:sandbox '{"pokemon":"latios","moves":["dragon-pulse","psychic","surf"],"heldItem":"soul-dew","dummyPokemon":"dummy"}'` puis `pnpm dev:sandbox '{"pokemon":"wailord","moves":["surf"],"heldItem":"sea-incense","dummyPokemon":"dummy"}'`

## Critères de fin (par lot)

- A : `pnpm generation:inventory 3` donne « Déjà au roster » = 123 et 0 nom manquant ; `loadData()` charge sans
  erreur ; portrait et sprite visibles dans le sélecteur et en combat sur un échantillon ; `/ci-gate full` vert.
- B : l'inventaire donne « Talent de base non codé : 0 espèces » et « Déjà au roster » = 135.
- C à F : chaque capacité, talent ou objet a un test de mécanique pure dans le core, sort de l'inventaire et
  apparaît dans le catalogue de l'équipe sans l'étiquette « non implémenté ».
- Fin de la 3G (hors C2 et E) : `/ci-gate full` vert.

## Fait

Nuit du 2026-12-08, worktree `generation-3`, commits WIP locaux (rien poussé, rien dans main).

- **Lot A** (`wip: 3G lot A`) : 123 espèces au roster, sprites extraits et empaquetés (`sprites.bin` 63,4 → 96,0 Mo),
  noms FR/EN/ES. Inventaire : « Déjà au roster » 123, 0 nom manquant.
- **Lot B** (`wip: 3G lot B`) : 9 talents (Absentéisme, Force Pure, Peau Dure, Moins, Air Lock, Écran Fumée,
  Garde Mystik, Homochromie, Météo), 12 espèces de plus (135). Test `plan-257-talents.integration.test.ts`
  (25 tests). Inventaire : « Talent de base non codé : 0 espèces ».
- **Lot C1** (`wip: 3G lot C1`) : 23 capacités (22 exprimables + Puissance Cachée à 102), un test positionnel
  chacune dans `core/src/battle/moves/`. Inventaire : C1 à 0.
- **Lot D** (`wip: 3G lot D`) : 10 talents (Heavy Metal, Lavabo, Normalise, Soin Poison, Aéroporté, Frein,
  Protéen, Rage Poison, Simple, Solide Roc). Test `plan-257-lot-d.integration.test.ts` (24 tests). Inventaire :
  D à 0.
- **Lot F** (`wip: 3G lot F`) : 10 objets (Baies Figuy, Wiki, Mago, Gowav, Papaya, Enigma ; Dent Océan, Écaille
  Océan, Encens Mer, Rosée Âme), icônes extraites. Test `plan-257-lot-f.integration.test.ts` (38 tests). Inventaire : F à 0 (Baie Mepo codée en recette : remboursement de CT, decision-1278).
- **Pas faits, en attente de Michaël** : C2 (20 capacités nouvelles) et E (formes de Morphéo et Deoxys).
