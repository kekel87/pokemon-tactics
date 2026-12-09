# Plan 263 : 7e génération (Alola, n° 722 à 809) dans le mode Combat

**Statut** : in-progress (lots A, B, C1, D, F ; C2 et E en attente de Michaël)

**Ouvert le** : 2026-12-08, en autonomie, à la suite du plan 262 (6G), à la demande de Michaël relayée par
l'orchestrateur.
**Bloque la release ?** : non.
**Routine** : skill `/generation 7` ; inventaire `pnpm generation:inventory 7 --sprites`. Worktree `generation-7`
créé depuis la branche `generation-6` (port 5231). Un commit WIP et un `/ci-gate fast` par lot.
**Hors périmètre** (consigne de l'orchestrateur) : capacités Z, formes spéciales des Ultra-Chimères, Totems.

## Ce que tu verras à l'écran

- Dans le sélecteur, les espèces d'Alola (Brindibou, Flamiaou, Otaquin, Mimiqui, Tokorico, Solgaleo, Lunala…) :
  portrait, nom FR, types ; jouables en combat avec leur jeu de capacités et leur talent de base.
- Les espèces sans sprite PMDCollab restent absentes (voir « À valider »).

## Inventaire (`pnpm generation:inventory 7`, 2026-12-08)

Référence : `packages/data/reference/pokemon.json`, 88 espèces de Gen 7 (n° 722 à 809). Roster actuel : 706 entrées, générations 1, 2, 3, 4, 5, 6. Codés : 590 capacités, 190 talents, 182 objets.

Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.

| Mesure | Valeur |
|---|---|
| Espèces de Gen 7 | 88 (56 sans pré-évolution, 32 évolutions, 16 légendaires ou fabuleux) |
| Déjà au roster | 0 (noms manquants dans `pokemon-names.*.json` : 0) |
| Avec 4 capacités jouables ou plus | 86 (de 2 à 85) |
| Sous le seuil de 4 | 2 : Cosmog (2), Cosmovum (3) |
| Talent de base non codé | 45 espèces, 29 talents |
| Jouables sans code neuf (lot A) | 41 |
| Capacités des learnsets non codées | 37 : 1 hors périmètre, 24 nouvelle, 3 à adapter, 9 exprimable |
| Talents non codés (tous emplacements) | 34 : 31 nouveau, 3 switch, à adapter |
| Objets tenus non codés datés Gen 7 dans la référence | 22 (22 utiles en combat) ; 19 méga-gemmes hors périmètre |
| Espèces avec formes à part | 10 (hors méga) ; 5 avec méga, hors périmètre |

### Espèces

| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |
|---|---|---|---|---|---|---|---|---|
| 722 | Brindibou | Plante/Vol |  | 49 / 50 | Engrais |  | Efflèche |  |
| 723 | Efflèche | Plante/Vol |  | 51 / 52 | Engrais | Brindibou | Archéduc, decidueye-hisui (Gen 0) |  |
| 724 | Archéduc | Plante/Spectre |  | 76 / 78 | Engrais | Efflèche |  | decidueye-hisui (regional) |
| 725 | Flamiaou | Feu |  | 45 / 46 | Brasier |  | Matoufeu |  |
| 726 | Matoufeu | Feu |  | 45 / 46 | Brasier | Flamiaou | Félinferno |  |
| 727 | Félinferno | Feu/Ténèbres |  | 85 / 87 | Brasier | Matoufeu |  |  |
| 728 | Otaquin | Eau |  | 40 / 41 | Torrent |  | Otarlette |  |
| 729 | Otarlette | Eau |  | 41 / 42 | Torrent | Otaquin | Oratoria |  |
| 730 | Oratoria | Eau/Fée |  | 69 / 71 | Torrent | Otarlette |  |  |
| 731 | Picassaut | Normal/Vol |  | 41 / 42 | Regard Vif |  | Piclairon |  |
| 732 | Piclairon | Normal/Vol |  | 43 / 44 | Regard Vif | Picassaut | Bazoucan |  |
| 733 | Bazoucan | Normal/Vol |  | 61 / 62 | Regard Vif | Piclairon |  |  |
| 734 | Manglouton | Normal |  | 42 / 44 | Filature **(non codé)** |  | Argouste |  |
| 735 | Argouste | Normal |  | 56 / 58 | Filature **(non codé)** | Manglouton |  |  |
| 736 | Larvibule | Insecte |  | 34 / 35 | Essaim |  | Chrysapile |  |
| 737 | Chrysapile | Insecte/Électrik |  | 39 / 40 | Batterie **(non codé)** | Larvibule | Lucanon |  |
| 738 | Lucanon | Insecte/Électrik |  | 54 / 55 | Lévitation | Chrysapile |  |  |
| 739 | Crabagarre | Combat |  | 49 / 51 | Hyper Cutter |  | Crabominable |  |
| 740 | Crabominable | Combat/Glace |  | 69 / 71 | Hyper Cutter | Crabagarre |  | crabominable-mega (mega) |
| 741 | Plumeline | Feu/Vol |  | 39 / 41 | Danseuse **(non codé)** |  |  | oricorio-pom-pom (other), oricorio-pau (other), oricorio-sensu (other) |
| 742 | Bombydou | Insecte/Fée |  | 45 / 46 | Cherche Miel |  | Rubombelle |  |
| 743 | Rubombelle | Insecte/Fée |  | 55 / 56 | Cherche Miel | Bombydou |  |  |
| 744 | Rocabot | Roche |  | 44 / 45 | Regard Vif |  | Lougaroc, lycanroc-midnight (Gen 0) | rockruff-dusk (other) |
| 745 | Lougaroc | Roche |  | 62 / 64 | Regard Vif | Rocabot |  | lycanroc-midnight (other), lycanroc-dusk (other) |
| 746 | Froussardine | Eau |  | 39 / 39 | Banc **(non codé)** |  |  | wishiwashi-school (other) |
| 747 | Vorastérie | Poison/Eau |  | 37 / 38 | Cruauté **(non codé)** |  | Prédastérie |  |
| 748 | Prédastérie | Poison/Eau |  | 51 / 54 | Cruauté **(non codé)** | Vorastérie |  |  |
| 749 | Tiboudet | Sol |  | 39 / 40 | Tempo Perso |  | Bourrinos |  |
| 750 | Bourrinos | Sol |  | 49 / 51 | Tempo Perso | Tiboudet |  |  |
| 751 | Araqua | Eau/Insecte |  | 37 / 39 | Aquabulle **(non codé)** |  | Tarenbulle |  |
| 752 | Tarenbulle | Eau/Insecte |  | 53 / 55 | Aquabulle **(non codé)** | Araqua |  |  |
| 753 | Mimantis | Plante |  | 37 / 38 | Feuille Garde |  | Floramantis |  |
| 754 | Floramantis | Plante |  | 48 / 49 | Feuille Garde | Mimantis |  |  |
| 755 | Spododo | Plante/Fée |  | 36 / 36 | Lumiattirance |  | Lampignon |  |
| 756 | Lampignon | Plante/Fée |  | 41 / 41 | Lumiattirance | Spododo |  |  |
| 757 | Tritox | Poison/Feu |  | 54 / 55 | Corrosion **(non codé)** |  | Malamandre |  |
| 758 | Malamandre | Poison/Feu |  | 76 / 79 | Corrosion **(non codé)** | Tritox |  |  |
| 759 | Nounourson | Normal/Combat |  | 42 / 43 | Boule de Poils **(non codé)** |  | Chelours |  |
| 760 | Chelours | Normal/Combat |  | 56 / 57 | Boule de Poils **(non codé)** | Nounourson |  |  |
| 761 | Croquine | Plante |  | 36 / 38 | Feuille Garde |  | Candine |  |
| 762 | Candine | Plante |  | 41 / 43 | Feuille Garde | Croquine | Sucreine |  |
| 763 | Sucreine | Plante |  | 58 / 62 | Feuille Garde | Candine |  |  |
| 764 | Guérilande | Fée |  | 53 / 55 | Flora-Voile |  |  |  |
| 765 | Gouroutan | Normal/Psy |  | 61 / 64 | Attention |  |  |  |
| 766 | Quartermac | Combat |  | 65 / 66 | Receveur **(non codé)** |  |  |  |
| 767 | Sovkipou | Insecte/Eau |  | 26 / 26 | Escampette **(non codé)** |  | Sarmuraï |  |
| 768 | Sarmuraï | Insecte/Eau |  | 70 / 71 | Repli Tactique **(non codé)** | Sovkipou |  | golisopod-mega (mega) |
| 769 | Bacabouh | Spectre/Sol |  | 48 / 50 | Sable Humide **(non codé)** |  | Trépassable |  |
| 770 | Trépassable | Spectre/Sol |  | 51 / 53 | Sable Humide **(non codé)** | Bacabouh |  |  |
| 771 | Concombaffe | Eau |  | 25 / 26 | Expuls’Organes **(non codé)** |  |  |  |
| 772 | Type:0 | Normal |  | 38 / 39 | Armurbaston |  | Silvallié |  |
| 773 | Silvallié | Normal |  | 63 / 66 | Système Alpha **(non codé)** | Type:0 |  | silvally-bug (other), silvally-dark (other), silvally-dragon (other), silvally-electric (other), silvally-fairy (other), silvally-fighting (other), silvally-fire (other), silvally-flying (other), silvally-ghost (other), silvally-grass (other), silvally-ground (other), silvally-ice (other), silvally-poison (other), silvally-psychic (other), silvally-rock (other), silvally-steel (other), silvally-water (other) |
| 774 | Météno | Roche/Vol |  | 47 / 48 | Bouclier-Carcan **(non codé)** |  |  | minior-meteor (other) |
| 775 | Dodoala | Normal |  | 55 / 56 | Hypersommeil **(non codé)** |  |  |  |
| 776 | Boumata | Feu/Dragon |  | 60 / 61 | Coque Armure |  |  |  |
| 777 | Togedemaru | Électrik/Acier |  | 51 / 54 | Épine de Fer |  |  |  |
| 778 | Mimiqui | Spectre/Fée |  | 60 / 61 | Fantômasque **(non codé)** |  |  | mimikyu-busted (other) |
| 779 | Denticrisse | Eau/Psy |  | 50 / 51 | Corps Coloré **(non codé)** |  |  |  |
| 780 | Draïeul | Normal/Dragon |  | 66 / 66 | Folle Furie **(non codé)** |  |  | drampa-mega (mega) |
| 781 | Sinistrail | Spectre/Plante |  | 57 / 59 | Expert Acier **(non codé)** |  |  |  |
| 782 | Bébécaille | Dragon |  | 43 / 44 | Pare-Balles |  | Écaïd |  |
| 783 | Écaïd | Dragon/Combat |  | 54 / 55 | Pare-Balles | Bébécaille | Ékaïser |  |
| 784 | Ékaïser | Dragon/Combat |  | 82 / 86 | Pare-Balles | Écaïd |  |  |
| 785 | Tokorico | Électrik/Fée |  | 54 / 55 | Créa-Élec **(non codé)** |  |  |  |
| 786 | Tokopiyon | Psy/Fée |  | 53 / 55 | Créa-Psy **(non codé)** |  |  |  |
| 787 | Tokotoro | Plante/Fée |  | 62 / 64 | Créa-Herbe **(non codé)** |  |  |  |
| 788 | Tokopisco | Eau/Fée |  | 54 / 55 | Créa-Brume **(non codé)** |  |  |  |
| 789 | Cosmog | Psy |  | 2 / 2 | Inconscient |  | Cosmovum |  |
| 790 | Cosmovum | Psy |  | 3 / 3 | Fermeté | Cosmog | Solgaleo, Lunala |  |
| 791 | Solgaleo | Psy/Acier |  | 67 / 69 | Métallo-Garde **(non codé)** | Cosmovum |  |  |
| 792 | Lunala | Psy/Spectre |  | 60 / 62 | Spectro-Bouclier **(non codé)** | Cosmovum |  |  |
| 793 | Zéroïd | Roche/Poison |  | 52 / 52 | Boost Chimère **(non codé)** |  |  |  |
| 794 | Mouscoto | Insecte/Combat |  | 50 / 52 | Boost Chimère **(non codé)** |  |  |  |
| 795 | Cancrelove | Insecte/Combat |  | 48 / 48 | Boost Chimère **(non codé)** |  |  |  |
| 796 | Câblifère | Électrik |  | 43 / 43 | Boost Chimère **(non codé)** |  |  |  |
| 797 | Bamboiselle | Acier/Vol |  | 51 / 52 | Boost Chimère **(non codé)** |  |  |  |
| 798 | Katagami | Plante/Acier |  | 35 / 35 | Boost Chimère **(non codé)** |  |  |  |
| 799 | Engloutyran | Ténèbres/Dragon |  | 62 / 63 | Boost Chimère **(non codé)** |  |  |  |
| 800 | Necrozma | Psy |  | 63 / 66 | Prisme-Armure **(non codé)** |  |  | necrozma-dusk-mane (other), necrozma-dawn-wings (other), necrozma-ultra (other) |
| 801 | Magearna | Acier/Fée |  | 69 / 72 | Animacœur **(non codé)** |  |  | magearna-original (other), magearna-mega (mega), magearna-original-mega (mega) |
| 802 | Marshadow | Combat/Spectre |  | 66 / 68 | Technicien |  |  |  |
| 803 | Vémini | Poison |  | 29 / 29 | Boost Chimère **(non codé)** |  | Mandrillon |  |
| 804 | Mandrillon | Poison/Dragon |  | 62 / 62 | Boost Chimère **(non codé)** | Vémini |  |  |
| 805 | Ama-Ama | Roche/Acier |  | 51 / 52 | Boost Chimère **(non codé)** |  |  |  |
| 806 | Pierroteknik | Feu/Spectre |  | 44 / 47 | Boost Chimère **(non codé)** |  |  |  |
| 807 | Zeraora | Électrik |  | 66 / 68 | Absorbe-Volt |  |  | zeraora-mega (mega) |
| 808 | Meltan | Acier |  | 19 / 19 | Magnépiège |  |  |  |
| 809 | Melmetal | Acier |  | 45 / 46 | Poing de Fer |  |  |  |

### Capacités non codées

Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |
|---|---|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 50 | Normal | special | 80 | hors périmètre |  | If Terastallized: Phys. if Atk > SpA, type = Tera. |
| Représailles (payback) | 25 | Ténèbres | physical | 50 | nouvelle |  | Power doubles if the user moves after the target. |
| Brume Capiteuse (aromatic-mist) | 4 | Fée | status |  | à adapter | allié (précédent : Coup d'Main sur un allié adjacent) | Raises an ally's Sp. Def by 1. |
| Ire de la Nature (natures-madness) | 4 | Fée | special |  | exprimable | comme Croc Fatal | Does damage equal to 1/2 target's current HP. |
| Allègement (autotomize) | 2 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2; user loses 100 kg. |
| Amass’Sable (shore-up) | 2 | Sol | status |  | nouvelle |  | User restores 1/2 its max HP; 2/3 in Sandstorm. |
| Dernier Mot (parting-shot) | 2 | Ténèbres | status |  | nouvelle |  | Lowers target's Atk, Sp. Atk by 1. User switches. |
| Poing Boost (power-up-punch) | 2 | Combat | physical | 40 | exprimable | comme Rayon Chargé | 100% chance to raise the user's Attack by 1. |
| Ten-Danse (entrainment) | 2 | Normal | status |  | nouvelle |  | The target's Ability changes to match the user's. |
| À la Queue (quash) | 1 | Ténèbres | status |  | nouvelle |  | Forces the target to move last this turn. |
| Ancrage (anchor-shot) | 1 | Acier | physical | 90 | à adapter | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) | Prevents the target from switching out. |
| Aria de l’Écume (sparkling-aria) | 1 | Eau | special | 90 | nouvelle |  | The target is cured of its burn. |
| Blockhaus (baneful-bunker) | 1 | Poison | status |  | nouvelle |  | Protects from moves. Contact: poison. |
| Botte Sucrette (trop-kick) | 1 | Plante | physical | 85 | exprimable | comme Éco-Sphère | 100% chance to lower the target's Attack by 1. |
| Caboche-Kaboum (mind-blown) | 1 | Feu | special | 150 | nouvelle |  | User loses 50% max HP. Hits adjacent Pokemon. |
| Canon Floral (fleur-cannon) | 1 | Fée | special | 130 | exprimable | comme Draco-Météore | Lowers the user's Sp. Atk by 2. |
| Chgt Vitesse (shift-gear) | 1 | Acier | status |  | nouvelle |  | Raises the user's Speed by 2 and Attack by 1. |
| Choc Météore (sunsteel-strike) | 1 | Acier | physical | 100 | nouvelle |  | Ignores the Abilities of other Pokemon. |
| Clepto-Mânes (spectral-thief) | 1 | Spectre | physical | 90 | nouvelle |  | Steals target's boosts before dealing damage. |
| Coup Varia-Type (multi-attack) | 1 | Normal | physical | 120 | nouvelle |  | Type varies based on the held Memory. |
| Danse Éveil (revelation-dance) | 1 | Normal | special | 100 | nouvelle |  | Type varies based on the user's primary type. |
| Dracacophonie (clangorous-soul) | 1 | Dragon | status |  | nouvelle |  | User loses 33% of its max HP. +1 to all stats. |
| Écrous d’Poing (double-iron-bash) | 1 | Acier | physical | 60 | nouvelle |  | Hits twice. 30% chance to make the target flinch. |
| Électrikipik (zing-zap) | 1 | Électrik | physical | 80 | exprimable | comme Lame d’Air | 30% chance to make the target flinch. |
| Laser Prisme (prismatic-laser) | 1 | Psy | special | 160 | exprimable | comme Rafale Feu | User cannot move next turn. |
| Photo-Geyser (photon-geyser) | 1 | Psy | special | 100 | nouvelle |  | Physical if user's Atk > Sp. Atk. Ignores Abilities. |
| Pico-Défense (spiky-shield) | 1 | Plante | status |  | nouvelle |  | Protects from moves. Contact: loses 1/8 max HP. |
| Plasma Punch (plasma-fists) | 1 | Électrik | physical | 100 | nouvelle |  | Normal moves become Electric type this turn. |
| Purification (purify) | 1 | Poison | status |  | nouvelle |  | Cures target's status; heals user 1/2 max HP if so. |
| Rayon Spectral (moongeist-beam) | 1 | Spectre | special | 100 | nouvelle |  | Ignores the Abilities of other Pokemon. |
| Reflet Magik (magic-coat) | 1 | Psy | status |  | nouvelle |  | Bounces back certain non-damaging moves. |
| Soin Floral (floral-healing) | 1 | Fée | status |  | exprimable | comme Vibra Soin | Heals the target by 50% of its max HP. |
| Sommation (instruct) | 1 | Psy | status |  | nouvelle |  | The target immediately uses its last used move. |
| Tisse Ombre (spirit-shackle) | 1 | Spectre | physical | 90 | à adapter | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) | Prevents the target from switching out. |
| Tourmente (torment) | 1 | Ténèbres | status |  | nouvelle |  | Target can't select the same move twice in a row. |
| Vibrécaille (clanging-scales) | 1 | Dragon | special | 110 | exprimable | comme Draco-Météore | Lowers the user's Defense by 1. |
| Vif Roc (accelerock) | 1 | Roche | physical | 40 | exprimable | comme Aqua-Jet | Usually goes first. |

