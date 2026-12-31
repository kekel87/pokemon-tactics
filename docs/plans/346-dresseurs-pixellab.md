# Plan 346 : les dresseurs refaits avec PixelLab

> Statut : in-progress. Kanto dessiné et monté dans le jeu (42 dresseurs), dans `main` ; neuf duos dans `main` ; Johto (23 dresseurs) dans `main` ; Hoenn (41 dresseurs) et la Pokéfan femme dessinés et montés sur la branche `dresseurs-hoenn`
> Date : 2026-12-29. Carte : TACHE-65.

## Ce que tu verras à l'écran

- Tous les dresseurs passent au style du Red de PixelLab : grosse tête, contour foncé, visage lisible.
- Les mêmes personnages se battent sur les routes et s'assoient dans les gradins.
- Kanto d'abord, en entier ; les autres régions gardent leurs dessins actuels en attendant.

## Comment faire un personnage

1. **Dessiner** : `create_character` en `pro`, avec le portrait officiel
   (`assets-src/sprites/trainer-portraits/<portrait>.png`) en `concept_image_url` ET Red en `style_character_id`.
   10 générations, 8 directions. Décrire ce qui est là (« empty hands »), jamais ce qui manque.
2. **Nettoyer les 8 directions au pixel** (`pixelart_workbench`, gratuit) à côté du portrait, avant tout geste : un défaut
   du dessin fixe se recopie dans chaque animation. Yeux, casquette, sac, contour.
3. **Créer un état assis** (`create_character_state`, `use_color_palette_from_reference`) : 10 générations pour les 8
   directions, point de départ des bras levés assis. À genoux n'en a pas besoin, le texte suffit.
4. **Animer** 5 directions (sud, sud-est, est, nord-est, nord) en `pixminimax`, puis `mirror_animation` (gratuit). Un
   personnage asymétrique se dessine dans les 8. Une consigne par direction (`direction_prompts`), surtout de dos.
5. **Réparer** : retoucher ou recopier la tête du dessin fixe pour quelques pixels ; ne relancer que la direction ratée
   (`replace_existing`).
