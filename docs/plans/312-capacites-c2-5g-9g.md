# Plan 312 : les capacités à mécanique nouvelle des générations 5 à 9

> **Statut** : in-progress
> **Ouvert le** : 2026-12-23
> **Bloque la release ?** non, tout reste sur la branche jusqu'à la recette
> **Où** : carte TACHE-1, branche `reunion`. Suite du plan 269 (générations 2 à 4), même méthode, même banc de tests.
> **Hors périmètre** : les formes à part (lot E), Puissance Cachée (déjà écartée, on attend Champions). Aucun sprite nouveau.

## Ce que tu verras à l'écran

- Six protections nouvelles : Bouclier Royal, Blockhaus, Blocage, Piège de Fil et Rempart Brûlant punissent celui qui les frappe au contact ; Vigilance arrête les capacités de statut autour du lanceur.
- Des pièges qui tiennent l'adversaire tant que tu restes près de lui (Ancrage, Tisse Ombre, Croque Fort, Myria-Vagues), et Octoprise qui l'use à chaque tour.
- Des types qui changent en plein combat : Halloween et Maléfice Sylvain en ajoutent un troisième, Électrisation et Plasma Punch transforment les capacités, Techno-Buster et Coup Varia-Type suivent l'objet tenu.
- De gros coups qui se paient : Charge Glaive expose son lanceur, Coup Victoire et Ruée d'Or l'affaiblissent, Caboche-Kaboum lui coûte la moitié de ses PV.
- Second Souffle, qui remet debout un allié K.O.

## Compte

| Génération | Annoncées | Inventaire du 23/12 | Codées par le plan 269 | Déjà comptées dans une génération précédente | Restent |
|---|---|---|---|---|---|
| 5 | 24 | 25 | 10 | 0 | **14** (15 avec Puissance Cachée, écartée) |
| 6 | 25 | 25 | 10 | 1 (Sheauriken) | **14** |
| 7 | 27 | 27 | 8 | 2 (Dernier Mot, Chgt Vitesse) | **17** |
| 8 | 29 | 29 | 10 | 3 (Dernier Mot, Chgt Vitesse, Électrisation) | **16** |
| 9 | 40 | 40 | 9 | 3 (Dernier Mot, Croque Fort, Chgt Vitesse) | **28** |

Total : **89 capacités**, dont **86 à coder ici** et **3 à reporter** (section « Sans porteur ou à reporter »). Chaque capacité est rangée dans la première génération où elle apparaît à l'inventaire, pas dans celle de sa création (d'où Sheauriken en 5G).

Sur la branche `reunion` (24/12/2026) : **les 86 sont codées**. Avec les plans 314, 316 et 317, le jeu y compte 1 075 Pokémon et formes, 768 capacités, 292 talents et 220 objets.

## Règle de choix

1. L'effet de Pokémon Champions quand la capacité y est, sinon celui du dernier jeu qui l'a.
2. « Ce tour » = jusqu'au prochain tour du lanceur. « Tant que le lanceur est au combat » = tant qu'il est debout et à portée du lien (décision 579). Changer de Pokémon = se replier. « Les alliés » = ceux du rayon donné.
3. Forme : le nom d'abord (rayon = ligne, lame = arc de 3 cases, vent ou voix = cône, onde ou explosion = zone, ruée = ruée), puis la forme déjà donnée à la capacité la plus proche.

Légende de la colonne « Mécanisme » : **D** = données seules (`packages/data/src/overrides/tactical.ts`), **E** = petite extension d'un mécanisme existant, **N** = état nouveau (détaillé plus bas). Les chemins courts partent de `packages/core/src/`. « 1-3 » = portée de 1 à 3 cases. Puissance / précision ; « sûr » = ne rate pas.

---

## Génération 5 (14)

| Capacité | Portée et forme | Puiss. / préc. | Effet retenu | Mécanisme |
|---|---|---|---|---|
| Chgt Vitesse (shift-gear) | soi | statut | Vitesse +2, Attaque +1 | **D** `StatChange` |
| Engrenage (gear-up) | soi et alliés, rayon 2 | statut | Attaque et Atq. Spé. +1 à ceux qui ont Plus ou Minus | **D** `StatChange` avec `radius` et `abilityGate`, comme Magné-Contrôle |
| Chant Antique (relic-song) | cône 1-3, son | 75 / 100 | 10 % d'endormir | **D** `Status`. Le changement de forme de Meloetta attend le lot E |
| Coup Victoire (v-create) | ruée 3, contact | 180 / 95 | Défense, Déf. Spé. et Vitesse -1 au lanceur | **D** `StatChange` sur soi |
| Sheauriken (water-shuriken) | cible unique 1-3 | 15 / 100 | 2 à 5 coups | **D** `Damage.hits {2,5}` |
| Typhon Fulgurant (wildbolt-storm) | cône 1-3, vent | 100 / 80 | 20 % de paralyser ; sûr sous la pluie | **D** + une ligne dans `WEATHER_ACCURACY_TABLE` (`battle/weather-system.ts`), si elle manque sur la branche |
| Typhon Hivernal (bleakwind-storm) | cône 1-3, vent | 100 / 80 | 30 % de Vitesse -1 ; sûr sous la pluie | **D** + même table |
| Éclair Croix (fusion-bolt) | explosion 1-4, rayon 1 | 100 / 100 | Puissance doublée si la dernière capacité jouée sur le terrain est Flamme Croix | **E** nouveau `DynamicPowerKind`, lit `state.lastMoveUsedGlobally` (`battle/dynamic-power-system.ts`) |
| Flamme Croix (fusion-flare) | explosion 1-4, rayon 1 | 100 / 100 | Pareil, après Éclair Croix ; dégèle | **E** même résolveur |
| Techno-Buster (techno-blast) | ligne 5 | 120 / 100 | Prend le type du Module tenu (Aqua, Choc, Cryo, Pyro), Normal sinon | **E** `typeFromHeldPlate` généralisé en « type lu sur l'objet » (`battle/held-plate-type.ts`) + 4 objets à ajouter |
| Don Naturel (natural-gift) | cible unique 1-3 | selon la Baie / 100 | Type et puissance (80 ou 100) selon la Baie tenue, qui est consommée ; échoue sans Baie | **E** `requiresHeldBerry` + table Baie vers type et puissance (absente de `items.json`, à prendre chez Showdown) + consommation comme Dégommage |
| Rebondifeu (flame-burst) | cible unique 1-4 | 70 / 100 | Les coéquipiers de la cible à 1 case d'elle perdent 1/16 de leurs PV max | **E** effet « éclaboussure », Garde Magik protège |
| Vigilance (crafty-shield) | soi et alliés, rayon 2 | statut | Arrête les capacités de statut ennemies jusqu'au prochain tour du lanceur | **E** `DefensiveKind` nouveau, sur `checkWideGuardCover` (`battle/defense-check.ts`) |
| Patience (bide) | cible = dernier agresseur, à 3 cases au plus | sans / sûr | Encaisse, puis rend le double des dégâts subis | **N** état « Patience » |

## Génération 6 (14)

| Capacité | Portée et forme | Puiss. / préc. | Effet retenu | Mécanisme |
|---|---|---|---|---|
| Géo-Contrôle (geomancy) | soi, 2 tours | statut | Atq. Spé., Déf. Spé. et Vitesse +2 au second tour | **D** `twoTurnCharge` ; Herbe Pouvoir saute l'attente |
| Orage Adamantin (diamond-storm) | cône 1-3 | 100 / 95 | 50 % de Défense +2 au lanceur, un seul tirage | **D** `StatChange` sur soi avec `chance` |
| Bouclier Royal (kings-shield) | soi | statut | Arrête les attaques ; contact : Attaque -1 à l'agresseur. Laisse passer les capacités de statut | **E** table des boucliers |
| TrouDimensionnel (hyperspace-hole) | cible unique 1-4 | 80 / sûr | Traverse et brise les protections, traverse le Clone | **E** `bypassProtect` + retrait de `activeDefense` |
| Furie Dimension (hyperspace-fury) | cible unique 1-4 | 100 / sûr | Pareil, Défense -1 au lanceur, Hoopa Déchaîné seulement | **reportée au lot E** |
| Dernier Mot (parting-shot) | cible unique 1-2, puis repli 1-4, son | statut / 100 | Attaque et Atq. Spé. -1, repli seulement si une baisse a eu lieu | **E** ciblage `HitAndRun` pour une capacité de statut |
| Flying Press (flying-press) | ruée 3, contact | 100 / 95 | Combat et Vol à la fois ; interdit sous Gravité ; double et sûr contre Lilliput | **E** second type dans `battle/move-effectiveness.ts`, `disabledUnderGravity` |
| Myria-Flèches (thousand-arrows) | cône 1-3 | 90 / 100 | Touche les Pokémon en l'air (neutre sur Vol la première fois) et les cloue au sol | **E** effet `SmackDown` + exception d'immunité Sol |
| Myria-Vagues (thousand-waves) | zone rayon 2 | 90 / 100 | Piège les cibles tant que le lanceur reste à 2 cases | **E** rayon de lien |
| Sanction Suprême (core-enforcer) | cône 1-3 | 100 / 100 | Supprime le talent de la cible si elle a agi depuis la dernière action du lanceur | **E** condition sur `SuppressAbility`, lue par `happenedSinceLastAction` |
| Verrou Enchanté (fairy-lock) | zone rayon 3, lanceur compris | statut | Personne dans la zone ne peut se déplacer à son prochain tour | **E** `Trapped` sans lien, durée 1 (2 pour le lanceur, dont le tour en cours compte) |
| Halloween (trick-or-treat) | cible unique 1 | statut / 100 | Ajoute le type Spectre | **N** troisième type |
| Maléfice Sylvain (forests-curse) | cible unique 1 | statut / 100 | Ajoute le type Plante | **N** même état |
| Électrisation (electrify) | cible unique 1-3 | statut | Les capacités de la cible sont de type Électrik jusqu'à la fin de son prochain tour | **N** état « Électrisé » |