### Capacités à adaptation tactique (`move-pattern-designer`)

Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.

| Capacité (id) | Esp. | Pourquoi |
|---|---|---|
| Représailles (payback) | 25 | mécanique à concevoir |
| Brume Capiteuse (aromatic-mist) | 4 | allié (précédent : Coup d'Main sur un allié adjacent) ; cible : un allié adjacent |
| Allègement (autotomize) | 2 | mécanique à concevoir |
| Amass’Sable (shore-up) | 2 | mécanique à concevoir |
| Dernier Mot (parting-shot) | 2 | mécanique à concevoir ; son |
| Ten-Danse (entrainment) | 2 | mécanique à concevoir |
| À la Queue (quash) | 1 | mécanique à concevoir |
| Ancrage (anchor-shot) | 1 | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) |
| Aria de l’Écume (sparkling-aria) | 1 | mécanique à concevoir ; cible : tous les adjacents ; son |
| Blockhaus (baneful-bunker) | 1 | mécanique à concevoir ; priorité +4 |
| Caboche-Kaboum (mind-blown) | 1 | mécanique à concevoir ; cible : tous les adjacents |
| Chgt Vitesse (shift-gear) | 1 | mécanique à concevoir |
| Choc Météore (sunsteel-strike) | 1 | mécanique à concevoir |
| Clepto-Mânes (spectral-thief) | 1 | mécanique à concevoir |
| Coup Varia-Type (multi-attack) | 1 | mécanique à concevoir |
| Danse Éveil (revelation-dance) | 1 | mécanique à concevoir |
| Dracacophonie (clangorous-soul) | 1 | mécanique à concevoir ; son |
| Écrous d’Poing (double-iron-bash) | 1 | mécanique à concevoir |
| Électrikipik (zing-zap) | 1 | cible autre que celle du jumeau (normal, jumeau any) |
| Laser Prisme (prismatic-laser) | 1 | recharge |
| Photo-Geyser (photon-geyser) | 1 | mécanique à concevoir |
| Pico-Défense (spiky-shield) | 1 | mécanique à concevoir ; priorité +4 |
| Plasma Punch (plasma-fists) | 1 | mécanique à concevoir |
| Purification (purify) | 1 | mécanique à concevoir |
| Rayon Spectral (moongeist-beam) | 1 | mécanique à concevoir |
| Reflet Magik (magic-coat) | 1 | mécanique à concevoir ; priorité +4 |
| Soin Floral (floral-healing) | 1 | cible autre que celle du jumeau (normal, jumeau any) |
| Sommation (instruct) | 1 | mécanique à concevoir |
| Tisse Ombre (spirit-shackle) | 1 | switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent) |
| Tourmente (torment) | 1 | mécanique à concevoir |
| Vibrécaille (clanging-scales) | 1 | cible : tous les adversaires adjacents ; son ; cible autre que celle du jumeau (allAdjacentFoes, jumeau normal) |
| Vif Roc (accelerock) | 1 | priorité +1 |

