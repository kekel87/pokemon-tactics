# Plan 257 : 3e génération (Hoenn, n° 252 à 386) dans le mode Combat

**Statut** : draft (inventaire seul, rien d'implémenté ; à valider avant le lot A)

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

Référence : `packages/data/reference/pokemon.json`, 135 espèces de Gen 3 (n° 252 à 386). Roster actuel : 250 entrées, générations 1, 2. Codés : 512 capacités, 119 talents, 117 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 3 | 135 (73 sans pré-évolution, 62 évolutions, 10 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 135 (de 6 à 92) |
| Sous le seuil de 4 | 0 |
| Talent de base non codé | 14 espèces, 11 talents |
| Jouables sans code neuf (lot A) | 121 |
| Capacités des learnsets non codées | 56 : 1 hors périmètre, 20 nouvelle, 3 à adapter, 32 exprimable |
| Talents non codés (tous emplacements) | 30 : 25 nouveau, 5 exprimable |
| Objets tenus non codés datés Gen 3 dans la référence | 20 (13 utiles en combat) |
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
| 264 | Linéon | Normal |  | 58 / 59 | Ramassage | Zigzaton |  | linoone-galar (regional) |
| 265 | Chenipotte | Insecte |  | 6 / 6 | Écran Poudre |  | Armulys, Blindalys |  |
| 266 | Armulys | Insecte |  | 8 / 8 | Mue | Chenipotte | Charmillon |  |
| 267 | Charmillon | Insecte/Vol |  | 46 / 53 | Essaim | Armulys |  |  |
| 268 | Blindalys | Insecte |  | 8 / 8 | Mue | Chenipotte | Papinox |  |
| 269 | Papinox | Insecte/Poison |  | 46 / 52 | Écran Poudre | Blindalys |  |  |
| 270 | Nénupiot | Eau/Plante |  | 44 / 45 | Glissade |  | Lombre |  |
| 271 | Lombre | Eau/Plante |  | 60 / 61 | Glissade | Nénupiot | Ludicolo |  |
| 272 | Ludicolo | Eau/Plante |  | 68 / 69 | Glissade | Lombre |  |  |
| 273 | Grainipiot | Plante |  | 42 / 44 | Chlorophylle |  | Pifeuil |  |
| 274 | Pifeuil | Plante/Ténèbres |  | 67 / 70 | Chlorophylle | Grainipiot | Tengalice |  |
| 275 | Tengalice | Plante/Ténèbres |  | 90 / 93 | Chlorophylle | Pifeuil |  |  |
| 276 | Nirondelle | Normal/Vol |  | 37 / 40 | Cran |  | Hélédelle |  |
| 277 | Hélédelle | Normal/Vol |  | 41 / 44 | Cran | Nirondelle |  |  |
| 278 | Goélise | Eau/Vol |  | 43 / 44 | Regard Vif |  | Bekipan |  |
| 279 | Bekipan | Eau/Vol |  | 60 / 61 | Regard Vif | Goélise |  |  |
| 280 | Tarsal | Psy/Fée |  | 61 / 62 | Synchro |  | Kirlia |  |
| 281 | Kirlia | Psy/Fée |  | 63 / 64 | Synchro | Tarsal | Gardevoir, Gallame (Gen 4) |  |
| 282 | Gardevoir | Psy/Fée |  | 88 / 90 | Synchro | Kirlia |  | gardevoir-mega (mega) |
| 283 | Arakdo | Insecte/Eau |  | 45 / 46 | Glissade |  | Maskadra |  |
| 284 | Maskadra | Insecte/Vol |  | 63 / 64 | Intimidation | Arakdo |  |  |
| 285 | Balignon | Plante |  | 39 / 40 | Pose Spore |  | Chapignon |  |
| 286 | Chapignon | Plante/Combat |  | 67 / 69 | Pose Spore | Balignon |  |  |
| 287 | Parecool | Normal |  | 55 / 56 | Absentéisme **(non codé)** |  | Vigoroth |  |
| 288 | Vigoroth | Normal |  | 79 / 80 | Esprit Vital | Parecool | Monaflèmit |  |
| 289 | Monaflèmit | Normal |  | 92 / 93 | Absentéisme **(non codé)** | Vigoroth |  |  |
| 290 | Ningale | Insecte/Sol |  | 26 / 27 | Œil Composé |  | Ninjask, Munja |  |
| 291 | Ninjask | Insecte/Vol |  | 44 / 45 | Turbo | Ningale |  |  |
| 292 | Munja | Insecte/Spectre |  | 40 / 42 | Garde Mystik **(non codé)** | Ningale |  |  |
| 293 | Chuchmur | Normal |  | 39 / 39 | Anti-Bruit |  | Ramboum |  |
| 294 | Ramboum | Normal |  | 49 / 49 | Anti-Bruit | Chuchmur | Brouhabam |  |
| 295 | Brouhabam | Normal |  | 62 / 63 | Anti-Bruit | Ramboum |  |  |
| 296 | Makuhita | Combat |  | 57 / 60 | Isograisse |  | Hariyama |  |
| 297 | Hariyama | Combat |  | 65 / 69 | Isograisse | Makuhita |  |  |
| 298 | Azurill | Normal/Fée |  | 30 / 31 | Isograisse |  | Marill (Gen 2) |  |
| 299 | Tarinor | Roche |  | 51 / 52 | Fermeté |  | Tarinorme (Gen 4) |  |
| 300 | Skitty | Normal |  | 50 / 61 | Joli Sourire |  | Delcatty |  |
| 301 | Delcatty | Normal |  | 54 / 65 | Joli Sourire | Skitty |  |  |
| 302 | Ténéfix | Ténèbres/Spectre |  | 84 / 88 | Regard Vif |  |  | sableye-mega (mega) |
| 303 | Mysdibule | Acier/Fée |  | 70 / 71 | Hyper Cutter |  |  | mawile-mega (mega) |
| 304 | Galekid | Acier/Roche |  | 41 / 42 | Fermeté |  | Galegon |  |
| 305 | Galegon | Acier/Roche |  | 45 / 46 | Fermeté | Galekid | Galeking |  |
| 306 | Galeking | Acier/Roche |  | 86 / 89 | Fermeté | Galegon |  | aggron-mega (mega) |
| 307 | Méditikka | Combat/Psy |  | 62 / 65 | Force Pure **(non codé)** |  | Charmina |  |
| 308 | Charmina | Combat/Psy |  | 82 / 85 | Force Pure **(non codé)** | Méditikka |  | medicham-mega (mega) |
| 309 | Dynavolt | Électrik |  | 41 / 41 | Statik |  | Élecsprint |  |
| 310 | Élecsprint | Électrik |  | 53 / 53 | Statik | Dynavolt |  | manectric-mega (mega) |
| 311 | Posipi | Électrik |  | 47 / 49 | Plus **(non codé)** |  |  |  |
| 312 | Négapi | Électrik |  | 45 / 47 | Moins **(non codé)** |  |  |  |
| 313 | Muciole | Insecte |  | 56 / 59 | Lumiattirance |  |  |  |
| 314 | Lumivole | Insecte |  | 61 / 63 | Benêt |  |  |  |
| 315 | Rosélia | Plante/Poison |  | 48 / 48 | Médic Nature | Rozbouton (Gen 4) | Roserade (Gen 4) |  |
| 316 | Gloupti | Poison |  | 48 / 49 | Suintement |  | Avaltout |  |
| 317 | Avaltout | Poison |  | 65 / 67 | Suintement | Gloupti |  |  |
| 318 | Carvanha | Eau/Ténèbres |  | 47 / 48 | Peau Dure **(non codé)** |  | Sharpedo |  |
| 319 | Sharpedo | Eau/Ténèbres |  | 63 / 64 | Peau Dure **(non codé)** | Carvanha |  | sharpedo-mega (mega) |
| 320 | Wailmer | Eau |  | 42 / 42 | Ignifu-Voile |  | Wailord |  |
| 321 | Wailord | Eau |  | 47 / 48 | Ignifu-Voile | Wailmer |  |  |
| 322 | Chamallot | Feu/Sol |  | 55 / 56 | Benêt |  | Camérupt |  |
| 323 | Camérupt | Feu/Sol |  | 71 / 73 | Armumagma | Chamallot |  | camerupt-mega (mega) |
| 324 | Chartor | Feu |  | 56 / 57 | Écran Fumée **(non codé)** |  |  |  |
| 325 | Spoink | Psy |  | 54 / 56 | Isograisse |  | Groret |  |
| 326 | Groret | Psy |  | 81 / 83 | Isograisse | Spoink |  |  |
| 327 | Spinda | Normal |  | 57 / 63 | Tempo Perso |  |  |  |
| 328 | Kraknoix | Sol |  | 32 / 33 | Hyper Cutter |  | Vibraninf |  |
| 329 | Vibraninf | Sol/Dragon |  | 55 / 57 | Lévitation | Kraknoix | Libégon |  |
| 330 | Libégon | Sol/Dragon |  | 71 / 73 | Lévitation | Vibraninf |  |  |
| 331 | Cacnea | Plante |  | 58 / 62 | Voile Sable |  | Cacturne |  |
| 332 | Cacturne | Plante/Ténèbres |  | 68 / 73 | Voile Sable | Cacnea |  |  |
| 333 | Tylton | Normal/Vol |  | 44 / 46 | Médic Nature |  | Altaria |  |
| 334 | Altaria | Dragon/Vol |  | 72 / 74 | Médic Nature | Tylton |  | altaria-mega (mega) |
| 335 | Mangriff | Normal |  | 81 / 84 | Vaccin |  |  |  |
| 336 | Séviper | Poison |  | 65 / 66 | Mue |  |  |  |
| 337 | Séléroc | Roche/Psy |  | 65 / 65 | Lévitation |  |  |  |
| 338 | Solaroc | Roche/Psy |  | 68 / 68 | Lévitation |  |  |  |
| 339 | Barloche | Eau/Sol |  | 44 / 45 | Benêt |  | Barbicha |  |
| 340 | Barbicha | Eau/Sol |  | 55 / 56 | Benêt | Barloche |  |  |
| 341 | Écrapince | Eau |  | 48 / 49 | Hyper Cutter |  | Colhomard |  |
| 342 | Colhomard | Eau/Ténèbres |  | 61 / 62 | Hyper Cutter | Écrapince |  |  |
| 343 | Balbuto | Sol/Psy |  | 57 / 59 | Lévitation |  | Kaorine |  |
| 344 | Kaorine | Sol/Psy |  | 66 / 68 | Lévitation | Balbuto |  |  |
| 345 | Lilia | Roche/Plante |  | 40 / 40 | Ventouse |  | Vacilys |  |
| 346 | Vacilys | Roche/Plante |  | 50 / 50 | Ventouse | Lilia |  |  |
| 347 | Anorith | Roche/Insecte |  | 37 / 37 | Armurbaston |  | Armaldo |  |
| 348 | Armaldo | Roche/Insecte |  | 50 / 50 | Armurbaston | Anorith |  |  |
| 349 | Barpau | Eau |  | 27 / 28 | Glissade |  | Milobellus |  |
| 350 | Milobellus | Eau |  | 64 / 65 | Écaille Spéciale | Barpau |  |  |
| 351 | Morphéo | Normal |  | 37 / 37 | Météo **(non codé)** |  |  | castform-sunny (other), castform-rainy (other), castform-snowy (other) |
| 352 | Kecleon | Normal |  | 68 / 77 | Homochromie **(non codé)** |  |  |  |
| 353 | Polichombr | Spectre |  | 49 / 51 | Insomnia |  | Branette |  |
| 354 | Branette | Spectre |  | 67 / 71 | Insomnia | Polichombr |  | banette-mega (mega) |
| 355 | Skelénox | Spectre |  | 43 / 46 | Lévitation |  | Téraclope |  |
| 356 | Téraclope | Spectre |  | 54 / 57 | Pression | Skelénox | Noctunoir (Gen 4) |  |
| 357 | Tropius | Plante/Vol |  | 57 / 58 | Chlorophylle |  |  |  |
| 358 | Éoko | Psy |  | 67 / 71 | Lévitation | Korillon (Gen 4) |  | chimecho-mega (mega) |
| 359 | Absol | Ténèbres |  | 70 / 72 | Pression |  |  | absol-mega (mega), absol-mega-z (mega) |
| 360 | Okéoké | Psy |  | 8 / 8 | Marque Ombre |  | Qulbutoké (Gen 2) |  |
| 361 | Stalgamin | Glace |  | 36 / 38 | Attention |  | Oniglali, Momartik (Gen 4) |  |
| 362 | Oniglali | Glace |  | 57 / 60 | Attention | Stalgamin |  | glalie-mega (mega) |
| 363 | Obalie | Glace/Eau |  | 34 / 34 | Isograisse |  | Phogleur |  |
| 364 | Phogleur | Glace/Eau |  | 36 / 36 | Isograisse | Obalie | Kaimorse |  |
| 365 | Kaimorse | Glace/Eau |  | 48 / 48 | Isograisse | Phogleur |  |  |
| 366 | Coquiperl | Eau |  | 25 / 29 | Coque Armure |  | Serpang, Rosabyss |  |
| 367 | Serpang | Eau |  | 43 / 50 | Glissade | Coquiperl |  |  |
| 368 | Rosabyss | Eau |  | 43 / 51 | Glissade | Coquiperl |  |  |
| 369 | Relicanth | Eau/Roche |  | 55 / 56 | Glissade |  |  |  |
| 370 | Lovdisc | Eau |  | 35 / 36 | Glissade |  |  |  |
| 371 | Draby | Dragon |  | 43 / 44 | Tête de Roc |  | Drackhaus |  |
| 372 | Drackhaus | Dragon |  | 44 / 45 | Tête de Roc | Draby | Drattak |  |
| 373 | Drattak | Dragon/Vol |  | 67 / 68 | Intimidation | Drackhaus |  | salamence-mega (mega) |
| 374 | Terhal | Acier/Psy |  | 6 / 7 | Corps Sain |  | Métang |  |
| 375 | Métang | Acier/Psy |  | 57 / 59 | Corps Sain | Terhal | Métalosse |  |
| 376 | Métalosse | Acier/Psy |  | 74 / 76 | Corps Sain | Métang |  | metagross-mega (mega) |
| 377 | Regirock | Roche |  | 55 / 56 | Corps Sain |  |  |  |
| 378 | Regice | Glace |  | 46 / 47 | Corps Sain |  |  |  |
| 379 | Registeel | Acier |  | 53 / 54 | Corps Sain |  |  |  |
| 380 | Latias | Dragon/Psy |  | 76 / 78 | Lévitation |  |  | latias-mega (mega) |
| 381 | Latios | Dragon/Psy |  | 71 / 75 | Lévitation |  |  | latios-mega (mega) |
| 382 | Kyogre | Eau |  | 43 / 45 | Crachin **(non codé)** |  |  | kyogre-primal (other) |
| 383 | Groudon | Sol |  | 66 / 69 | Sécheresse |  |  | groudon-primal (other) |
| 384 | Rayquaza | Dragon/Vol |  | 71 / 73 | Air Lock **(non codé)** |  |  | rayquaza-mega (mega) |
| 385 | Jirachi | Acier/Psy |  | 72 / 74 | Sérénité |  |  |  |
| 386 | Deoxys | Psy |  | 81 / 83 | Pression |  |  | deoxys-attack (other), deoxys-defense (other), deoxys-speed (other) |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 85 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 19 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Frustration (frustration) | 11 | Normal | physical |  | à adapter | bonheur (inexistant dans le jeu) | Max 102 power at minimum Happiness. |
| Puissance Cachée (hidden-power) | 11 | Normal | special | 60 | à adapter | IV (inexistants dans le jeu) | Varies in type based on the user's IVs. |
| Retour (return) | 11 | Normal | physical |  | à adapter | bonheur (inexistant dans le jeu) | Max 102 power at maximum Happiness. |
| Ombre Portée (shadow-sneak) | 9 | Spectre | physical | 40 | exprimable | comme Aqua-Jet | Usually goes first. |
| Harcèlement (infestation) | 6 | Insecte | special | 20 | exprimable | comme Étreinte | Traps and damages the target for 4-5 turns. |
| Feinte (feint-attack) | 5 | Ténèbres | physical | 60 | exprimable | comme Aéropique | This move does not check accuracy. |
| Forte-Paume (force-palm) | 5 | Combat | physical | 60 | exprimable | comme Dynamo-Poing | 30% chance to paralyze the target. |
| Aiguisage (hone-claws) | 4 | Ténèbres | status |  | exprimable | comme Gonflette | Raises the user's Attack and accuracy by 1. |
| Astuce Force (power-trick) | 4 | Psy | status |  | nouvelle |  | Switches user's Attack and Defense stats. |
| Bang Sonique (boomburst) | 4 | Normal | special | 140 | exprimable | comme Centrifugifle | No additional effect. Hits adjacent Pokemon. |
| Tourmente (torment) | 4 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Allègement (autotomize) | 3 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2; user loses 100 kg. |
| Arrogance (power-trip) | 3 | Ténèbres | physical | 20 | exprimable | comme Force Ajoutée |  + 20 power for each of the user's stat boosts. |
| Claquoir (clamp) | 3 | Eau | physical | 35 | exprimable | comme Siphon | Traps and damages the target for 4-5 turns. |
| Éruption (eruption) | 3 | Feu | special | 150 | exprimable | comme Giclédo | Less power as user's HP decreases. Hits foe(s). |
| Feuillage (leafage) | 3 | Plante | physical | 40 | exprimable | comme Mégafouet | No additional effect. |
| Glas de Soin (heal-bell) | 3 | Normal | status |  | exprimable | comme Aromathérapie | Cures the user's party of all status conditions. |
| Lire-Esprit (mind-reader) | 3 | Normal | status |  | exprimable | comme Verrouillage | User's next move will not miss the target. |
| Partage Force (power-split) | 3 | Psy | status |  | exprimable | comme Partage Garde | Averages Attack and Sp. Atk stats with target. |
| Rayon Signal (signal-beam) | 3 | Insecte | special | 75 | exprimable | comme Plaquage | 10% chance to confuse the target. |
| Saisie (snatch) | 3 | Ténèbres | status |  | nouvelle |  | User steals certain support moves to use itself. |
| Séduction (captivate) | 3 | Normal | status |  | nouvelle |  | Lowers the foe(s) Sp. Atk by 2 if opposite gender. |
| Ten-Danse (entrainment) | 3 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| Assistance (assist) | 2 | Normal | status |  | nouvelle |  | Uses a random move known by a team member. |
| Clairvoyance (foresight) | 2 | Normal | status |  | nouvelle |  | Fighting, Normal hit Ghost. Evasiveness ignored. |
| Cogne (arm-thrust) | 2 | Combat | physical | 15 | exprimable | comme Charge Os | Hits 2-5 times in one turn. |
| Cotogarde (cotton-guard) | 2 | Plante | status |  | exprimable | comme Acidarmure | Raises the user's Defense by 3. |
| Fracass’Tête (head-smash) | 2 | Roche | physical | 150 | exprimable | comme Bélier | Has 1/2 recoil. |
| Réveil Forcé (wake-up-slap) | 2 | Combat | physical | 70 | nouvelle |  | Power doubles if target is asleep, and wakes it. |
| Souffle Glacé (frost-breath) | 2 | Glace | special | 60 | exprimable | comme Yama Arashi | Always results in a critical hit. |
| Spore Coton (cotton-spore) | 2 | Plante | status |  | exprimable | comme Regard Touchant | Lowers the target's Speed by 2. |
| Torgnoles (double-slap) | 2 | Normal | physical | 15 | exprimable | comme Furie | Hits 2-5 times in one turn. |
| Vent Argenté (silver-wind) | 2 | Insecte | special | 60 | exprimable | comme Pouvoir Antique | 10% chance to raise all stats by 1 (not acc/eva). |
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
| Râle Mâle (noble-roar) | 1 | Normal | status |  | exprimable | comme Chatouille | Lowers the target's Attack and Sp. Atk by 1. |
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
| Frustration (frustration) | 11 | bonheur (inexistant dans le jeu) |
| Puissance Cachée (hidden-power) | 11 | IV (inexistants dans le jeu) |
| Retour (return) | 11 | bonheur (inexistant dans le jeu) |
| Ombre Portée (shadow-sneak) | 9 | priorité +1 |
| Feinte (feint-attack) | 5 | cible autre que celle du jumeau (normal, jumeau any) |
| Astuce Force (power-trick) | 4 | mécanique à concevoir |
| Bang Sonique (boomburst) | 4 | cible : tous les adjacents ; son |
| Tourmente (torment) | 4 | mécanique à concevoir |
| Allègement (autotomize) | 3 | mécanique à concevoir |
| Éruption (eruption) | 3 | cible : tous les adversaires adjacents |
| Glas de Soin (heal-bell) | 3 | cible : toute l'équipe ; son ; longue portée |
| Saisie (snatch) | 3 | mécanique à concevoir ; priorité +4 |
| Séduction (captivate) | 3 | mécanique à concevoir ; cible : tous les adversaires adjacents |
| Ten-Danse (entrainment) | 3 | mécanique à concevoir |
| Assistance (assist) | 2 | mécanique à concevoir |
| Clairvoyance (foresight) | 2 | mécanique à concevoir |
| Cogne (arm-thrust) | 2 | coups multiples |
| Réveil Forcé (wake-up-slap) | 2 | mécanique à concevoir |
| Spore Coton (cotton-spore) | 2 | cible : tous les adversaires adjacents ; cible autre que celle du jumeau (allAdjacentFoes, jumeau normal) |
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
| Force Pure (pure-power) | nouveau | Méditikka, Charmina |  | Doubles Attack in battle. |
| Peau Dure (rough-skin) | nouveau | Carvanha, Sharpedo |  | Damages attacking Pokémon for 1/8 their max HP on contact. |
| Moins (minus) | nouveau | Négapi | Dynavolt, Élecsprint | Increases Special Attack to 1.5× when a friendly Pokémon has plus or minus. |
| Crachin (drizzle) | exprimable (comme Sable Volant) | Kyogre | Bekipan | Summons rain that lasts indefinitely upon entering battle. |
| Air Lock (air-lock) | exprimable (comme Ciel Gris) | Rayquaza |  | Negates all effects of weather, but does not prevent the weather itself. |
| Écran Fumée (white-smoke) | exprimable (comme Corps Sain) | Chartor |  | Prevents stats from being lowered by other Pokémon. |
| Garde Mystik (wonder-guard) | nouveau | Munja |  | Protects against damaging moves that are not super effective. |
| Homochromie (color-change) | nouveau | Kecleon |  | Changes type to match when hit by a damaging move. |
| Météo (forecast) | nouveau | Morphéo |  | Changes castform's type and form to match the weather. |
| Plus (plus) | nouveau | Posipi |  | Increases Special Attack to 1.5× when a friendly Pokémon has plus or minus. |
| Télépathe (telepathy) | nouveau |  | Tarsal, Kirlia, Gardevoir, Méditikka, Charmina, Okéoké | Protects against friendly Pokémon's damaging moves. |
| Light Metal (light-metal) | nouveau |  | Terhal, Métang, Métalosse, Registeel | Halves the Pokémon's weight. |
| Farceur (prankster) | nouveau |  | Ténéfix, Muciole, Lumivole | Raises non-damaging moves' priority by one stage. |
| Heavy Metal (heavy-metal) | nouveau |  | Galekid, Galegon, Galeking | Doubles the Pokémon's weight. |
| Pickpocket (pickpocket) | nouveau |  | Grainipiot, Pifeuil, Tengalice | Steals attacking Pokémon's held items on contact. |
| Lavabo (storm-drain) | exprimable (comme Paratonnerre) |  | Lilia, Vacilys | Redirects single-target water moves to this Pokémon where possible.  Absorbs Water moves, raising Special Attack one stage. |
| Lunatique (moody) | nouveau |  | Stalgamin, Oniglali | Raises a random stat two stages and lowers another one stage after each turn. |
| Normalise (normalize) | nouveau |  | Skitty, Delcatty | Makes the Pokémon's moves all act normal-type. |
| Soin Poison (poison-heal) | nouveau |  | Balignon, Chapignon | Heals for 1/8 max HP after each turn when poisoned in place of damage. |
| Aéroporté (wind-rider) | nouveau |  | Tengalice | Gives immunity to wind moves, and causes the Pokémon's Attack to increase by one stage when hit by one. |
| Chanceux (super-luck) | nouveau |  | Absol | Raises moves' critical hit rates one stage. |
| Coloforce (huge-power) | nouveau |  | Azurill | Doubles Attack in battle. |
| Contestation (contrary) | nouveau |  | Spinda | Inverts stat changes. |
| Frein (stall) | nouveau |  | Ténéfix | Makes the Pokémon move last within its move's priority bracket. |
| Herbivore (sap-sipper) | nouveau |  | Azurill | Absorbs grass moves, raising Attack one stage. |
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
| Baie Oran (oran-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to recover 10 HP. |
| Baie Papaya (iapapa-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike sour flavor. |
| Baie Wiki (wiki-berry) | utile en combat |  | Held: Consumed at 1/2 max HP to restore 1/8 max HP. Confuses Pokémon that dislike dry flavor. |
| Dent Océan (deep-sea-tooth) | utile en combat | Coquiperl | Doubles Clamperl’s Special Attack. Traded on a Clamperl: Holder evolves into Huntail. |
| Écaille Océan (deep-sea-scale) | utile en combat | Coquiperl | Doubles Clamperl’s Special Defense. Traded on a Clamperl: Holder evolves into Gorebyss. |
| Encens Mer (sea-incense) | utile en combat |  | Held: Water-Type moves from holder do 20% more damage. Breeding: Marill or Azumarill beget an Azurill Egg. |
| Rosée Âme (soul-dew) | utile en combat | Latias | Raises Latias and Latios’s Special Attack and Special Defense by 50%. |
| Vive Griffe (quick-claw) | utile en combat |  | Held: Holder has a 3/16 (18.75%) chance to move first. |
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
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 121 espèces |
| B | Talents de base manquants : Absentéisme, Force Pure, Peau Dure, Moins, Crachin, Air Lock, Écran Fumée, Garde Mystik, Homochromie, Météo, Plus | 11 talents, 14 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 32 capacités |
| C2 | Capacités nouvelles ou à adapter | 23 capacités (20 nouvelle, 3 à adapter) |
| D | Talents des autres emplacements | 19 talents (17 nouveau, 2 exprimable) |
| E | Cas particuliers : espèces sous le seuil, formes à part | 0 espèces, 6 à formes |
| F | Objets tenus utiles en combat | 13 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Jungko, Braségali, Laggron, Gardevoir, Ténéfix, Mysdibule, Galeking, Charmina, Élecsprint, Sharpedo, Camérupt, Altaria, Branette, Éoko, Absol, Oniglali, Drattak, Métalosse, Latias, Latios, Rayquaza.

Hors périmètre, non comptés : Téra Explosion (85 esp.).

Ordre conseillé : A (visible tout de suite), puis B, puis C1 et C2, D, E, F au fil des recettes. Le tri
« exprimable » est un premier tri par gabarit de description : chaque jumeau est à confirmer au cadrage du lot
(exemple : Représailles reste « nouvelle » faute de capacité codée qui double sa puissance selon l'ordre d'action).

## À décider avec l'humain

1. Lots A et B ensemble (135 espèces) ou A seul d'abord (121) ? Défaut : A puis B dans la foulée, B ne compte que
   11 talents et retire les 14 espèces dont le talent de base serait muet.
2. Frustration, Retour et Puissance Cachée (11 espèces chacune) : le jeu n'a ni bonheur ni IV. Défaut : ne pas
   les coder, comme pour la 2G, tant que la décision du plan 256 (question 2) n'est pas prise.
3. Formes à part : Morphéo (3 formes météo liées à Météo), Deoxys (3 formes), Primo-Kyogre et Primo-Groudon,
   Zigzaton et Linéon de Galar. Défaut : forme de base seule au lot A ; Morphéo et Deoxys en lot E ; les formes
   primales et de Galar hors de ce plan.
4. Poids de `sprites.bin` autour de 100 Mo. Défaut : on accepte et on surveille côté itch.io ; un chargement par
   génération serait un chantier à part.

## Critères de fin (par lot)

- A : `pnpm generation:inventory 3` donne « Déjà au roster » = 121 et 0 nom manquant ; `loadData()` charge sans
  erreur ; portrait et sprite visibles dans le sélecteur et en combat sur un échantillon ; `/ci-gate full` vert.
- B : l'inventaire donne « Talent de base non codé : 0 espèces » et « Déjà au roster » = 135.
- C à F : chaque capacité, talent ou objet a un test de mécanique pure dans le core, sort de l'inventaire et
  apparaît dans le catalogue de l'équipe sans l'étiquette « non implémenté ».

## Fait

Rien pour l'instant.