## Génération 7 (17)

| Capacité | Portée et forme | Puiss. / préc. | Effet retenu | Mécanisme |
|---|---|---|---|---|
| Ancrage (anchor-shot) | cible unique 1, contact | 90 / 100 | Piège la cible tant que le lanceur reste à côté | **D** `Status` `Trapped` `positionLinked` |
| Écrous d'Poing (double-iron-bash) | cible unique 1, contact, poing | 60 / 100 | 2 coups, 30 % d'apeurer | **D** `hits: 2` + `Flinch` |
| Tisse Ombre (spirit-shackle) | cible unique 1-3 | 90 / 100 | Piège la cible tant que le lanceur reste à 3 cases | **E** rayon de lien |
| Amass'Sable (shore-up) | soi | statut | Rend 1/2 des PV, 2/3 sous tempête de sable | **E** `battle/handlers/handle-heal-self.ts` |
| Purification (purify) | cible unique 1-3 | statut | Guérit le statut majeur de la cible ; si oui, le lanceur récupère 1/2 de ses PV | **E** soin de statut de la cible |
| Aria de l'Écume (sparkling-aria) | zone rayon 2, son | 90 / 100 | Guérit la brûlure des cibles touchées | **E** même soin, limité à la brûlure |
| Caboche-Kaboum (mind-blown) | zone rayon 2 | 150 / 100 | Le lanceur perd 1/2 de ses PV max (arrondi au-dessus), même s'il rate ; Moiteur annule tout, sans perte | **E** `battle/handlers/handle-recoil.ts` + Moiteur séparée de l'auto-K.O. |
| Dracacophonie (clangorous-soul) | soi, son | statut | Paie 33 % de ses PV max, +1 à cinq statistiques ; échoue s'il n'a pas assez de PV ou si tout est au maximum | **E** Cognobidon généralisé (`battle/handlers/buff-status/handle-belly-drum.ts`) |
| Choc Météore (sunsteel-strike) | ruée 3, contact | 100 / 100 | Ignore le talent de la cible | **E** `ignoresBreakableAbilities` lit aussi la capacité |
| Rayon Spectral (moongeist-beam) | ligne 5 | 100 / 100 | Pareil | **E** pareil |
| Photo-Geyser (photon-geyser) | cible unique 1-4 | 100 / 100 | Pareil ; devient physique si l'Attaque du lanceur dépasse son Atq. Spé., crans compris | **E** pareil + catégorie choisie dans `resolveEffectiveMove` |
| Clepto-Mânes (spectral-thief) | cible unique 1, contact | 90 / 100 | Vole les hausses de la cible avant de frapper ; traverse le Clone | **E** effet joué avant les dégâts, base `handle-transfer-stat-stages.ts` |
| Coup Varia-Type (multi-attack) | cible unique 1, contact | 120 / 100 | Prend le type de la ROM tenue, Normal sinon | **E** type lu sur l'objet + 17 ROM |
| Danse Éveil (revelation-dance) | zone rayon 1, danse | 100 / 100 | Prend le premier type du lanceur | **E** `resolveEffectiveMove` |
| Blockhaus (baneful-bunker) | soi | statut | Arrête attaques et statuts ; contact : empoisonne l'agresseur | **E** table des boucliers |
| Plasma Punch (plasma-fists) | cible unique 1, contact, poing | 100 / 100 | Jusqu'au prochain tour du lanceur, les capacités Normal lancées à 3 cases de lui deviennent Électrik | **N** état « Déluge Plasmique » |
| Sommation (instruct) | cible unique 1-3 | statut | La cible rejoue sa dernière capacité | **reportée**, sans porteur |

## Génération 8 (16)

| Capacité | Portée et forme | Puiss. / préc. | Effet retenu | Mécanisme |
|---|---|---|---|---|
| Griffes Funestes (dire-claw) | cible unique 1, contact, tranchante | 80 / 100 | 30 % : poison, paralysie ou sommeil au hasard (valeur Champions) | **D** `Status.statuses[]` |
| Hache de Pierre (stone-axe) | cible unique 1, contact, tranchante | 65 / 90 | Pose un Piège de Roc sur la case de la cible, si le coup touche | **D** `PostEntryHazard` |
| Nappage (decorate) | allié à 1 case | statut | Attaque et Atq. Spé. +2 à l'allié | **D** `targetsAlly`, comme Coaching |
| Overdrive (overdrive) | cône 1-3, son | 80 / 100 | Aucun | **D** |
| Tir de Précision (snipe-shot) | cible unique 1-4 | 85 / 100 | Critique plus fréquent. L'effet « ignore les redirections » n'a pas d'objet ici | **D** `critRatio` |
| Roue Libre (aura-wheel) | ruée 3 | 110 / 100 | Vitesse +1 au lanceur ; Morpeko seulement | **D** `requiresSpecies`. Le type Ténèbres du mode Affamé attend le lot E |
| Selve Salvatrice (jungle-healing) | soi et alliés, rayon 2 | statut | Rend 25 % des PV et guérit le statut | **D** comme Prière Lunaire ; sans porteur |
| Croque Fort (jaw-lock) | cible unique 1, contact, morsure | 80 / 100 | Ni l'un ni l'autre ne peut se déplacer tant qu'ils sont côte à côte | **E** `Trapped` posé aussi sur le lanceur, lié à la cible |
| Ultime Bastion (no-retreat) | soi | statut | +1 à cinq statistiques, ne peut plus se déplacer ; ne se relance pas | **E** `Trapped` sans fin sur soi ; sans porteur |
| Octoprise (octolock) | cible unique 1 | statut / 100 | Piège la cible ; Défense et Déf. Spé. -1 à chaque fin de son tour | **E** baisse par tour sur `Trapped`, à côté de `damagePerTurn` (`battle/handlers/trapped-tick-handler.ts`) |
| Blocage (obstruct) | soi | statut | Arrête les attaques ; contact : Défense -2 à l'agresseur | **E** table des boucliers |
| Draco-Flèches (dragon-darts) | cible unique 1-4 | 50 / 100 | 2 coups ; un sur chacun s'il y a un second ennemi à 1 case de la cible ; les deux sur l'autre si l'un ne peut pas être touché | **E** choix des cibles avant `handle-damage.ts` |
| Force G (grav-apple) | cible unique 1-3 | 90 / 100 | Défense -1 ; puissance x1,5 si la cible est dans une zone Gravité | **E** `DynamicPowerKind`, lit `isInFieldGlobalZone` |
| Thérémonie (teatime) | zone rayon 3, lanceur compris | statut | Tous mangent leur Baie aussitôt ; échoue si personne n'en a | **E** `battle/eat-berry.ts` appelé sur chaque cible |
| Change-Côté (court-change) | cible unique 1-3 | statut / 100 | Échange les écrans et voiles du lanceur et de la cible, retourne le Vent Arrière | **E** `battle/aura-system.ts`, `battle/tailwind-system.ts` |
| Goudronnage (tar-shot) | cible unique 1-3 | statut / 100 | Vitesse -1, puis faiblesse au Feu doublée | **reportée**, sans porteur |

## Génération 9 (28)