### Talents non codés

| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |
|---|---|---|---|---|
| Boost Chimère (beast-boost) | nouveau | Zéroïd, Mouscoto, Cancrelove, Câblifère, Bamboiselle, Katagami, Engloutyran, Vémini, Mandrillon, Ama-Ama, Pierroteknik |  | Raises this Pokémon's highest stat by one stage when it faints another Pokémon. |
| Aquabulle (water-bubble) | nouveau | Araqua, Tarenbulle |  | Halves damage from Fire moves, doubles damage of Water moves, and prevents burns. |
| Boule de Poils (fluffy) | nouveau | Nounourson, Chelours |  | Damage from contact moves is halved.  Damage from Fire moves is doubled. |
| Corrosion (corrosion) | nouveau | Tritox, Malamandre |  | This Pokémon can inflict poison on Poison and Steel Pokémon. |
| Cruauté (merciless) | nouveau | Vorastérie, Prédastérie |  | This Pokémon's moves critical hit against poisoned targets. |
| Filature (stakeout) | switch, à adapter | Manglouton, Argouste |  | This Pokémon's moves have double power against Pokémon that switched in this turn. |
| Sable Humide (water-compaction) | nouveau | Bacabouh, Trépassable |  | Raises this Pokémon's Defense by two stages when it's hit by a Water move. |
| Animacœur (soul-heart) | nouveau | Magearna |  | This Pokémon's Special Attack rises by one stage every time any Pokémon faints. |
| Banc (schooling) | nouveau | Froussardine |  | Wishiwashi becomes Schooling Form when its HP is 25% or higher. |
| Batterie (battery) | nouveau | Chrysapile |  | Ally Pokémon's moves have their power increased to 1.3×. |
| Bouclier-Carcan (shields-down) | nouveau | Météno |  | Transforms this Minior between Core Form and Meteor Form.  Prevents major status ailments and drowsiness while in Meteor Form. |
| Corps Coloré (dazzling) | nouveau | Denticrisse |  | Opposing Pokémon cannot use priority attacks. |
| Créa-Brume (misty-surge) | nouveau | Tokopisco |  | When this Pokémon enters battle, it changes the terrain to Misty Terrain. |
| Créa-Élec (electric-surge) | nouveau | Tokorico |  | When this Pokémon enters battle, it changes the terrain to Electric Terrain. |
| Créa-Herbe (grassy-surge) | nouveau | Tokotoro |  | When this Pokémon enters battle, it changes the terrain to Grassy Terrain. |
| Créa-Psy (psychic-surge) | nouveau | Tokopiyon |  | When this Pokémon enters battle, it changes the terrain to Psychic Terrain. |
| Danseuse (dancer) | nouveau | Plumeline |  | Whenever another Pokémon uses a dance move, this Pokémon will use the same move immediately afterwards. |
| Escampette (wimp-out) | switch, à adapter | Sovkipou |  | This Pokémon automatically switches out when its HP drops below half. |
| Expert Acier (steelworker) | nouveau | Sinistrail |  | This Pokémon's Steel moves have 1.5× power. |
| Expuls’Organes (innards-out) | nouveau | Concombaffe |  | When this Pokémon faints from an opponent's move, that opponent takes damage equal to the HP this Pokémon had remaining. |
| Fantômasque (disguise) | nouveau | Mimiqui |  | Prevents the first instance of battle damage. |
| Folle Furie (berserk) | nouveau | Draïeul |  | Raises this Pokémon's Special Attack by one stage every time its HP drops below half. |
| Hypersommeil (comatose) | nouveau | Dodoala |  | This Pokémon always  acts as though it were Asleep. |
| Métallo-Garde (full-metal-body) | nouveau | Solgaleo |  | Other Pokémon cannot lower this Pokémon's stats. |
| Prisme-Armure (prism-armor) | nouveau | Necrozma |  | Reduces super-effective damage to 0.75×. |
| Receveur (receiver) | nouveau | Quartermac |  | When an ally faints, this Pokémon gains its Ability. |
| Repli Tactique (emergency-exit) | switch, à adapter | Sarmuraï |  | This Pokémon automatically switches out when its HP drops below half. |
| Spectro-Bouclier (shadow-shield) | nouveau | Lunala |  | When this Pokémon has full HP, regular damage from moves is halved. |
| Système Alpha (rks-system) | nouveau | Silvallié |  | Changes this Pokémon's type to match its held Memory. |
| Hydrata-Son (liquid-voice) | nouveau |  | Otaquin, Otarlette, Oratoria | Sound-based moves become Water-type. |
| Longue Portée (long-reach) | nouveau |  | Brindibou, Efflèche, Archéduc | This Pokémon's moves do not make contact. |
| Endurance (stamina) | nouveau |  | Tiboudet, Bourrinos | Raises this Pokémon's Defense by one stage when it takes damage from a move. |
| Prestance Royale (queenly-majesty) | nouveau |  | Sucreine | Opposing Pokémon cannot use priority attacks. |
| Prioguérison (triage) | nouveau |  | Guérilande | This Pokémon's healing moves have their priority increased by 3. |

