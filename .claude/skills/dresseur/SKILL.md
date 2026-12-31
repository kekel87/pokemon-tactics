---
name: dresseur
description: Fabrique le sprite animé d'un ou plusieurs dresseurs ou champions avec PixelLab, depuis leur portrait officiel, et le monte dans le jeu. À lancer sur `/dresseur <nom>...`, ou quand l'humain demande un nouveau dresseur, champion ou personnage humain pour le jeu.
argument-hint: "<nom> [<nom>...]"
user-invocable: true
---

Consignes mot à mot, tailles, prix et pièges : `docs/plans/346-dresseurs-pixellab.md`, à lire avant le premier appel.
Dossier de travail, hors git : `B = ~/.cache/pokemon-tactics-brouillons/pixellab-red`.

## Étapes

1. **Budget.** Compter les générations avec le tableau de prix du plan, lire le solde (`get_balance`) et obtenir
   l'accord de l'humain sur un maximum. Une nouvelle région redemande son accord. Critère : un « oui » sur un nombre.
2. **Caractère.** Prendre taille, tempérament et geste propre dans `scripts/pixellab/caracteres.txt` ; un personnage
   absent s'y ajoute. Critère : une ligne par personnage.
3. **Dessiner**, puis regarder les 8 directions à côté du portrait avant tout geste : taille du corps, tenue, yeux,
   pieds au sol. Poser aussitôt ses étiquettes (`update_character_tags`, gratuit) : `gen <n>`, région, rôle (`champion`,
   `Ligue`, `maître`, `rival`, `dresseur`, `duo`, `Team …`), `assis` pour l'état assis. Un défaut du dessin se recopie dans chaque animation. Critère : aucun défaut visible, ou refait.
4. **État assis** (dresseurs de route seulement : eux seuls forment le public), puis **animer** les clips du plan, par
   vagues de dix travaux. Critère : 17 images dans chacune des 5 directions, pour chaque clip.
5. **Monter.** Déclarer le personnage dans `scripts/pixellab/dresseurs.json`, télécharger dans `B/brut/<id>`, puis
   `tsx scripts/pixellab-atlas.ts <dossier> <id>`. Regarder toutes les images : une traînée ou un éclat resté se nomme
   dans `skip`, une coupe mal placée dans `cut`. Critère : planche sans tache, sans saut de taille.
6. **Dans le jeu.** `pnpm pack-sprites --trainers <id>,<id>`, formater le manifeste avec Biome, l'`id` dans
   `trainer-characters.ts` et `SANDBOX_TRAINER_IDS`, puis filmer respiration et gestes au bac à sable
   (`teams[].trainer`). Critère : vu en mouvement, pas seulement sur planche.
7. **Montrer** à l'humain une page animée et un lien d'essai, avec le coût réel. Un raté qui dépasse le budget se montre
   avant d'être refait.

## Référence

- Style : Red est le `style_character_id` de tous. Jamais « chibi » ni « grosse tête » dans une consigne.
- Compte PixelLab : un seul personnage par dresseur, nom français, dans le projet `pokemon-tactics`.
- Retoucher un dresseur encore fait avec SpriteKiln (Hoenn et après) : [brief-en-un-coup.md](brief-en-un-coup.md) et
  `assets-src/poc-sprites/regles-dresseurs.md`.