6. **Attente et dépit** : un clip `attente-depit` de 16 images (voir plus bas). Assis dans les gradins, la respiration se
   tire du dessin fixe (la tête descend d'un pixel, puis le buste), aucune génération.
7. **Convertir** avec `scripts/pixellab-atlas.ts` : pieds et ombre calés comme aujourd'hui.

Le jeu demande : `Walk`, `Throw`, `Command`, `Item`, `Celebrate`, `Hop`, `Hurt`, `Faint`, `Sit`, `Sitcheer`.
`Hop` se tire du dessin fixe ; `Hurt` est le dépit du dresseur quand un de ses Pokémon tombe K.O., jamais un coup reçu.

## Essai des gestes sur Red, sud-est (30/12, 18 générations)

| Méthode | Coût par direction | Verdict |
|---|---|---|
| `pixminimax`, 8 images | 1 | Retenue. Ordre, fête et chute à genoux très lisibles ; lancer et objet trop timides, à redécrire |
| `pixminimax`, 16 images, deux gestes | 1 à notre taille (cadre de 40 px) | Regrouper ne coûte rien. Bras levés bons, assise pas nette : partir de l'état assis |
| `skeleton-v3` | 3 | Écartée : gestes presque invisibles à notre taille, balle parasite au lancer |

Planche : `~/.cache/pokemon-tactics-brouillons/pixellab-red/planche.png`. Sources : `pixellab-changelog-discord-2026-12-30`
et `pixellab-tutoriels-2026-12-30` au graphe.

## Leçons de l'essai à quatre (30/12, 155 générations)

- **Taille** : tout sort à 27 pixels, quels que soient le texte et le cadre jusqu'à 40 ; à 48, il saute à 44. Garder 40, puis
  retirer ou doubler des lignes de pixels (jambes, buste) : enfant 22, ado et adulte 28, costaud 32 (Michaël, 30/12). Gratuit, avant toute animation.
- **État assis** : juste du premier coup dans les 8 directions pour les quatre, bras levés compris.
- **Deux gestes par clip de 16 images** : bons pour les quatre. Paires retenues : lancer puis ordre, objet puis fête.
- **Prix** : 1 par direction jusqu'à un cadre de 44, **2 au-delà** (costaud, 16 images). Un clip de 8 images reste à 1 : pour
  un costaud, le regroupement ne fait rien gagner. Lire la ligne `cost` du premier clip avant de lancer les suivants.
- **Pied levé au repos** de biais, sur les quatre : à reposer au pixel avant d'animer.
- **Traînées et éclats** dessinés dans l'image, surtout de dos : effacés d'office (couleur absente du personnage, tache
  détachée). La ball et les effets viennent du jeu.
- **De dos**, la tête se déforme pendant le lancer si la consigne ne dit pas qu'elle reste immobile.
- **Regarder un personnage entier avant de lancer les suivants.**

- **Un pixel de taille se corrige après coup** : ajouter ou retirer une ligne de jambe dans toutes les images, sans regénérer.
- **Caractère** (Red et Ondine, 20 générations) : commencer la consigne par le tempérament (« a calm, silent hero with small
  precise moves », « a fiery tomboy with big bold moves ») change tout le jeu du corps, au même prix qu'un geste commun.
  Tempérament pour tous (fougueux, calme, fier, timide, joueur, brute), geste propre aux champions et rivaux.
- **Éclat qui coupe le corps en deux** : remplacer l'image par sa voisine ; un nettoyage par taches y perdrait le corps.
- **Respiration** : chaque sprite a son rythme (`restingRhythmFor`), sinon tout le terrain respire ensemble.

## Kanto (30/12, 1 798 générations, ratés compris)

- 42 dresseurs avec Red, 2 997 générations restantes. Planches : `~/.cache/pokemon-tactics-brouillons/pixellab-red/`.
- **Un seul fichier de réglages** : `scripts/pixellab/dresseurs.json` (identifiant PixelLab, coupe choisie à l'œil `cut`,
  images à remplacer `skip`). Le convertisseur coupe seul les gestes groupés à la pose de repos ; l'œil ne corrige que les ratés.
- **Éclat aux couleurs du personnage** : invisible au nettoyage, à nommer dans `skip`.
- **Mots à éviter** dans une consigne : « fiery », « explosive », l'IA dessine des flammes.
- **Réactions en Aventure** : ordre, touché, fête et chute à genoux (`decision-1240`) ne vivaient que dans le bac à sable ;
  `packages/app/src/babylon/trainer-reactions.ts` sert désormais les deux.
- **Respiration et dépit dessinés** (retours de Michaël, 30/12) : une ligne de pixels retirée « rend pas bien », et une image
  qui tremble se lit comme un coup reçu.
- **Yeux trop clairs** (Fillette) : `darkPupils` dans les réglages refonce les pupilles de toutes ses images.
- **Aldo** a une tête plus petite que les autres : gardé tel quel (Michaël, 30/12).
- Rangement dans le jeu : `pnpm pack-sprites --trainers <ids>`, qui ne touche ni aux Pokémon ni aux objets.

Consignes de gestes qui marchent :

- `marche-chute`, 16 images : « first half: walks in place at a steady pace, one full step with the left leg then one full step
  with the right leg, arms swinging; second half: stops, the shoulders drop, falls down on both knees, the head hangs low and
  both hands rest on the ground, and holds the pose ».
- `attente-depit`, 16 images : « <tempérament>. Both feet and legs stay planted the whole time. first half: stands still and
  breathes slowly, the chest and shoulders rise gently then settle back, ends exactly in the starting pose; second half: <geste
  de dépit>, then relaxes back to the starting pose ». La respiration (images 0 à 8) se joue en aller-retour. « Slash » et
  « stomp » font dessiner des traînées blanches : préférer un poing serré, une main au front, des bras croisés.
- `sitcheer`, 8 images depuis l'état assis : « stays seated the whole time, the legs do not move: throws both arms up high above
  the head, cheering with a big smile, and holds the arms up ».
- De dos (`north`), commencer par : « seen from behind, only the back is visible the whole time, the body and the head never
  turn, both feet stay in place: ».

## Suite de l'essai, avant toute série

Red, Ondine, le Gamin (petit) et le Montagnard (large, sac à dos), environ 100 générations.

1. Red complet : nettoyage, état assis, gestes regroupés deux par deux dans un clip de 16 images, 5 directions et miroirs.
2. Les trois autres de la même façon ; mesurer la hauteur de tête, que le modèle de style ne garantit pas.
3. Conversion, contrôles automatiques (pieds, tête, couleurs stables, aucune image vide), planche animée, puis les quatre
   dans le jeu, debout et dans les gradins.
4. **Bilan pour Michaël** : planche, coût réel par dresseur (`get_balance` avant et après), taux de ratés.

Série après son accord : une file qui garde 10 travaux en cours, télécharge, contrôle, refait une fois un raté, puis le met
de côté. Une planche par lot de dix, pas une par personnage.

## Ce que ça coûte

| | Générations | Contenu |
|---|---|---|
| Champion, rival, chef | 30 | dessin 10, lancer + ordre 5, objet + fête 5, marche + chute 5, attente + dépit 5 |
| Dresseur de route | 45 | les mêmes, plus état assis 10 et bras levés assis 5 : lui seul s'assoit dans le public |
| Costaud | + 20 à 40 | son cadre dépasse 44 : un clip de 16 images y coûte double |

106 dresseurs sans les duos : Kanto 42 (1 798, fait), Johto 23 (894, ratés compris, fait), Hoenn 41 et la Pokéfan femme (1 788, fait).
Il reste 40,5 générations jusqu'au 30/01/2027. Le tableau vaut pour des clips de 16 images avant le 31/12 ; depuis, voir Hoenn.
La coupure entre marche et chute change selon la direction : la choisir à l'œil, direction par direction.

**Duos séparés** (Michaël aime l'idée, 30/12) : deux dresseurs sur le terrain contre un, comme les combats de sbires groupés
(`trainerGroups`, `context.trainerIds`). Le duo reste un seul dresseur dans la sauvegarde (une victoire, une récompense) et
pose deux personnages, chacun avec sa moitié d'équipe. Neuf dessins au lieu de douze, sans pose assise, 270 générations :
une Jumelle posée deux fois, Lévy, Tatia, la grande sœur (le petit frère est le Garçon à la Bouée), les deux du Jeune Couple,
Senior, Junior, la dame du Vieux Couple (l'homme est l'Expert).

Codé le 30/12 : `partnerSprite` dans `trainer-characters.ts` pose la seconde personne, chacun porte son prénom, l'équipe se
partage à tour de rôle (un Pokémon chacun, comme en combat double) et `trainerOfPokemon` fait réagir le bon dresseur. Difficulté
mesurée au robot, 60 combats à niveau égal : Lévy et Tatia 25 victoires du joueur au lieu de 29, Jumelles inchangées
(60 sur 60).

Dessiné le 30/12 : 273 générations (90 de dessins, 180 de clips, 3 directions refaites). Dans un Jeune Couple, `couple-elle` d'abord : c'est elle que le
nom cite en premier.

**Les 8 directions restent** (Michaël, 30/12), dans le jeu comme sur PixelLab. À l'arrêt, seules les diagonales se
montrent, mais face, profil et dos se voient quand la caméra tourne. Les retirer aurait ôté une vingtaine de Mo de sprites
et environ 950 générations sur Johto et Hoenn ; le code de l'essai est dans
`~/.cache/pokemon-tactics-brouillons/quatre-directions/`.

**Retoucher une taille** : corriger aussi les trois directions de gauche sur PixelLab. Le jeu fait ses miroirs seul, le site
non.

Tailles, caractères et gestes propres : `scripts/pixellab/caracteres.txt` (P, M, G = 22, 28, 32 ;
F, C, O, T, J, B = fougueux, calme, fier, timide, joueur, brute).

**Compte PixelLab propre** : un seul personnage par dresseur, nom français, rangé dans le projet `pokemon-tactics` ; un raté
se supprime dès qu'il est remplacé (copie locale d'abord).

## Johto (30/12, 894 générations, ratés compris)

- 15 personnages nommés et 8 dresseurs de route, qui rejoignent aussi le public. Planche animée :
  `~/.cache/pokemon-tactics-brouillons/pixellab-red/johto.html`.
- **Remettre 8 directions retouchées** (taille, pied levé) : un seul import, 0,25 génération.
- **Cadre d'un costaud** : 48 à 52 pixels, donc 2 par direction sur les quatre clips de 16 images.
- **De dos, dire ce qu'on voit à chaque image** (« the back of the head faces the viewer in every frame, no face, no
  profile », « the shoulders, the head and both feet stay still ») : les huit reprises ainsi écrites sont bonnes du premier coup.