| Capacité | Portée et forme | Puiss. / préc. | Effet retenu | Mécanisme |
|---|---|---|---|---|
| Habanerage (spicy-extract) | cible unique 1-3 | statut / sûr | Attaque +2 et Défense -2 à la cible | **D** |
| Lame Psychique (psyblade) | arc de 3 cases, contact, tranchante | 80 / 100 | x1,5 si le lanceur est sur un Champ Électrifié | **D** `fieldTerrainPowerBonus` |
| Lame Puissante (mighty-cleave) | arc de 3 cases, contact, tranchante | 95 / 100 | Traverse les protections | **D** `bypassProtect` ; sans porteur |
| Lame Tachyonique (tachyon-cutter) | arc de 3 cases, tranchante | 50 / sûr | 2 coups | **D** ; sans porteur |
| Magie Florale (flower-trick) | cible unique 1-3 | 70 / sûr | Toujours critique | **D** `alwaysCrit` |
| Mortier Matcha (matcha-gotcha) | cône 1-3 | 80 / 90 | Rend la moitié des dégâts ; 20 % de brûler ; dégèle | **D** `Drain` + `Status` |
| Ruée d'Or (make-it-rain) | cône 1-3 | 120 / 95 | Atq. Spé. -2 au lanceur (valeur Champions), une seule fois | **D** |
| Triple Plongeon (triple-dive) | cible unique 1, contact | 35 / 95 | 3 coups | **D** `hits: 3` |
| Massue Liane (ivy-cudgel) | cible unique 1-2 | 100 / 100 | Critique plus fréquent ; type du masque | **D** en Plante ; les masques et leurs types attendent le lot E |
| Double Décharge (double-shock) | cible unique 1, contact, poing | 120 / 100 | Exige le type Électrik, le retire après le coup | **E** `requiresUserType` + `RemoveType`, dont la raison est écrite en dur pour Flamme Ultime |
| Prolifération (population-bomb) | cible unique 1, contact, tranchante | 20 / 90 | 10 coups, un jet de précision par coup ; Multi-Coups : 10 sans nouveau jet ; Dé Pipé : 4 à 10 | **E** `perHitAccuracy` + `getHitCount` |
| Marteau Mastoc (gigaton-hammer) | cible unique 1 | 160 / 100 | Interdit deux tours de suite | **E** `previousTurnMoveId`, comme Tourmente (`battle/torment-system.ts`) |
| Laser Hasard (fickle-beam) | ligne 5 | 80 / 100 | 30 % de puissance doublée | **E** tirage, plus fourchette dans `battle/hit-power-range.ts` |
| Hydrovapeur (hydro-steam) | cible unique 1-3 | 80 / 100 | x1,5 sous le soleil au lieu de x0,5 ; dégèle | **E** exception dans `getWeatherBpModifier` |
| Fulgurayon (electro-shot) | ligne 5, 2 tours | 130 / 100 | Atq. Spé. +1 à la charge ; part tout de suite sous la pluie, bonus compris | **E** `sunSkipsCharge` généralisé en « météo qui saute la charge » |
| Nitro Crash (collision-course) | ruée 3, contact | 100 / 100 | Dégâts x4/3 si super efficace | **E** multiplicateur dans `battle/damage-context.ts` |
| Turbo Volt (electro-drift) | ruée 3, contact | 100 / 100 | Pareil | **E** pareil ; sans porteur |
| Décharnement (fillet-away) | soi | statut | Paie 1/2 de ses PV max ; Attaque, Atq. Spé. et Vitesse +2 | **E** avec Dracacophonie |
| Piège de Fil (silk-trap) | soi | statut | Arrête les attaques ; contact : Vitesse -1 à l'agresseur | **E** table des boucliers |
| Rempart Brûlant (burning-bulwark) | soi | statut | Arrête les attaques ; contact : brûle l'agresseur | **E** table des boucliers |
| Toupie Éclat (mortal-spin) | zone rayon 1, contact | 30 / 100 | Empoisonne ; libère le lanceur des pièges, de Vampigraine et des entraves | **E** `RemoveEntryHazards` élargi |
| Grand Nettoyage (tidy-up) | soi, rayon 3 | statut | Attaque et Vitesse +1 ; retire Clones et pièges des deux camps | **E** même effet + retrait des Clones |
| Décalquage (doodle) | cible unique 1 | statut / 100 | Le lanceur et ses alliés à 2 cases prennent le talent de la cible | **E** `battle/handlers/ability-manip/handle-copy-ability.ts` |
| Plat du Jour (order-up) | cible unique 1 | 80 / 100 | Attaque +1 au lanceur si un allié vivant ayant Commandant est à 2 cases | **E** condition d'effet ; sinon dégâts seuls |
| Second Souffle (revival-blessing) | case d'un allié K.O., au contact | statut | Le ranime à 50 % de ses PV ; une fois par combat et par lanceur ; 1800 de CT | **E** `battle/handlers/handle-revive-or-heal.ts` + marque « déjà utilisé » |
| Bombe au Sirop (syrup-bomb) | explosion 2-4, rayon 1 | 60 / 90 | Vitesse -1 à la fin de chacun des 3 prochains tours de la cible | **N** état « Englué » |
| Salaison (salt-cure) | cible unique 1-3 | 40 / 100 | Perd 1/16 des PV max par tour, 1/8 pour Eau et Acier (valeurs Champions), jusqu'à son K.O. ou celui du lanceur ; un seul Pokémon salé par lanceur | **N** état « Salé » |
| Charge Glaive (glaive-rush) | ruée 3, contact | 120 / 100 | Jusqu'à son prochain tour, le lanceur subit le double et tout le touche | **N** état « Exposé » |

---

## Sans porteur ou à reporter

Sept n'ont **aucun porteur jouable** : l'espèce n'a pas de sprite et manque au roster.

| Capacité | Porteur manquant | Défaut |
|---|---|---|
| Selve Salvatrice, Lame Puissante, Lame Tachyonique | Zarude, Roc-de-Fer, Chef-de-Fer | Les écrire : données seules, prêtes quand le sprite arrive |
| Ultime Bastion, Turbo Volt | Hexadron, Miraidon | Les écrire : le mécanisme sert déjà à Croque Fort et à Nitro Crash |
| Goudronnage | Monthracite | **Reporter** : un état nouveau pour personne |
| Sommation | Gouroutan | **Reporter** : faire rejouer un autre Pokémon touche au cœur du tour |

**Furie Dimension** a un porteur (Hoopa), mais exige sa forme Déchaînée : à faire au lot E, avec la forme. Une ligne de données suffira, TrouDimensionnel apporte le mécanisme.

---

## Découpage en lots

Un lot = un commit. À l'intérieur d'une génération, l'ordre est celui du tableau. Une génération est finie avant de passer à la suivante.

| Lot | Capacités | Nature | Fichiers sensibles |
|---|---|---|---|
| **5a** données | Chgt Vitesse, Engrenage, Chant Antique, Coup Victoire, Sheauriken, Typhon Fulgurant, Typhon Hivernal | D | A |
| **5b** puissance et type lus ailleurs | Éclair Croix, Flamme Croix, Techno-Buster, Don Naturel | E | A, B, C |
| **5c** autour de la cible, autour du lanceur | Rebondifeu, Vigilance | E | A, C, D |
| **5d** Patience | Patience | N | A, B, F |
| **6a** données | Géo-Contrôle, Orage Adamantin | D | A |
| **6b** boucliers | Bouclier Royal, TrouDimensionnel | E, pose la table commune | A, D |
| **6c** pièges | Myria-Vagues, Verrou Enchanté | E, pose le rayon de lien | A, E |
| **6d** air, sol, talent | Myria-Flèches, Flying Press, Sanction Suprême | E | A, C |
| **6e** types en combat | Halloween, Maléfice Sylvain, Électrisation | N | A, B, F |
| **6f** Dernier Mot | Dernier Mot | E | A, B |
| **7a** données et pièges | Ancrage, Écrous d'Poing, Tisse Ombre | D, E | A, E |
| **7b** soins et PV payés | Amass'Sable, Purification, Aria de l'Écume, Caboche-Kaboum, Dracacophonie | E | A, B |
| **7c** ignorer les talents | Choc Météore, Rayon Spectral, Photo-Geyser | E | A, B, C |
| **7d** types variables | Coup Varia-Type, Danse Éveil, Plasma Punch | E, N | A, B, F |
| **7e** contact | Blockhaus, Clepto-Mânes | E | A, C, D |
| **8a** données | Griffes Funestes, Hache de Pierre, Nappage, Overdrive, Tir de Précision, Roue Libre, Selve Salvatrice | D | A |
| **8b** pièges | Croque Fort, Ultime Bastion, Octoprise | E | A, E |
| **8c** dégâts et bouclier | Draco-Flèches, Force G, Blocage | E | A, C, D |
| **8d** terrain et Baies | Thérémonie, Change-Côté | E | A |
| **9a** données | Habanerage, Lame Psychique, Lame Puissante, Lame Tachyonique, Magie Florale, Mortier Matcha, Ruée d'Or, Triple Plongeon, Massue Liane | D | A |
| **9b** puissance et météo | Laser Hasard, Hydrovapeur, Fulgurayon, Nitro Crash, Turbo Volt, Prolifération | E | A, B, C |
| **9c** conditions du lanceur | Double Décharge, Marteau Mastoc, Décharnement, Plat du Jour | E | A, B |
| **9d** boucliers | Piège de Fil, Rempart Brûlant | E, une ligne chacune | A, D |
| **9e** nettoyage et talents | Toupie Éclat, Grand Nettoyage, Décalquage | E | A, E |
| **9f** états qui durent | Bombe au Sirop, Salaison, Charge Glaive | N | A, C, F |
| **9g** Second Souffle | Second Souffle | E | A, B |

**Groupes de fichiers partagés.** Deux lots qui ont une lettre commune autre que A ne se codent pas en parallèle.