### Objets tenus non codés (datés Gen 7 dans la référence)

| Objet (id) | Tri | Propre à | Effet (référence) |
|---|---|---|---|
| Nectar Jaune (yellow-nectar) | utile en combat | Plumeline | Changes Oricorio to Pom-Pom Style. |
| Nectar Mauve (purple-nectar) | utile en combat | Plumeline | Changes Oricorio to Sensu Style. |
| Nectar Rose (pink-nectar) | utile en combat | Plumeline | Changes Oricorio to Pa’u Style. |
| Nectar Rouge (red-nectar) | utile en combat | Plumeline | Changes Oricorio to Baile Style. |
| Orbe Frousse (adrenaline-orb) | utile en combat |  | Makes wild Pokémon more likely to summon allies.  Held: increases the holder’s Speed by one stage when affected by Intimidate. |
| ROM Acier (steel-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Steel form.  Changes Multi-Attack’s type to Steel. |
| ROM Combat (fighting-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Fighting form.  Changes Multi-Attack’s type to Fighting. |
| ROM Dragon (dragon-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Dragon form.  Changes Multi-Attack’s type to Dragon. |
| ROM Eau (water-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Water form.  Changes Multi-Attack’s type to Water. |
| ROM Électrik (electric-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Electric form.  Changes Multi-Attack’s type to Electric. |
| ROM Fée (fairy-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Fairy form.  Changes Multi-Attack’s type to Fairy. |
| ROM Feu (fire-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Fire form.  Changes Multi-Attack’s type to Fire. |
| ROM Glace (ice-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Ice form.  Changes Multi-Attack’s type to Ice. |
| ROM Insecte (bug-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Bug form.  Changes Multi-Attack’s type to Bug. |
| ROM Plante (grass-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Grass form.  Changes Multi-Attack’s type to Grass. |
| ROM Poison (poison-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Poison form.  Changes Multi-Attack’s type to Poison. |
| ROM Psy (psychic-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Psychic form.  Changes Multi-Attack’s type to Psychic. |
| ROM Roche (rock-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Rock form.  Changes Multi-Attack’s type to Rock. |
| ROM Sol (ground-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Ground form.  Changes Multi-Attack’s type to Ground. |
| ROM Spectre (ghost-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Ghost form.  Changes Multi-Attack’s type to Ghost. |
| ROM Ténèbres (dark-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Dark form.  Changes Multi-Attack’s type to Dark. |
| ROM Vol (flying-memory) | utile en combat | Silvallié | Held: Changes Silvally to its Flying form.  Changes Multi-Attack’s type to Flying. |

### Évolutions croisées avec les générations précédentes

- Efflèche → decidueye-hisui (Gen 0) (pré-évolution d'une espèce existante)
- Rocabot → lycanroc-midnight (Gen 0) (pré-évolution d'une espèce existante)

### Sprites PMDCollab

- Dans `scripts/sprite-config.json` : 0 / 88 ; extraits dans `assets-src/sprites/pokemon` : 0 / 88.
- Sonde PMDCollab : 84 / 88 présentes ; absentes : Piclairon, Argouste, Lampignon, Gouroutan.
- Sans portrait : aucune.
- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : Bazoucan (Walk, Attack, Hurt, Sleep, Faint).
- Sans K.O. (Faint) : 68 / 84, état normal du pipeline.
- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : Archéduc (decidueye-hisui), Plumeline (oricorio-pom-pom, oricorio-pau, oricorio-sensu), Rocabot (rockruff-dusk), Lougaroc (lycanroc-midnight, lycanroc-dusk), Froussardine (wishiwashi-school), Silvallié (silvally-bug, silvally-dark, silvally-dragon, silvally-electric, silvally-fairy, silvally-fighting, silvally-fire, silvally-flying, silvally-ghost, silvally-grass, silvally-ground, silvally-ice, silvally-poison, silvally-psychic, silvally-rock, silvally-steel, silvally-water), Météno (minior-meteor), Mimiqui (mimikyu-busted), Necrozma (necrozma-dusk-mane, necrozma-dawn-wings, necrozma-ultra), Magearna (magearna-original).

## Découpage proposé

| Lot | Contenu | Volume |
|---|---|---|
| A | Roster sans code neuf : `playable-pokemon.ts`, sprites, noms | 41 espèces |
| B | Talents de base manquants : Boost Chimère, Aquabulle, Boule de Poils, Corrosion, Cruauté, Filature, Sable Humide, Animacœur, Banc, Batterie, Bouclier-Carcan, Corps Coloré, Créa-Brume, Créa-Élec, Créa-Herbe, Créa-Psy, Danseuse, Escampette, Expert Acier, Expuls’Organes, Fantômasque, Folle Furie, Hypersommeil, Métallo-Garde, Prisme-Armure, Receveur, Repli Tactique, Spectro-Bouclier, Système Alpha | 29 talents, 45 espèces de plus |
| C1 | Capacités exprimables (jumeau codé) | 9 capacités |
| C2 | Capacités nouvelles ou à adapter | 27 capacités (24 nouvelle, 3 à adapter) |
| D | Talents des autres emplacements | 5 talents (5 nouveau) |
| E | Cas particuliers : espèces sous le seuil (Cosmog, Cosmovum), formes à part | 2 espèces, 10 à formes |
| F | Objets tenus utiles en combat | 22 objets |

Méga-évolutions (hors périmètre, aucune dans le jeu) : Crabominable, Sarmuraï, Draïeul, Magearna, Zeraora.

Hors périmètre, non comptés : Téra Explosion (50 esp.) ; 19 méga-gemmes.

## Décidé avec l'humain (par analogie avec les plans 257 à 262, 2026-12-08)

1. Ordre : A, B, C1, puis D et F, un commit WIP local et un `/ci-gate fast` par lot. C2 et E attendent Michaël.
2. Formes à part : forme de base seule.
3. Taille de `sprites.bin` notée à chaque lot.

## Taille de sprites.bin

| Étape | Taille |
|---|---|
| Départ (fin de la 6G) | 166,2 Mo |
| Lot A (38 espèces) | 174,6 Mo (+8,4 Mo) |
| Lot B (44 espèces) | 185,6 Mo (+11,0 Mo) |
| Lot C1 | 185,6 Mo (inchangé) |
| Lot D | 185,6 Mo (inchangé) |
| Lot F | 185,6 Mo (inchangé) |

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes, sinon donner le numéro.

1. **Espèces sans sprite PMDCollab** (Piclairon, Lampignon, Gouroutan, Argouste) : les laisser hors du jeu
   comme Némélios en 6G ? Défaut : oui.
2. **Hors périmètre** : capacités Z, formes spéciales des Ultra-Chimères et de Necrozma, Totems ; Cosmog
   (2 capacités) et Cosmovum (3) restent sous le seuil de 4 (lot E). Garder ainsi ? Défaut : oui.
3. **Talents sans effet pour l'instant** : Banc, Système Alpha, Escampette, Repli Tactique, Filature,
   Danseuse, Receveur, Corps Coloré, Prestance Royale (formes, changement de Pokémon, copie ou priorité
   absents). Les garder en marqueurs jusqu'au lot E ? Défaut : oui.
4. **Lectures tactiques** : Batterie à 2 cases ; Animacœur à chaque K.O. du terrain ; Créa-* posent leur
   champ autour du porteur au début du combat ; Fantômasque à 1/8 des PV (règle 8G) ; Prioguérison en CT
   ×0,5 des soins ; Bouclier-Carcan réduit à l'immunité au-dessus de la moitié des PV. Garder ? Défaut : oui.
5. **Objets** : seul l'Orbe Frousse est codé ; Nectars et ROM attendent les formes ou Multi-Attaque.
   Les faire avec le lot E ? Défaut : oui.
6. **Capacités** : Ire de la Nature à portée 3 (moitié des PV), Vibrécaille en cône de 2, Canon Floral et
   Laser Prisme en rayon de 5. Garder ? Défaut : oui.

## À recetter

Un scénario par ligne, commande prête (JSON vérifié par script : Pokémon jouables, capacités codées,
talents et objets connus). Port du worktree : 5231.

### Cahier de ce soir (5 scénarios)

Les plus risqués ; les scénarios par lot, plus bas, restent en option.

1. Sprites d'Alola : Archéduc contre Félinferno, attente, marche et attaques animées.
   `pnpm dev:sandbox '{"pokemon":"decidueye","moves":["leaf-blade","shadow-ball"],"dummyPokemon":"incineroar"}'`
2. Fantômasque (question 4) : le premier coup sur Mimiqui ne lui coûte que 1/8 de ses PV, le second porte.
   `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["tackle"],"dummyPokemon":"mimikyu"}'`
3. Créa-Élec (question 4) : au début du combat, Champ Électrifié autour de Tokorico.
   `pnpm dev:sandbox '{"pokemon":"tapu-koko","moves":["thunderbolt"],"dummyPokemon":"dummy"}'`
4. Bouclier-Carcan (question 4) : Météno à 40 %, Spore réussit ; sans `"dummyHp"`, à PV pleins, elle échoue.
   `pnpm dev:sandbox '{"pokemon":"breloom","moves":["spore"],"dummyPokemon":"minior","dummyHp":40}'`
5. Ire de la Nature (question 6) : à 3 cases, la cible perd la moitié de ses PV.
   `pnpm dev:sandbox '{"pokemon":"tapu-koko","moves":["natures-madness"],"dummyPokemon":"dummy"}'`

### Lot A (38 espèces)

- A1. `pnpm dev`, constructeur d'équipe : les espèces d'Alola apparaissent (Brindibou, Flamiaou, Otaquin,
  Gouroutan absent), portrait et nom FR.
- A2. Combat Alola : `pnpm dev:sandbox '{"pokemon":"decidueye","moves":["leaf-blade","shadow-ball"],"dummyPokemon":"incineroar"}'`

### Lot B (29 talents, 44 espèces)

- B1. Aquabulle : Tarenbulle, Surf ×2. `pnpm dev:sandbox '{"pokemon":"araquanid","moves":["surf","bug-bite"],"dummyPokemon":"dummy"}'`
- B2. Boule de Poils : Chelours encaisse deux fois moins de Charge, deux fois plus de Flammèche. `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["tackle","ember"],"dummyPokemon":"bewear"}'`
- B3. Expert Acier : Sinistrail, Luminocanon ×1,5. `pnpm dev:sandbox '{"pokemon":"dhelmise","moves":["flash-cannon","shadow-ball"],"dummyPokemon":"dummy"}'`
- B4. Cruauté : Prédastérie, Charge sur un mannequin empoisonné est toujours critique. `pnpm dev:sandbox '{"pokemon":"toxapex","moves":["tackle","toxic"],"dummyPokemon":"dummy","dummyStatus":"poisoned"}'`
- B5. Corrosion : Tritox empoisonne un type Acier avec Toxik. `pnpm dev:sandbox '{"pokemon":"salandit","moves":["toxic","ember"],"dummyPokemon":"magearna"}'`
- B6. Créa-Élec : au début du combat, Champ Électrifié autour de Tokorico. `pnpm dev:sandbox '{"pokemon":"tapu-koko","moves":["thunderbolt"],"dummyPokemon":"dummy"}'`
- B7. Créa-Psy, Créa-Herbe, Créa-Brume : même chose avec Tokopiyon, Tokotoro, Tokopisco. `pnpm dev:sandbox '{"pokemon":"tapu-lele","moves":["psychic"],"dummyPokemon":"tapu-fini"}'`
- B8. Boost Chimère : Zéroïd met K.O. le mannequin à 10 % et gagne +1 à sa meilleure stat. `pnpm dev:sandbox '{"pokemon":"nihilego","moves":["sludge-bomb"],"dummyPokemon":"dummy","dummyHp":10}'`
- B9. Sable Humide : Trépassable touché par Pistolet à O gagne Déf. +2. `pnpm dev:sandbox '{"pokemon":"primarina","moves":["water-gun"],"dummyPokemon":"palossand"}'`
- B10. Folle Furie : Draïeul passe sous la moitié de ses PV et gagne Atq. Spé. +1. `pnpm dev:sandbox '{"pokemon":"bewear","moves":["tackle"],"dummyPokemon":"drampa","dummyHp":55}'`
- B11. Expuls'Organes : Concombaffe à 5 % mis K.O. rend ses PV restants à l'attaquant. `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["tackle"],"dummyPokemon":"pyukumuku","dummyHp":5}'`
- B12. Hypersommeil : Spore sur Dodoala échoue. `pnpm dev:sandbox '{"pokemon":"breloom","moves":["spore"],"dummyPokemon":"komala"}'`
- B13. Bouclier-Carcan : Spore échoue sur Météno plein, réussit à 40 %. `pnpm dev:sandbox '{"pokemon":"breloom","moves":["spore"],"dummyPokemon":"minior","dummyHp":40}'`
- B14. Fantômasque : le premier coup sur Mimiqui ne coûte que 1/8 de ses PV, le second porte. `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["tackle"],"dummyPokemon":"mimikyu"}'`
- B15. Animacœur : Magearna gagne Atq. Spé. +1 au K.O. du mannequin. `pnpm dev:sandbox '{"pokemon":"magearna","moves":["flash-cannon"],"dummyPokemon":"dummy","dummyHp":5}'`
- B16. Prisme-Armure, Spectro-Bouclier, Métallo-Garde : Lunala à PV pleins encaisse deux fois moins, même contre Brise Moule. `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["tackle"],"playerAbility":"mold-breaker","dummyPokemon":"lunala"}'`
- B17. Batterie : demande un combat d'équipe (Chrysapile à 2 cases d'un allié qui lance une capacité spéciale), pas la sandbox.

### Lot C1 (9 capacités)

- C1. Ire de la Nature : la cible perd la moitié de ses PV, portée 3. `pnpm dev:sandbox '{"pokemon":"tapu-koko","moves":["natures-madness"],"dummyPokemon":"dummy"}'`
- C2. Poing Boost (+1 Atq.) et Vif Roc (ruée). `pnpm dev:sandbox '{"pokemon":"lycanroc","moves":["accelerock","power-up-punch"],"dummyPokemon":"dummy"}'`
- C3. Botte Sucrette : -1 Atq. à la cible. `pnpm dev:sandbox '{"pokemon":"tsareena","moves":["trop-kick"],"dummyPokemon":"dummy"}'`
- C4. Canon Floral : rayon de 5, Atq. Spé. -2 au lanceur. `pnpm dev:sandbox '{"pokemon":"magearna","moves":["fleur-cannon"],"dummyPokemon":"dummy"}'`
- C5. Électrikipik : peur à 30 %. `pnpm dev:sandbox '{"pokemon":"togedemaru","moves":["zing-zap"],"dummyPokemon":"dummy"}'`
- C6. Laser Prisme : rayon de 5, recharge au tour suivant. `pnpm dev:sandbox '{"pokemon":"necrozma","moves":["prismatic-laser"],"dummyPokemon":"dummy"}'`
- C7. Soin Floral : soigne la moitié des PV du mannequin à 30 %. `pnpm dev:sandbox '{"pokemon":"comfey","moves":["floral-healing"],"dummyPokemon":"dummy","dummyHp":30}'`
- C8. Vibrécaille : cône devant, Déf. -1 au lanceur. `pnpm dev:sandbox '{"pokemon":"kommo-o","moves":["clanging-scales"],"dummyPokemon":"dummy"}'`

### Lot D (5 talents)

- D1. Hydrata-Son : Oratoria, Mégaphone devient Eau et touche un Spectre. `pnpm dev:sandbox '{"pokemon":"primarina","moves":["hyper-voice"],"playerAbility":"liquid-voice","dummyPokemon":"mimikyu"}'`
- D2. Longue Portée : Archéduc frappe Charge contre Peau Dure sans perdre de PV. `pnpm dev:sandbox '{"pokemon":"decidueye","moves":["tackle"],"playerAbility":"long-reach","dummyPokemon":"dummy","dummyAbility":"rough-skin"}'`
- D3. Endurance : Bourrinos gagne Déf. +1 à chaque coup. `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["ember"],"dummyPokemon":"mudsdale","dummyAbility":"stamina"}'`
- D4. Prioguérison : Guérilande, le temps de charge de Soin Floral est divisé par deux (aperçu de la jauge). `pnpm dev:sandbox '{"pokemon":"comfey","moves":["floral-healing","moonblast"],"playerAbility":"triage","dummyPokemon":"dummy","dummyHp":30}'`

### Lot F (1 objet)

- F1. Orbe Frousse : le mannequin qui la tient, intimidé par Félinferno, gagne Vit. +1 et la consomme. `pnpm dev:sandbox '{"pokemon":"incineroar","moves":["tackle"],"playerAbility":"intimidate","dummyPokemon":"dummy","dummyHeldItem":"adrenaline-orb"}'`

## Critères de fin (par lot)

- A : l'inventaire donne « Déjà au roster » = espèces du lot A avec sprite, 0 nom manquant ; `/ci-gate fast` vert.
- B : « Talent de base non codé : 0 espèces » (hors espèces sans sprite).
- C1, D, F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et sort de l'inventaire.
- Fin de la 7G (hors C2 et E) : `/ci-gate full` vert.

## Fait

- Lot A : 38 espèces d'Alola sans code neuf ; Piclairon, Lampignon et Gouroutan sans sprite PMDCollab.
  Noms FR/EN/ES. `/ci-gate fast` vert.
- Lot B : 29 talents (21 avec effet, 8 marqueurs), 44 espèces (Argouste sans sprite). Core : `battery-system`,
  `soul-heart`, champ à l'entrée (`terrainAutoSetter`), Cruauté dans `crit-chance`, Corrosion dans
  `handle-status`, Fantômasque dans `handle-damage`, `hpLost` passé aux talents réactifs. Test
  `plan-263-talents.integration.test.ts` (33). `/ci-gate fast` vert.
- Lot C1 : Ire de la Nature, Poing Boost, Botte Sucrette, Canon Floral, Électrikipik, Laser Prisme, Soin
  Floral, Vibrécaille, Vif Roc ; 9 fichiers `core/src/battle/moves/<id>.test.ts` (25 tests). `/ci-gate fast` vert.
- Lot D : Hydrata-Son, Longue Portée, Endurance, Prioguérison (temps de charge ×0,5 des soins), Prestance
  Royale en marqueur. Test `plan-263-lot-d.integration.test.ts` (5). `/ci-gate fast` vert.
- Lot F : Orbe Frousse (nouveau crochet `onIntimidated`, déclenché même si la baisse est bloquée), icône
  ajoutée à `item-icons.png`. Nectars et ROM non faits (voir « À valider »). Test
  `plan-263-lot-f.integration.test.ts` (3). `/ci-gate fast` vert.
- `/ci-gate full` vert : 6173 unitaires, 863 intégration, 23 scénarios, 675 e2e.