- **Fond clair opaque** sur un état assis (Kimono) : à effacer depuis les bords, sur la pose et sur ses clips.

## Hoenn (31/12, 1 788,25 générations, ratés compris)

- 22 personnages nommés et sbires, 19 classes de route, plus la Pokéfan femme. Planche animée :
  `~/.cache/pokemon-tactics-brouillons/pixellab-red/hoenn.html`. Le Garçon à la Bouée est aussi le petit frère de Grande
  sœur et petit frère, l'Expert l'homme du Vieux Couple. Courtney garde la tenue du sbire Magma.
- **Pokéfan femme** : même classe et même titre que l'homme, donc une liste d'identifiants (`POKEFAN_WOMAN_IDS`) la
  désigne. Elle n'a pas encore de portrait à elle.
- **La Famille Stratège n'a pas de pose assise**, faute de générations : elle ne paraît pas dans le public.
- **Le prix d'un clip de 16 images a doublé le 31/12/2026** (2 par direction dans un cadre de 40). Le bon format est
  **12 images** : deux gestes, 1 par direction jusqu'à 28 pixels de haut, 2 pour un costaud (cadre de 52). Bras levés
  assis : 8 images. `pixellab-cut.ts` tire ses bornes de la longueur du clip ; Kanto, Johto et Flora restent en 16.