- **A**, touché par tous : `packages/data/src/overrides/tactical.ts`, les compteurs de capacités de `BattleEngine.integration.test.ts` et `load-data.test.ts`. Conflits simples, à régler à l'intégration.
- **B**, moteur : `battle/BattleEngine.ts` (`resolveEffectiveMove`, `meetsUsageConditions`, charge, `getLegalActions`, `handleKo`), `types/move-definition.ts`.
- **C**, dégâts : `battle/handlers/handle-damage.ts`, `battle/damage-calculator.ts`, `battle/damage-context.ts`, `battle/dynamic-power-system.ts`, `battle/move-effectiveness.ts`, `battle/hit-power-range.ts`.
- **D**, protections : `battle/defense-check.ts`, `battle/effect-processor.ts`, `enums/defensive-kind.ts`.
- **E**, entraves : `battle/handlers/handle-status.ts`, `battle/handlers/trapped-tick-handler.ts`, `battle/position-linked-statuses.ts`.
- **F**, affichage des états : `enums/status-type.ts`, `enums/battle-event-type.ts`, `types/battle-event.ts`, `packages/ui-dom/src/BattleLogFormatter.ts`, `packages/ui-dom/src/move-tooltip.ts`, `packages/view-core/src/battle-orchestrator.ts`, `packages/view-core/src/floating-text-content.ts`, `packages/app/src/i18n/`.

Tout effet nouveau touche aussi `enums/effect-kind.ts`, `types/effect.ts` et `ai/action-scorer.ts` : même prudence. Trois lots ouvrent la voie et passent avant ceux qui en dépendent : **6b** (boucliers) avant 7e, 8c, 9d ; **6c** (rayon de lien) avant 7a et 8b ; **5b** (type lu sur l'objet) avant 7d.

---

## État des 86 capacités

Au 24/12 : **86 faites**, plus 3 reportées. « Tronc commun » : déjà présentes quand `c2-7g-9g` est partie de `c2-suite`. Tout est réuni sur `reunion`.

| N° | Capacité | Lot | État | Branche |
|---|---|---|---|---|
| 1 | Chgt Vitesse | 5a | faite | tronc commun |
| 2 | Engrenage | 5a | faite | tronc commun |
| 3 | Chant Antique | 5a | faite | tronc commun |
| 4 | Coup Victoire | 5a | faite | tronc commun |
| 5 | Sheauriken | 5a | faite | tronc commun |
| 6 | Typhon Fulgurant | 5a | faite | tronc commun |
| 7 | Typhon Hivernal | 5a | faite | tronc commun |
| 8 | Éclair Croix | 5b | faite | tronc commun |
| 9 | Flamme Croix | 5b | faite | tronc commun |
| 10 | Techno-Buster | 5b | faite | tronc commun |
| 11 | Don Naturel | 5b | faite | tronc commun |
| 12 | Rebondifeu | 5c | faite | tronc commun |
| 13 | Vigilance | 5c | faite | tronc commun |
| 14 | Patience | 5d | faite | tronc commun |
| 15 | Géo-Contrôle | 6a | faite | tronc commun |
| 16 | Orage Adamantin | 6a | faite | tronc commun |
| 17 | Bouclier Royal | 6b | faite | tronc commun |
| 18 | TrouDimensionnel | 6b | faite | tronc commun |
| 19 | Myria-Vagues | 6c | faite | tronc commun |
| 20 | Verrou Enchanté | 6c | faite | tronc commun |
| 21 | Myria-Flèches | 6d | faite | tronc commun |
| 22 | Flying Press | 6d | faite | tronc commun |
| 23 | Sanction Suprême | 6d | faite | tronc commun |
| 24 | Halloween | 6e | faite | `c2-suite` |
| 25 | Maléfice Sylvain | 6e | faite | `c2-suite` |
| 26 | Électrisation | 6e | faite | `c2-suite` |
| 27 | Dernier Mot | 6f | faite | `c2-suite` |
| 28 | Ancrage | 7a | faite | `c2-7g-9g` |
| 29 | Écrous d'Poing | 7a | faite | `c2-7g-9g` |
| 30 | Tisse Ombre | 7a | faite | `c2-7g-9g` |
| 31 | Amass'Sable | 7b | faite | `c2-suite` |
| 32 | Purification | 7b | faite | `c2-suite` |
| 33 | Aria de l'Écume | 7b | faite | `c2-suite` |
| 34 | Caboche-Kaboum | 7b | faite | `c2-suite` |
| 35 | Dracacophonie | 7b | faite | `c2-suite` |
| 36 | Choc Météore | 7c | faite | `c2-suite` |
| 37 | Rayon Spectral | 7c | faite | `c2-suite` |
| 38 | Photo-Geyser | 7c | faite | `c2-suite` |
| 39 | Coup Varia-Type | 7d | faite | `c2-suite` |
| 40 | Danse Éveil | 7d | faite | `c2-suite` |
| 41 | Plasma Punch | 7d | faite | `c2-suite` |
| 42 | Blockhaus | 7e | faite | `c2-suite` |
| 43 | Clepto-Mânes | 7e | faite | `c2-suite` |
| 44 | Griffes Funestes | 8a | faite | `c2-7g-9g` |
| 45 | Hache de Pierre | 8a | faite | `c2-7g-9g` |
| 46 | Nappage | 8a | faite | `c2-7g-9g` |
| 47 | Overdrive | 8a | faite | `c2-7g-9g` |
| 48 | Tir de Précision | 8a | faite | `c2-7g-9g` |
| 49 | Roue Libre | 8a | faite | `c2-7g-9g` |
| 50 | Selve Salvatrice | 8a | faite | `c2-7g-9g` |
| 51 | Croque Fort | 8b | faite | `c2-7g-9g` |
| 52 | Ultime Bastion | 8b | faite | `c2-7g-9g` |
| 53 | Octoprise | 8b | faite | `c2-7g-9g` |
| 54 | Draco-Flèches | 8c | faite | `c2-7g-9g` |
| 55 | Force G | 8c | faite | `c2-7g-9g` |
| 56 | Blocage | 8c | faite | `c2-7g-9g` |
| 57 | Thérémonie | 8d | faite | `c2-7g-9g` |
| 58 | Change-Côté | 8d | faite | `c2-7g-9g` |
| 59 | Habanerage | 9a | faite | `c2-7g-9g` |
| 60 | Lame Psychique | 9a | faite | `c2-7g-9g` |
| 61 | Lame Puissante | 9a | faite | `c2-7g-9g` |
| 62 | Lame Tachyonique | 9a | faite | `c2-7g-9g` |
| 63 | Magie Florale | 9a | faite | `c2-7g-9g` |
| 64 | Mortier Matcha | 9a | faite | `c2-7g-9g` |
| 65 | Ruée d'Or | 9a | faite | `c2-7g-9g` |
| 66 | Triple Plongeon | 9a | faite | `c2-7g-9g` |
| 67 | Massue Liane | 9a | faite | `c2-7g-9g` |
| 68 | Laser Hasard | 9b | faite | `c2-7g-9g` |
| 69 | Hydrovapeur | 9b | faite | `c2-7g-9g` |
| 70 | Fulgurayon | 9b | faite | `c2-7g-9g` |
| 71 | Nitro Crash | 9b | faite | `c2-7g-9g` |
| 72 | Turbo Volt | 9b | faite | `c2-7g-9g` |
| 73 | Prolifération | 9b | faite | `c2-7g-9g` |
| 74 | Double Décharge | 9c | faite | `c2-7g-9g` |
| 75 | Marteau Mastoc | 9c | faite | `c2-7g-9g` |
| 76 | Décharnement | 9c | faite | `c2-7g-9g` |
| 77 | Plat du Jour | 9c | faite | `c2-7g-9g` |
| 78 | Piège de Fil | 9d | faite | `c2-7g-9g` |
| 79 | Rempart Brûlant | 9d | faite | `c2-7g-9g` |
| 80 | Toupie Éclat | 9e | faite | `c2-7g-9g` |
| 81 | Grand Nettoyage | 9e | faite | `c2-7g-9g` |
| 82 | Décalquage | 9e | faite | `c2-7g-9g` |
| 83 | Bombe au Sirop | 9f | faite | `c2-7g-9g` |
| 84 | Salaison | 9f | faite | `c2-7g-9g` |
| 85 | Charge Glaive | 9f | faite | `c2-7g-9g` |
| 86 | Second Souffle | 9g | faite | `c2-7g-9g` |
| - | Furie Dimension | E | reportée, avec la forme Déchaînée de Hoopa | - |
| - | Sommation | - | reportée, sans porteur | - |
| - | Goudronnage | - | reportée, sans porteur | - |

## Mécanismes nouveaux

### États nouveaux

**Patience** (5d)
- État : sur le lanceur, tours restants, dégâts encaissés, dernier agresseur.
- Début : au lancement. Il encaisse ce tour et le suivant, sans pouvoir ni se déplacer ni choisir autre chose.
- Fin : à son troisième tour il rend le double. Échoue s'il n'a rien subi, ou si l'agresseur est K.O. ou à plus de 3 cases. Le K.O., le sommeil et le gel l'interrompent.
- Interactions : dégâts fixes, sans type, donc un Spectre est touché. Abri de la cible arrête le renvoi. Les dégâts pris par le Clone du lanceur ne comptent pas. Garde Magik et la météo ne changent rien : seuls les coups directs comptent. Non appelable par Métronome (verrou sur plusieurs tours).
- Annulation du déplacement : sans objet, il ne se déplace pas.
- Affiché : « X attend son heure », puis « X rend les coups ! » ; icône de charge pendant l'attente.
- IA et prévision : montrer le double des dégâts déjà encaissés. L'IA ne la lance que si un ennemi peut la frapper avant son troisième tour, et évite de frapper un Pokémon en Patience sans pouvoir le mettre K.O.

**Troisième type** (6e : Halloween, Maléfice Sylvain)
- État : un champ `addedType` sur le Pokémon, ajouté à la fin des types dans `resolveBaseTypes` (`battle/effective-flying.ts`), seul point de lecture des types.
- Début : à l'impact. Échoue si la cible a déjà ce type. Le second des deux remplace le premier.
- Fin : au K.O., ou quand les types sont remplacés en entier (Détrempage, Morphing, Protéen).
- Interactions : arrêté par Abri, renvoyé par Reflet Magik et Miroir Magik, arrêté par le Clone. Un Pokémon devenu Spectre est immunisé contre Normal et Combat ; devenu Plante, contre les poudres et Vampigraine. Garde Magik et la météo : sans effet direct.
- Annulation du déplacement : rien à faire, `restoreMon` recopie tout le Pokémon.
- Affiché : événement de changement de type existant, avec une raison nouvelle ; la fiche montre trois types.
- IA et prévision : l'efficacité suit d'elle-même puisque la lecture est unique. L'IA note la capacité par le gain d'efficacité de ses propres attaques et de celles de son équipe, et l'évite si elle donne une immunité contre elles.

**Électrisé** (6e : Électrisation)
- État : volatil sur la cible, dans `TIMED_VOLATILES`, durée 1.
- Début : à l'impact. Fin : à la fin du prochain tour de la cible, ou au K.O.
- Interactions : le type est changé en dernier dans `resolveEffectiveMove`, après Normalise et Peau Céleste, qui gardent leur bonus de puissance (Showdown). Arrêté par Abri ; traverse le Clone seulement si la donnée de référence le dit (elle ne le dit pas). Motorisé, Absorbe-Volt et Paratonnerre réagissent au nouveau type. Garde Magik et météo : sans effet ; un Hydrocanon électrisé perd le bonus de la pluie.
- Annulation du déplacement : rien à faire, l'état est sur le Pokémon.
- Affiché : « Les capacités de X deviennent Électrik » et étiquette d'état ; l'infobulle des capacités montre le type changé.
- IA et prévision : la prévision passe déjà par `resolveEffectiveMove`. L'IA la note quand son équipe résiste mieux à l'Électrik qu'aux types de la cible.

**Déluge Plasmique** (7d : Plasma Punch)
- État : volatil sur le lanceur, dans `UNTIL_NEXT_TURN_VOLATILES` (`battle/handlers/until-next-turn-expire-handler.ts`).
- Début : quand le coup touche. Fin : au prochain tour du lanceur, ou à son K.O.
- Interactions : toute capacité Normal lancée à 3 cases ou moins de lui, amie ou ennemie, devient Électrik. La distance se lit au moment du lancer : s'éloigner suffit à y échapper. Passe avant Électrisation, après Normalise. Rien si le coup est arrêté par Abri ; actif même si le Clone encaisse.
- Annulation du déplacement : la distance est relue à chaque fois, rien à restaurer.
- Affiché : « Un déluge de plasma entoure X » ; la zone de 3 cases se voit au survol, comme les auras.
- IA et prévision : lue dans `resolveEffectiveMove`, donc juste d'office. L'IA note seulement les dégâts.

**Englué** (9f : Bombe au Sirop)
- État : volatil sur la cible, 3 tours, identifiant du lanceur.
- Début : à l'impact ; ne se cumule pas et ne se relance pas tant qu'il dure. Fin : après la troisième baisse, au K.O. de la cible ou au K.O. du lanceur.
- Interactions : la baisse vient d'un adversaire, donc Corps Sain, Écran Fumée et Brume l'arrêtent, et Acharné réagit. Abri et le Clone arrêtent la pose. Pare-Balles arrête la capacité. Garde Magik ne protège pas : ce ne sont pas des dégâts.
- Annulation du déplacement : la baisse tombe en fin de tour, rien à défaire.
- Affiché : « X est couvert de sirop », puis la baisse de Vitesse habituelle à chaque tour.
- IA et prévision : l'annoncer comme un effet, pas comme des dégâts. L'IA la note comme Vitesse -2 et l'évite sur une cible déjà engluée.

**Salé** (9f : Salaison)
- État : volatil sur la cible, sans durée, identifiant du lanceur.
- Début : à l'impact, à 100 %. Fin : au K.O. de la cible ou du lanceur, ou quand ce lanceur sale un autre Pokémon (réponse de Michaël, 2026-12-24 ; « la nouvelle cible libère l'ancienne » est notre lecture, à confirmer en recette). Toupie Éclat ne l'enlève pas, comme dans les jeux. Une cible déjà salée par un autre garde le premier sel.
- Interactions : perte en fin de tour, sur le modèle de `battle/handlers/cursed-tick-handler.ts`. 1/8 si la cible est Eau ou Acier au moment de la perte. Garde Magik épargne. Abri et le Clone arrêtent la pose. Écran Poudre et Cape Obscure aussi (effet secondaire).
- Annulation du déplacement : rien à défaire.
- Affiché : « X est salé », puis dégâts de fin de tour avec leur cause au journal.
- IA et prévision : compter la perte de fin de tour comme Malédiction ; bonus sur une cible Eau, Acier ou à gros PV ; rien sur une cible déjà salée ; changer de cible coûte la valeur du sel perdu.

