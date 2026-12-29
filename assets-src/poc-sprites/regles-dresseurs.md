# Règles pour faire un dresseur avec SpriteKiln

Une page à lire à la place des docs SpriteKiln : ce qui a fait la différence sur Red, Pierre, Ondine et Major Bob.
Les docs complètes (`spritekiln/docs/agent/*.md`) ne servent que pour une question précise.

## Outils
- SpriteKiln : `cd ~/.local/share/comfyui/essais-iso/sk-test && SK=../spritekiln/.venv/bin/spritekiln`
  (le style du projet est dans `spritekiln.toml`).
- Gabarit commun : `spritekiln/dresseur.yaml` (enfant de la taille de Red, yeux peints, 11 animations relues, dont `sit` et `sitcheer`).
  Un personnage écrit `extends: <chemin relatif>/dresseur.yaml` et ne donne que ce qui change.
- `spritekiln/adapter_animations.py <gabarit> <perso>` : réécrit les 11 animations pour une autre carrure.
- `spritekiln/verifier_yeux.py <atlas.json> <clip> [dirs] [images] [--lignes 12]` : le visage en texte, sans image (plus de lignes pour une pose basse).
- `fiche_animations.py` : la fiche animée finale (une ligne par animation, 8 directions, Machopeur et Gallame).

## Proportions (même caméra pour tous : `pitch 30`, `scale 0.065`)
| | `torso_rot` y | `head.scale` | épaule | bras IK | jambes IK | `size` | hauteur |
|---|---|---|---|---|---|---|---|
| Petit enfant (Gamin) | 0.475 | 1.5 | 0.15, 0.247 | 0.16 + 0.152 | 0.199 + 0.176 | 56 | 21 px |
| Enfant (Red, Ondine, Fillette) | 0.68-0.70 | 1.55 | 0.18, 0.46 | 0.24 + 0.23 | 0.30 + 0.28 | 56 | 28 px |
| Ado (Pierre) | 0.80 | 1.6 | 0.235, 0.54 | 0.28 + 0.27 | 0.36 + 0.342 | 56 | 32 px |
| Adulte (Major Bob) | 1.0 | 1.75 | 0.29, 0.55 | 0.36 + 0.34 | 0.46 + 0.44 | 72 (`center [0, 1.2, 0]`) | 36 px |

Les dresseurs passent à PixelLab et à la grosse tête (`docs/plans/346-dresseurs-pixellab.md`) ; ici, SpriteKiln garde ses proportions sans demande de l'humain : ce choix de style vaut pour tous à la fois. Une
comparaison entre outils se fait à la même hauteur en pixels et au même agrandissement.

Une pièce ajoutée au buste (écharpe, sac) déclare `space: torso_rot`, sinon elle suit le bassin.

Jambes tendues : la somme des longueurs IK des jambes égale la distance hanche → cheville au repos.