- **Coût d'un personnage** : 30 debout, 45 avec la pose assise, 50 à 70 pour un costaud.
- **Lire la ligne `cost` du premier clip de chaque taille de cadre** avant de lancer les autres.
- **Dessin trop grand ou trop petit** : ramené à la taille en local puis réimporté, 0,25 génération les 8 directions.
- **Enfants** : « short arms, small tiny hands », la main « just beside the cheek », sinon la main levée devient géante.
- **Bras tendu de face** : dire « out to the right side of the picture », sinon un gros poing vient vers la caméra
  (Matthieu).
- **Refaire une direction avec un autre geste** : passer aussi `direction_prompts`, celles du groupe priment sur
  `action_description` (8 générations perdues).
- **Geste mimé** : l'objet est dessiné quand même (la pelle du Ruinophile).

## Ordre

1. **Essai** ci-dessus.
2. **Kanto, 43 personnages qui paraissent sur une carte de combat** : Red, Blue, Pierre, Ondine, Major Bob, Erika,
   Koga, Morgane, Auguste, Giovanni, Olga, Aldo, Agatha, Peter, puis les classes de route de la plus fréquente à la
   plus rare. Elles forment aussi le public.
3. **Johto**, puis les régions suivantes, selon ce qu'il reste de générations.

Les personnages vus seulement en portrait (Professeur Chen, Maman, Infirmière, Vendeur, Léo, M. Fuji) ne sont pas faits.

## Risques

- Deux styles côte à côte tant qu'une région n'est pas finie : basculer région par région, public compris.
- Pose assise ratée deux fois sur Red depuis le dessin debout : à régler avec un état assis avant la série.
- Taille du paquet : la mesurer après Kanto, les dessins actuels pèsent 46 Mo avec les Pokémon.
- L'aide de PixelLab dit que les personnages restent après l'abonnement ; les télécharger au fur et à mesure quand même.

## Critères

- Red, Ondine, le Gamin et le Montagnard validés en jeu par Michaël.
- Chaque personnage de Kanto a tous les gestes demandés par le jeu, sans repli sur Red.
- Gate complet vert.