**Exposé** (9f : Charge Glaive)
- État : volatil sur le lanceur, dans `UNTIL_NEXT_TURN_VOLATILES`.
- Début : quand le coup touche. Fin : au début de son prochain tour, ou au K.O.
- Interactions : dégâts directs doublés dans `battle/damage-context.ts`, précision sûre dans `battle/accuracy-check.ts`. Ne traverse ni Abri ni l'état hors d'atteinte. Le Clone subit aussi le double. Garde Magik et la météo ne changent rien.
- Annulation du déplacement : attaquer puis se déplacer puis annuler laisse l'état, il vient de l'attaque.
- Affiché : « X baisse sa garde » et étiquette d'état ; la prévision des ennemis montre 100 % et le double.
- IA et prévision : `estimateDamage` lit le même contexte que le vrai coup. L'IA retire à la note de Charge Glaive le double de la menace qu'elle subira avant de rejouer, sauf K.O. qui vide la menace.

### Extensions qui changent une règle

**Table des boucliers** (6b, puis 7e, 8c, 9d). Une seule table : pour chaque bouclier, ce qu'il arrête (tout, ou les attaques seulement) et ce que coûte le contact.

| Bouclier | Arrête les statuts | Contact |
|---|---|---|
| Pico-Défense (existant) | oui | 1/8 des PV |
| Bouclier Royal | non | Attaque -1 |
| Blockhaus | oui | poison |
| Blocage | non | Défense -2 |
| Piège de Fil | non | Vitesse -1 |
| Rempart Brûlant | non | brûlure |

- Début et fin comme Abri : jusqu'au prochain tour du lanceur, de face et de côté, dos découvert. Aucune limite à les enchaîner, comme Abri aujourd'hui.
- La punition s'applique une fois par capacité, même à plusieurs coups. Pare-Effet et Longue Portée l'évitent. Garde Magik n'évite que les PV de Pico-Défense, pas les baisses ni les statuts.
- Affiché : l'événement de défense existant, puis la baisse ou le statut.
- IA et prévision : `isShieldedFrom` doit laisser passer les capacités de statut face aux quatre qui ne les arrêtent pas ; l'IA évite le contact sur un bouclier visible.

**Vigilance** (5c). Même durée, même rayon 2 et même angle que Garde Large, mais pour les seules capacités de statut venant d'un ennemi. Les capacités de zone sans cible (météo, champs, pièges) passent. L'IA ne vise plus un allié couvert avec un statut.

**Rayon de lien** (6c, puis 7a). `Trapped` avec `positionLinked` se rompt aujourd'hui à plus d'1 case. On ajoute la distance de rupture : 2 pour Myria-Vagues, 3 pour Tisse Ombre, 1 par défaut. Fin : K.O. du lanceur, éloignement, poussée, ou objet Carapace Mue. Le contrôle existe déjà après un déplacement et son annulation (`emitPositionLinkedChecks`) ; `restoreMon` rend le lien rompu par un déplacement annulé. Les dégâts passent même si la cible est protégée du piège. L'IA note la portée du lien comme pour Regard Noir.

**Octoprise et Croque Fort** (8b). Octoprise ajoute une baisse par tour à `Trapped`, avec les mêmes arrêts qu'Englué. Croque Fort pose deux liens croisés : si l'un tombe K.O. ou est poussé, les deux sautent. L'IA évite Croque Fort quand la case du lanceur est dangereuse.

