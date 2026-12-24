# Plan 319 : un effet propre à quatre attaques

Statut : codé, à montrer (2026-12-24) ; Lance-Flammes et Séisme sont refaits au plan 323, qui prime pour ces deux-là. Branche `effets-attaques`, à part, jetable.
**Choisi par Calcifer dans le mandat du 23/12, pas validé par Michaël.** Quatre exemples à regarder avant d'en faire d'autres.

## Ce que tu verras à l'écran

| Attaque | Avant (effet de famille) | Après |
|---|---|---|
| Lance-Flammes | des petites boules de feu espacées, toutes de la même taille | un vrai jet continu qui sort de la gueule et s'élargit ; chaque Pokémon touché prend feu un instant |
| Tonnerre | un rayon jaune, le même que Laser Glace en jaune | l'électricité crépite sur la tête du lanceur, puis un éclair tombe du ciel sur chaque case de la ligne |
| Surf | un anneau et de la fumée bleue par case | une vague de colonnes d'eau qui part du lanceur et passe sur toute la zone ; des gouttes giclent des touchés |
| Séisme | un anneau et de la fumée par case | trois secousses : à chacune une onde couleur terre s'ouvre autour du lanceur et des cailloux sautent sur chaque case |

Rien d'autre ne change : ni les sons, ni les dégâts, ni les autres attaques.

## Sources

Particules de PMD Origins (PMDCollab/RawAsset, decision-1138 et 1146), choisies d'après la fiche de chaque attaque dans PMDO :

| Attaque | Fiche PMDO | Ce qu'on en garde |
|---|---|---|
| Lance-Flammes | 8 tirs `Flamethrower_2`, `Flamethrower` sur le touché | les deux |
| Tonnerre | colonnes `Lightning` tombant au passage du tir | les colonnes, et `Charge_Beam_Hit` sur le touché ; la charge (`Shock_Wave`) est un ajout, elle remplit l'attente du son |
| Surf | `Water_Column_Ranger` par case, gouttes `Hydro_Cannon` sur le touché | les deux, en cercle : notre Surf est une zone, celui de PMDO une ruée |
| Séisme | tremblement de l'écran, `Circle_Green_Out` sur le touché | ni l'un ni l'autre (voir plus bas) ; `Earthquake_Ranger` et `Rock_Pieces` à la place |

## Étapes

1. Le spec d'un effet porte l'attaque et le temps écoulé depuis son début (champs facultatifs). Critère : sans table, aucun effet ne change.
2. `scripts/build-move-effects.ts` : les particules en plus. Critère : les images des bandes existantes sont identiques, seule leur place dans la planche bouge.
3. Table `DEDICATED_MOVE_EFFECTS` (attaque vers départ et coup) dans un fichier à part, lue avant la disposition générique. Critère : tests de la table, du repli et du calage.
4. Réglage image par image dans l'atelier, herbe et sable, deux essais au plus par défaut.
5. Planches et films avant et après, une configuration de bac à sable par attaque.

## Règles tenues

- Calage sur les sons du manifeste, comptés depuis le début de l'attaque : Tonnerre frappe à 700 ms, Séisme à 450, 850 et 1250 ms. Lance-Flammes et Surf partent dès l'image de frappe.
- La cible encaisse à l'arrivée ; un super efficace grossit la marque du coup ×1,3 ; un coup raté ne laisse pas de marque ; la vitesse instantanée ne joue rien.
- Attaque dont le type a changé (Électrisation) : effet de famille, un jet de flammes électrique mentirait.
- Pas de tremblement de l'écran : Michaël a retiré la secousse et le flash du lot 1 (decision-1139). Le Séisme se lit au sol.
- Fatal-Foudre a été jugé moche (decision-1282) avec sa boule lancée en cloche ; il n'est pas touché ici.
- Durée d'une attaque, son activé : rien de plus, le combat attendait déjà la fin du bruit (2 s pour Tonnerre, Surf et Séisme). Son coupé : Séisme +720 ms (mesuré), Tonnerre +480 ms sans K.O. (calculé), les deux autres inchangées. Le coup porte plus tard : Tonnerre +234 ms, Surf +233 ms, Séisme +383 ms, Lance-Flammes pareil.
- Aucun changement dans `packages/core`, `NETWORK_VERSION` inchangé.

## Pour l'enlever

Vider `DEDICATED_MOVE_EFFECTS` rend le jeu d'avant. Ne pas fusionner la branche l'enlève en entier.