## Expressions des yeux
Blocs prêts à copier dans `spritekiln/yeux-expressions.yaml` : normaux (Red), plissés (Pierre, traits de 2 px
peints sur la tête), ouverts (Ondine, iris 1×2 et un pixel de reflet émissif au-dessus), colère (Major Bob,
sourcils en V collés à l'œil). Le visage ne fait que 6 à 8 px de large : un œil de 2×2 ou incliné n'y tient pas.
Un sourcil de trois quarts disparaît sous une mèche de tempe.

## Assis (public des gradins)
`sit` (boucle) et `sitcheer` (bras levés) supposent un banc de 4 px : l'origine du sprite est au sol, sous le milieu
du siège. Bras levés : avancés de profil, sinon la tête les cache. Jupe, robe ou manteau : le tissu doit couvrir le
haut des cuisses. Le jeu les lit sous les noms `Sit` et `Sitcheer` (`babylon-crowd.ts`), et tout sprite qui entre
dans `CROWD_SPRITE_IDS` doit les avoir.

## Pièges connus
- **Yeux peints** (`parts.head.paint`, matériau `ink`), jamais extrudés. Leur x = 1,5 × `camera.scale` /
  `head.scale` (0.063 pour 1.55, 0.056 pour 1.75) ; profils par `pulse(abs(yaw), 90, 50)`.
- **Jamais de part `face` (plaque de peau plate) sous les yeux** : de trois quarts et de profil elle avance en coin
  devant la tête (« triangle proéminent ») et donne le même visage à tous. Les yeux, même plissés, se peignent
  sur `head`.
- **Front couvert** : une frange (`kit: hair`, `fringe` 0.6 à 0.7) descend jusqu'au-dessus des yeux, même avec une
  coiffure faite main ; un crâne sans frange montre un front nu énorme. Garder le volume de la coiffure.
- **Chapeau** (`kit: hat`) : garder le `tilt` (-0.45) et le `seat` (0.26 à 0.3) du kit, bord pas plus large que 0.22
  sur un adulte ; un chapeau basculé vers l'avant ou posé bas cache les yeux.
- **Menton visible** : le col ne doit pas monter sur le menton (remonter `headbase` de 0.03 à 0.05 ou baisser le col).
- **Yeux à cette taille** : de face deux yeux, de trois quarts et de profil un seul (l'œil lointain sur le contour
  fait une tache) ; un pixel de peau entre un œil et une mèche sombre. `review.keep` : `yeux` en s, `oeil_cote`
  en se, e, w, sw.
- **Images tenues** : `lean: 0.05`, `head_yaw = -twist`, `head_pitch: -0.08`, aucun `squash`, et
  `snap: [root, torso_rot]` ; sinon les yeux sautent d'un pixel ou disparaissent.
- `render -o` écrit tel quel dans le dossier donné : toujours `-o <dossier>/out/<id>`, sinon on relit l'ancien atlas.
- Contour de peau chaud (`materials.skin.line_color`) et cheveux d'une autre teinte que l'encre des yeux.
- Rien sous ~1 px (`validate` le signale) : un écusson, un camouflage ou une boucle deviennent une tache de couleur
  franche ou disparaissent. Deux vêtements voisins de même teinte se confondent : écarter les couleurs.
- Mains à 1 px : un geste se lit au bras, pas aux doigts. Un geste vers la caméra (s, n) se triche par direction.

- **Assis** : bassin et pieds immobiles, seul le buste respire (`lean`) ; un `bob` qui oscille fait sautiller.
- **Bras levé** : l'écarter en diagonale de profil et de trois quarts, sinon la tête le cache. Pour un ado :
  `[0.66 - 0.2*pulse(abs(yaw), 90, 45), 0.9, 0.4*pulse(abs(yaw), 90, 45)]`.
- Hauteur debout, mesurée sur l'atlas hors ombre : 27 à 29 px pour un enfant, 34 à 37 px pour un adulte.
- **Uniforme d'équipe** : partir de la spec du sbire Rocket, changer rampes, coiffe et peinture du buste, emprunter
  `throw`, `faint` et `celebrate` à un adulte réussi qui n'ajoute aucun canal (`validate` le dit).

## Caractère
Chaque personnage a ses propres variantes de `throw`, `faint`, `item` et `celebrate`, proposées à l'humain avant de
les faire. `item` part de ce que le personnage porte : sac à dos, sacoche, ceinture ou poche.

## Budget (le temps et les jetons viennent des allers-retours et des images regardées, pas du rendu)
- Un personnage neuf se fait en un seul passage : l'artwork est la seule image regardée, tout le reste se contrôle
  en texte (`validate`, ligne QA du rendu, `verifier_yeux.py`). Pas de relecture de directeur artistique.
- L'itération ne se fait que sur demande de l'humain, ciblée sur ses points ; là seulement, quelques gros plans
  (`pose --draft --focus head`) ou planches `out/<id>/preview/contact_<clip>.png` aident à juger une forme.