**Ignorer les talents** (7c). `ignoresBreakableAbilities` (`battle/ability-suppression.ts`) ne connaît que l'attaquant. Il doit recevoir la capacité, ainsi que ses autres lecteurs : `friend-guard-system.ts`, `flower-gift-system.ts`, `effective-weight.ts`. La prévision et `isMoveWastedOn` passent par `resolveDefensiveAbility` : à transmettre aussi, sinon l'IA croira le coup arrêté.

**Caboche-Kaboum** (7b). `isExplosion` lie Moiteur et auto-K.O. : à séparer. Moiteur annule sans coût. La perte de PV vient même si le coup rate ou est arrêté par Abri ; Garde Magik l'épargne, Tête de Roc non. La prévision montre la perte ; l'IA ne la lance pas si elle en meurt sans K.O. en échange.

**Second Souffle** (9g). Reprend `handleReviveOrHeal`, réservé aux alliés K.O. dont la case est libre, au contact, pour 1800 de CT (réponse de Michaël, 2026-12-24). Marque « déjà utilisé » sur le lanceur, gardée jusqu'à la fin du combat, même s'il est ranimé. Le ranimé revient sans statut, crans à zéro. Un camp déjà vaincu ne revient pas. Ni Abri, ni Clone, ni météo ne jouent. L'IA la note très haut dès qu'un allié est K.O. à portée.

**Fulgurayon** (9b). Le bonus d'Atq. Spé. doit tomber une fois et une seule, avec ou sans attente. Le code l'applique déjà quand Herbe Pouvoir saute la charge ; le chemin « météo » est à brancher de la même façon. La prévision sous la pluie doit compter ce +1.

**Dernier Mot** (6f). Le repli dépend aujourd'hui de la présence d'une cible, pas d'un effet réussi. À faire dépendre d'une baisse réelle : pas de repli contre Corps Sain ou des crans au plus bas. Le Clone n'arrête pas un son.

---

## Fini quand

- Un test par capacité dans `packages/core/src/battle/moves/`, avec le banc `packages/core/src/testing/play-move.ts` ; un test par interaction citée ci-dessus.
- La prévision donne le vrai résultat pour les capacités à puissance ou type variable.
- L'IA lance chaque capacité au moins dans un cas favorable testé, et jamais quand elle échouera à coup sûr.
- Textes en français, anglais et espagnol ; infobulle juste pour chaque effet nouveau.
- L'inventaire C2 des générations 5 à 9 ne contient plus que les reportées (et Puissance Cachée).
- `NETWORK_VERSION` montée à l'intégration (24 sur `reunion`) ; gate complet vert.

## Choix par défaut à valider

| Question | Défaut | Raison |
|---|---|---|
| 1. Change-Côté : tout le terrain, ou deux Pokémon ? | Le lanceur et une cible échangent leurs écrans | Ici les écrans sont portés par un Pokémon, et il n'y a pas de « côté » |
| 2. Second Souffle : quelles limites ? | Case de l'allié K.O. au contact, une fois par combat, 1800 de CT (réponse de Michaël, 2026-12-24) | 1 PP dans les jeux, sans PP ici ; la décision 93 le veut rare |
| 3. Verrou Enchanté : bloque quoi ? | Le déplacement de tous, à 3 cases, un tour, lanceur compris | « Ne pas fuir » devient « ne pas bouger », comme Regard Noir |
| 4. Pièges à distance : jusqu'où tiennent-ils ? | La portée de la capacité (Tisse Ombre 3, Myria-Vagues 2) | À 1 case, ils se rompraient aussitôt posés |
| 5. Croque Fort bloque aussi le lanceur ? | Oui, tant qu'ils sont côte à côte | Effet officiel |
| 6. Plasma Punch : portée du changement de type ? | 3 cases autour du lanceur, amis compris | Tout le terrain serait illisible sur une grande carte |
| 7. Patience : à qui rend-il ? | Au dernier agresseur, à 3 cases au plus | Sans limite, il frapperait à travers toute la carte |
| 8. Plat du Jour sans vrai Commandant | Attaque +1 si un allié avec Commandant est à 2 cases | Commandant (Nigirigon dans la bouche d'Oyacata) n'est pas joué ici |
| 9. Griffes Funestes, Salaison, Ruée d'Or : quelles valeurs ? | Celles de Champions (30 %, 1/16 et 1/8, Atq. Spé. -2) | Ta règle : Champions d'abord |
| 10. Techno-Buster et Coup Varia-Type : ajouter les 21 objets ? | Oui, Modules et ROM, sans nouveau dessin s'il en manque un | Sans eux, ces capacités restent Normal |
| 11. Don Naturel, Patience, Rebondifeu, retirées des jeux récents | Les faire, avec leur dernier effet connu | Le plan 269 l'a déjà fait pour d'autres |
| 12. Éclair Croix et Flamme Croix : un tir ou une explosion ? | Explosion 1-4, rayon 1 | Une orbe géante ; cible unique 1-4 marcherait aussi |
| 13. Double puissance d'Éclair et Flamme Croix : délai ? | Seulement si l'autre est la toute dernière capacité jouée | Règle officielle, transposée à l'ordre des tours |
| 14. Rayons (Rayon Spectral, Techno-Buster, Laser Hasard, Fulgurayon) | Ligne 5 | Portée la plus longue des rayons existants, pour des capacités signatures |
| 15. Danse Éveil : autour ou devant ? | Zone rayon 1 | Comme Danse du Feu |
| 16. Capacités sans porteur | En écrire 5, reporter Goudronnage et Sommation | Les 5 ne coûtent aucun mécanisme propre |
| 17. Tour Rapide doit-il aussi libérer de Vampigraine et des entraves ? | Oui, avec Toupie Éclat au lot 9e | Il ne retire aujourd'hui que les pièges au sol ; même effet dans les jeux |
| 18. Un type Spectre échappe à Regard Noir et Barrage ? | Oui, comme à Verrou Enchanté et Myria-Vagues | Règle des jeux depuis la 6G |
| 19. Lilliput rend vulnérable à Plaquage, Écrasement, Tacle Lourd… ? | Oui, touché à coup sûr et dégâts doublés, jusqu'au K.O. | Règle officielle ; Flying Press seul aurait été une exception |
| 20. Électrisation : quand agit-elle ? | Jusqu'à la fin du prochain tour de la cible, même si elle vient de jouer | L'échec « a déjà joué » n'a pas de sens sans tours communs |
| 21. Ultime Bastion : combien de fois ? | Une seule par Pokémon, jusqu'à son K.O. | Dans les jeux, il échoue tant qu'on est cloué par lui ; un Spectre, jamais cloué ici, le relancerait sans fin |
| 22. Thérémonie : jusqu'où ? | 3 cases autour du lanceur, amis et ennemis | Tout le terrain serait illisible sur une grande carte |
| 23. Toupie Éclat sans personne à côté | Elle nettoie et libère quand même | Même règle que Tour Rapide ici ; dans les jeux il faut toucher |
| 24. Grand Nettoyage : les Clones alliés aussi ? | Oui, à 3 cases, celui du lanceur compris | Effet officiel |
| 25. Ultime Bastion ou Second Souffle avec un objet Choix | Une fois la capacité épuisée, le verrou tombe : le porteur rejoue ses autres capacités | Dans les jeux il lui resterait Lutte, qui n'existe pas ici : il serait bloqué pour toujours |
| 26. Draco-Flèches avec plusieurs voisins : lequel ? | L'ennemi collé à la cible le plus proche du lanceur, même hors de portée | Dans les jeux il n'y en a jamais qu'un |
| 27. Salaison : comment s'en débarrasser ? | Mettre son lanceur K.O., ou attendre qu'il sale un autre Pokémon (réponse de Michaël, 2026-12-24) | Dans les jeux il suffit de changer de Pokémon, ce qui n'existe pas ici ; ni soin ni Toupie Éclat ne l'ôtent |

## Écarts

- **5b, double puissance.** Showdown lit la dernière capacité *réussie* : un Flamme Croix raté ou arrêté ne double rien. D'où un état `lastLandedMoveId`, à côté de `lastMoveUsedGlobally` (Photocopie).
- **5b, Don Naturel.** La Baie est dépensée avant le coup, donc aussi quand il rate ou qu'Abri l'arrête (Showdown). Elle n'est pas mangée : Recyclage la rend, Éructation ne s'ouvre pas.
- **5b, Modules.** Le dépôt n'a pas leur icône : la case reste vide jusqu'au prochain `pnpm extract-item-icons`. Ils ne se retirent pas à Genesect, comme les Plaques à Arceus.

- **5c, Vigilance.** Elle arrête aussi les statuts qu'Abri laisse passer (Regard Noir, Hurlement), comme dans Showdown, mais pas ce qui tombe sur tout le terrain : `hitsWholeField` est tiré de la cible officielle (`all`, `foeSide`).
- **5c, Rebondifeu.** « À côté de la cible » se lit à 1 case (Manhattan). Les flammèches partent aussi quand le Clone a pris le coup ; seule Garde Magik les évite.
- **5d, Patience.** Le code raisonne par charge : l'attente se rejoue à chaque tour, et finir son tour l'annule, comme Lance-Soleil. Un tour perdu (sommeil, gel, attraction) y met fin aussi. Showdown la rend appelable par Métronome ; ici les capacités à charge ne le sont pas. Herbe Pouvoir ne l'accélère pas.
- **5d, Patience.** Un coup d'allié compte comme les autres, et Patience le lui rend (Showdown).
- **6a, Orage Adamantin.** Le bonus au lanceur tiré au sort devient un effet secondaire, comme dans les jeux : Sans Limite l'échange contre ×1,3 et Sérénité double sa chance. La règle vaut donc aussi pour Griffe Acier, Rayon Chargé, Pouvoir Antique et les autres. Écran Poudre et Cape Obscure ne l'arrêtent pas.
- **6b, TrouDimensionnel.** Il fait tomber le bouclier de la cible et les défenses d'équipe qui la couvrent (Garde Large, Prévention, Vigilance, 2 cases), pas Ténacité ni Riposte (Showdown). Ruse, Revenant et Hantise traversent toujours Abri sans le faire tomber : non repris ici.
- **6c, Spectre.** Un type Spectre échappe aux pièges sans dégâts (Myria-Vagues, Verrou Enchanté), règle des jeux depuis la 6G. Regard Noir et Barrage la suivent désormais aussi ; Étreinte et les autres le blessent toujours.
- **6c, distance.** Un piège à distance se compte en cases (Manhattan), comme la zone qui le pose ; Regard Noir garde sa règle « côte à côte », diagonales comprises.
- **6d, Lilliput.** Le code n'avait rien sur l'écrasement d'un Pokémon sous Lilliput. Règle générale posée pour toutes les capacités concernées des vrais jeux : Plaquage, Écrasement, Draco-Charge, Tacle Lourd, Tacle Feu, Bulldoboule, Volt Assaut et Flying Press.
- **6d, sol.** Anti-Air ne cloue plus une cible déjà au sol ou cachée derrière son Clone (rien ne change pour elle, plus de faux message).
- **6d, Absorbe-Terre.** Ce talent absorbe aussi Myria-Flèches : seuls Lévitation, le Ballon, Vol Magnétik, Lévikinésie et le type Vol sont ignorés.
- **6e, Lutte.** Le jeu n'a pas Lutte : l'exception d'Électrisation n'a rien à exclure.
- **6e, Électrisation.** Dans les vrais jeux elle échoue si la cible a déjà joué ce tour-ci ; ici elle vaut toujours pour le prochain tour de la cible.
- **6e, infobulle.** Le type changé s'affiche pour toute conversion au survol d'une capacité (Électrisation, mais aussi Normalise, Peau Céleste…).
- **6e, Copie-Type.** Elle recopie le type ajouté par Halloween ou Maléfice Sylvain comme type ajouté : le suivant le remplace (Showdown).
- **Relecture, pièges.** Le type se lit au moment de bouger : un Spectre piégé avant de l'être (Halloween) ou pris dans Danse Flammes se déplace, mais perd toujours ses PV. Une poussée arrache à l'étreinte d'un piège à dégâts (décision 174, sans distance de lien) ; les pièges à distance ne lâchent que si la distance est dépassée, et Verrou Enchanté tient.
- **Relecture, effets sur le lanceur.** Une attaque qui ne touche personne (ratée, immunité, bouclier, zone vide) ne change plus rien chez son lanceur. Exceptions des vrais jeux : le contrecoup de Métalaser, les réserves de Relâche et l'objet de Dégommage partent quand même.
- **Relecture, Garde Large.** Une cible couverte ne reçoit rien du coup de zone, ni dégâts ni effet ; les capacités de statut de zone qu'Abri arrête (Rugissement) s'y arrêtent aussi (Showdown).
- **Relecture, renvoi.** Abri, Garde Large et Vigilance passent avant Miroir Magik et Reflet Magik : la capacité s'arrête au lieu de repartir (Showdown).
- **Relecture, Patience.** Prescience compte dans les dégâts encaissés. Patience, TrouDimensionnel, Électrisation et Lévikinésie ne ratent jamais (précision absente de la référence).
- **6f, Dernier Mot.** Contestation, dont les statistiques montent, laisse aussi le lanceur se replier.
- **6f, Dernier Mot.** Armure Miroir renvoie la baisse et laisse le lanceur se replier (Showdown) ; renvoyé par Miroir Magik, il ne se replie pas. Comme les autres capacités à repli, Métronome ne le tire pas.
- **7b, Métalaser.** Son coût suit la même règle que Caboche-Kaboum : arrondi au plus proche (la moitié d'un nombre impair monte), et Tête de Roc n'en protège pas (Showdown).
- **7b, Aria de l'Écume.** La guérison est un effet secondaire : Sans Limite l'échange contre ×1,3 ; Écran Poudre et Cape Obscure la refusent, sauf quand la vague touche plusieurs cibles (Showdown). Elle guérit aussi à travers le Clone.
- **7b, Purification.** Elle marche aussi sur un ennemi (cible officielle) ; l'IA ne la joue que sur un allié. Échec derrière un Clone.
- **7b, bug voisin.** Les liens de distance (Intimidation, pièges, Attraction) se vérifiaient avant le départ de Téléport ou de Demi-Tour : ils sont maintenant lus une fois tout le monde en place.
- **7c, ce qui est ignoré.** Les mêmes talents que Brise Moule, lus sur la capacité : Garde Amie, Don Floral, Toison Herbue et le poids compris. Les talents qui répondent au contact (Peau Dure) jouent toujours.
- **7c, Photo-Geyser.** Les deux attaques se comparent avec leurs crans, sans talent ni objet ; à égalité, la capacité reste spéciale (Showdown).
- **7d, ROM.** Comme les Modules : pas d'icône au dépôt, case vide jusqu'au prochain `pnpm extract-item-icons` ; Silvallié les garde, on ne les lui retire pas. La forme de Silvallié (son type) viendra avec le lot des formes : ici, une ROM ne change que Coup Varia-Type.
- **7d, Danse Éveil.** Puissance 100 (Champions), 90 dans la 9G. Normalise et les Peaux ne la changent pas, Électrisation si (Showdown). Sans type, elle reste Normal.
- **7d, Déluge Plasmique.** La zone se voit par un anneau permanent au sol, comme toutes les auras depuis le plan 182, avec une pastille 🌩️ sur la barre de vie du porteur. Ball'Météo sans météo et Jugement sans Plaque deviennent Électrik. Le statut n'est pas un effet secondaire : Sans Limite et Écran Poudre n'y changent rien.
- **7e, Blockhaus.** Le poison passe par les barrières habituelles (type, Vaccin, Rune Protect, statut déjà présent) ; Corrosion chez le porteur empoisonne aussi l'Acier ; le Clone de l'agresseur ne le protège pas (Showdown).
- **7e, Clepto-Mânes.** Corps Sain et Brume ne retiennent pas les crans volés ; Contestation et Simple modifient ce que le voleur gagne (Showdown). La prévision compte déjà les crans volés, défense de la cible comprise.
- **8a, Hache de Pierre.** Le piège compte comme effet secondaire pour Sans Limite, qui l'échange contre ×1,3, mais il passe Écran Poudre et se pose aussi sous un Clone. Rien si l'attaque rate ou si le lanceur tombe (Showdown).
- **8a, Griffes Funestes.** Tranchante dans Champions, pas dans la référence du dépôt : drapeau ajouté à la main.
- **8b, Croque Fort.** Les deux sont tenus, ou aucun : un Spectre, un Clone, un K.O. ou une entrave déjà en place (Regard Noir, l'aura de Magnépiège comprise) libère les deux. Carapace Mue ne libère que son porteur (Showdown).
- **8b, entraves.** Un piège qui blesse (Étreinte), l'usure d'Octoprise, un blocage bref (Verrou Enchanté) et une entrave durable se cumulent ; deux du même genre, non. « N'est plus piégé » n'est annoncé qu'au dernier parti.
- **8b, poussée.** Une poussée libère de Regard Noir ou d'Étreinte, pas d'Ultime Bastion, qui n'a pas de geôlier.
- **8b, déplacement par capacité.** Téléport et Demi-Tour rompent les liens de distance aussitôt, pas à l'action suivante.
- **8b, Octoprise.** La baisse vient du lanceur, comme une attaque : Corps Sain et Brume l'arrêtent, Acharné y réagit, Herbe Blanche la rend.
- **8d, Thérémonie.** Elle passe Abri, le Clone, Tension, Maladresse et Zone Magique, pas Corps en Or (Showdown).
- **8d, Change-Côté.** Sans cible dans les jeux : jamais ratée, elle passe Abri, le Clone et Corps en Or. Les écrans gardent leurs tours restants. Vent Arrière étant ici un vent unique, il se retourne sans changer de durée. À trois camps, seuls le lanceur et la cible échangent.
- **9a, Habanerage.** Un Clone arrête tout ce qui vise son porteur, hausses et baisses, même venues d'un allié (Vantardise, Flatterie, Nappage, Acupression). Coaching, Brume Capiteuse et Grondement passent, comme ce qui tombe sur tout le terrain (Showdown).
- **9a, statut déjà présent.** Une capacité de statut seule qui n'ajoute rien annonce maintenant son échec. Un Pokémon mis K.O. par le coup ne reçoit plus de statut.
- **9a, Ruée d'Or.** Le malus ne tombe que si l'attaque touche quelqu'un, comme Surchauffe et les autres.
- **9e, Tour Rapide et Toupie Éclat.** Ils ôtent Vampigraine et les entraves qui blessent, pas Regard Noir ni Croque Fort (Showdown).
- **9e, Décalquage.** Il passe Abri mais pas un Clone (Showdown), et sert encore l'allié quand le lanceur a déjà le talent. Les talents impossibles à copier viennent de la référence (`uncopyable`, drapeau `failroleplay`), pour Imitation aussi.
- **9c, Double Décharge.** Coup de poing depuis Pokémon Champions (Poing de Fer, Gant de Boxe). Elle ne coûte pas le type si elle ne touche personne ; Flamme Ultime non plus désormais.
- **9c, Marteau Mastoc.** Un tour sans capacité suffit à le rendre, comme Tourmente. Le drapeau officiel `cantusetwice` porte la règle, pour Lune Rouge aussi (`repeat-block.ts`).
- **9c, Plat du Jour.** Sans Limite le renforce sans lui ôter son cran (Showdown).
- **9g, Second Souffle.** Seule la case d'un allié K.O. libre et praticable peut être visée : tombé dans l'eau profonde ou le vide, il n'est pas ranimable. Il revient avec ses crans à zéro, comme avec Vœu Soin et Danse Lune désormais.
- **9b, Fulgurayon.** Sans Limite le renforce sans lui ôter son cran, et un Parapluie Solide tenu par le lanceur le prive de la pluie (Showdown) ; même règle pour Lance-Soleil et le soleil. La prévision compte le cran de la charge avant même qu'elle commence, pour toutes les capacités à charge.
- **9b, Prolifération.** Multi-Coups et Dé Pipé suppriment aussi les jets de Triple Axel et Triple Pied (Showdown). Les jets suivants utilisent la précision de la fiche, comme Triple Axel : les crans de précision et d'esquive ne jouent que sur le premier.
- **9b, Hydrovapeur.** Un Parapluie Solide tenu par la cible n'enlève pas le bonus du soleil ; tenu par le lanceur, si (Showdown).
- **9b, Laser Hasard.** Le tirage est fait une fois pour toute la ligne, et annoncé avant les dégâts.
- **8c, Draco-Flèches.** Dans les jeux, une immunité, un raté ou un bouclier renvoie les deux flèches sur l'autre sans rien annoncer. Ici seul le bouclier reste muet : le raté et l'immunité s'affichent, pour que le joueur comprenne. La prévision va d'une flèche à deux quand l'autre ennemi peut esquiver.
- **8c, Force G.** C'est la zone Gravité de la cible qui compte, pas celle du lanceur.
- **9c, Décharnement.** Même forme que Dracacophonie (Cognobidon généralisé), avec une seule infobulle : elle prend le coût, les statistiques et les crans en paramètres.
- **9f, effets secondaires.** L'Englué et le Salé tombent à 100 % mais comptent comme effets secondaires (Showdown) : Écran Poudre et Cape Obscure les refusent, Sans Limite les échange contre ×1,3. Les autres effets à 100 % du jeu gardent leur règle.
- **9f, Bombe au Sirop.** L'explosion englue aussi les alliés qu'elle touche. La baisse vient du lanceur, comme une attaque : Corps Sain, Écran Fumée et Brume l'arrêtent, Acharné y réagit, Herbe Blanche la rend. Le compteur de trois tours avance même quand la baisse est arrêtée.
- **9f, Charge Glaive.** « Tout le touche » vaut aussi pour les K.O. en un coup (Showdown). Les dégâts fixés d'avance (Croc Fatal, Patience) ne doublent pas. Les coups d'un allié doublent aussi.
- **9f, IA de Charge Glaive.** Elle retire à la note le surplus que l'ennemi le plus dangereux encore debout infligera, pas le double entier : il aurait frappé de toute façon. Si ce doublement la met K.O., elle compte la perte d'un Pokémon.
- **9g, réanimation.** Le ranimé repart comme neuf, avec Vœu Soin aussi : `clearVolatileState` sert au K.O. et à la réanimation, et tout nouveau champ de `PokemonInstance` doit y choisir son camp. Restent : objets, déguisement et Tête de Gel brisés, Nectar Mielleux déjà servi, coups reçus pour Poing de Colère (Showdown).
- **9g, arrivée d'un ranimé.** Même règle qu'un repli : Brise-Barrière, Aux Petits Soins, Collab et Breuvage Suspect jouent, Intimidation et les autres auras aussi, Filature le frappe plus fort. Météo, terrain, Calque, Imposteur et Téléchargement ne rejouent pas, puisqu'un repli ne les relance pas non plus.
- **9f, Charge Glaive.** Prescience double aussi sur une cible exposée (Showdown). Chaque coup de Prolifération, Triple Axel et Triple Pied touche à coup sûr une cible exposée ou sous Lévikinésie, de même avec Annule Garde ou Verrouillage ; la prévision le compte.
- **9f, fin de tour.** Les K.O. des statuts sont réglés avant Prescience, l'objet et le talent, comme pour un tour perdu. Si le premier met fin au combat, Prescience ne frappe plus.
- **Journal de Décharnement et Cognobidon.** La ligne ne dit plus que les PV payés ; les crans sont annoncés juste après, à la baisse avec Contestation.
- **Réunion, Moiteur.** Brise Moule et les capacités qui ignorent les talents la traversent, sauf si le porteur tient un Garde-Talent (Showdown).
- **Réunion, Prévention.** Elle arrête l'attaque entière, effets compris, quand celle-ci n'a qu'un coup ; contre plusieurs coups, elle arrête le premier et les suivants passent.
- **Réunion, Tête de Roc.** Elle épargne le vrai recul (Herblast), pas les PV payés (Métalaser, Caboche-Kaboum).
- **Réunion, Toupie Éclat et Tour Rapide.** Une attaque qui ne touche personne ne change rien chez son lanceur, sauf ces deux-là, qui nettoient et libèrent quand même (choix 23).
- **Réunion, Receveur et Osmose.** Ils suivent la même liste officielle qu'Imitation et Décalquage (`uncopyable`) : Dégobage s'hérite, Fantômasque non.
- **Réunion, Blockhaus et Rempart Brûlant.** Leur statut passe par la même règle que Statik ou Pose Spore : rien n'est annoncé quand il ne prend pas.

## Recette

1. **Bouclier Royal.** Exagide se protège, un ennemi le frappe de face avec Morsure : aucun dégât, Attaque -1 à l'agresseur. Un ennemi lance Cage Éclair de face : Exagide est paralysé.
2. **Tisse Ombre.** Archéduc touche une cible à 3 cases : elle ne peut plus se déplacer. Archéduc recule à 4 cases : elle est libre.
3. **Annuler un déplacement.** Même piège, Archéduc s'éloigne puis annule : la cible est de nouveau piégée.
4. **Halloween.** Banshitrouye vise un Ronflex : sa fiche montre Normal et Spectre, et Mach Punch ne lui fait plus rien.
5. **Électrisation.** Un ennemi électrisé attaque un type Sol avec Charge : aucun effet. Au tour d'après, Charge redevient Normal.
6. **Éclair Croix.** Reshiram lance Flamme Croix, Zekrom joue juste après Éclair Croix : la prévision annonce le double, et le coup le confirme.
7. **Charge Glaive.** Glaivodo frappe : les ennemis voient 100 % de précision et des dégâts doublés sur lui, jusqu'à son tour suivant.
8. **Salaison.** Gigansel sale un type Eau, qui perd 1/8 de ses PV à chaque fin de tour. Il sale ensuite un type Normal : celui-ci perd 1/16, et le type Eau n'est plus salé (journal et pastille du panneau). Mettre Gigansel K.O. : le type Normal n'est plus salé non plus.
9. **Fulgurayon.** Pondralugon le lance par temps clair : un tour d'attente, Atq. Spé. +1. Sous la pluie : il part tout de suite, Atq. Spé. +1 aussi.
10. **Caboche-Kaboum.** Pierroteknik le lance et perd la moitié de ses PV. Avec un Pokémon à Moiteur en jeu : rien ne part, aucun PV perdu.
11. **Draco-Flèches.** Lanssorien vise deux ennemis côte à côte : une flèche chacun. Sur un ennemi seul : deux flèches.
12. **Second Souffle.** Pohmarmotte ranime un allié K.O. au contact, à la moitié de ses PV ; à 2 cases, la capacité n'a pas de cible. La frise recule Pohmarmotte deux fois plus loin qu'après une capacité lente (1800 de CT, coût à juger). La capacité est ensuite grisée pour tout le combat.
