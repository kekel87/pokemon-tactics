# Plan 337 : Aventure, des personnages qui se déplacent sur la carte (essai)

**Statut : essai codé, pas validé, à ne pas réunir sans l'accord de l'humain** · Branche `rivaux-mobiles` · Kanto
seulement · Répond à DRAFT-5 (le rival) et DRAFT-7 (la Team Rocket), prépare DRAFT-6 (les légendaires).

## Ce que tu verras à l'écran

- Blue est dessiné sur la carte. Quand la trame l'attend quelque part (Azuria, Route 22), il est déjà là-bas.
- Le reste du temps il se balade : quand Red avance, il marche d'une étape à l'autre, sur la route.
- À trois étapes de Red ou moins, il s'arrête et l'attend. On le voit donc toujours venir.
- Passer devant lui ne lance rien. S'arrêter sur son étape ouvre un choix : Combattre ou Passer son chemin. Le menu de
  l'étape propose aussi « Défier Blue ».
- Après un combat, gagné ou perdu, il disparaît quelques étapes, puis reparaît ailleurs.
- Ses 8 combats de la trame ne changent pas. Les autres régions non plus.
- La Team Rocket s'installe quelque part, visible de loin. On passe devant elle sans combat ; s'arrêter chez elle propose
  de la déloger. Battue ou non, elle réapparaît ailleurs quand la trame avance, plus nombreuse.
- Deux fois, elle barre la route : dans la Cave Taupiqueur et en bas de la Piste Cyclable. Un autre chemin reste ouvert.
- Giovanni battu dans son Arène, elle disparaît.

## Règles

- **Le mécanisme commun** (`packages/app/src/adventure/story/wanderers.ts`) : un nœud courant par personnage, et de quoi
  choisir le suivant parmi les étapes voisines. Il ne se déclenche que dans `arriveAt`, quand Red atteint une étape.
- **Déterminisme** : chaque tirage sort de la date de création de la partie, de l'id du personnage et du nombre d'étapes de
  Red. Recharger ne déplace personne.
- **Sauvegarde** : `wanderers`, facultatif, rangé par région comme `wilds`. Une partie d'avant lui trouve sa place à
  la prochaine carte ouverte ; une région sans personnage n'écrit rien.
- **Ce qu'il ne fait jamais** : fermer un passage, se poser sur une étape de la trame, chez un dresseur debout, un
  légendaire, un Ronflex, à côté d'un sauvage visible, dans une ville ou une grotte, ni aller où Red ne peut pas aller.

## Les six états de la Team Rocket

| Dès que | Où | Sbires | Barre la route |
|---|---|---|---|
| Badge Roche | Route 24, le Pont Pépite | 1 | non |
| Passe Bateau | Route 5, au sud d'Azuria | 2 | non |
| Badge Foudre | Cave Taupiqueur | 3 | oui, vers la Route 2 ; détour par le Mont Sélénite |
| Pokéflûte | Route 18, bas de la Piste Cyclable | 4 | oui, vers Parmanie ; détour par les Routes 12 à 15 |
| Sylphe SARL libérée | Route 7, devant Safrania | 5 | non |
| Badge Volcan | Route 1, devant Jadielle | 5 | non |

- **Données** : `KANTO_ROCKET_CAMPS` (équipes et lieux), `KANTO_STORY.villains` (moments, textes). Équipes reprises de sbires
  de Rouge Feu que notre trame n'a pas, jamais inventées. Mont Sélénite, Repaire et Sylphe SARL restent ceux de la trame.
- **Barrer la route** : un seul sens est fermé, celui de `holds`, donc Red repart toujours par où il est venu. Un lieu
  visé derrière eux se rejoint par le détour ; à 3 étapes ou moins, Red va d'abord les voir (`roadblockAhead`).
- **Sauvegarde** : rien de nouveau, un sbire battu entre dans `defeatedTrainers`.

## Choix pris par défaut

| Choix | Défaut | Où le changer |
|---|---|---|
| Quand il bouge | une étape pour deux de Red, deux fois plus souvent vers lui | `pace` (`kanto-story.ts`), `nextStop` |
| Quand il attend | à 3 étapes de Red ou moins | `sight` |
| Semé, à plus de 10 étapes | il reparaît à 4 à 10 étapes de Red | `RETURN_DISTANCE` |
| Première balade | après son premier combat qui suit le labo | `lastRivalBattle` |
| Équipe | celle de son dernier combat de la trame, évolutions comprises | `awayFromStory` |
| Niveau | son meilleur Pokémon monte à celui des dresseurs postés à 3 étapes, jamais plus bas que dans la trame | `levelAround` |
| Récompense | l'argent de son dernier combat, à chaque victoire, et l'expérience | `collectVictory` |
| Défaite | comme dans la trame : équipe soignée, rien de perdu | `applyAdventureOutcome` |
| Après un combat | absent 12 étapes | `rest` |
| Team Rocket : combat | jamais imposé, même là où elle barre la route | `travelEvent` |
| Team Rocket : groupes | les sbires s'allient comme les autres dresseurs d'une étape, le reste attend | `trainerGroups` |
| Team Rocket : récompense et défaite | comme un dresseur de route | `applyAdventureOutcome` |

## Ajouter quelqu'un

1. Un `kind` de plus dans `Wanderer` (`packages/data/src/adventure/wanderer.ts`) et une entrée dans `wanderers` de la
   région.
2. Sa politique à côté de `rivalPlace` : pour un légendaire qui fuit, le poids de `nextStop` s'inverse.
3. Ce qu'on affronte dans `mapCharacters` : aujourd'hui des dresseurs, donc un combat sauvage unique y demande sa forme.

L'écran, la marche, le nom au survol, la sauvegarde et le compte du robot suivent sans rien changer.

## Parties d'essai

- `?aventure=1&sauvegarde=rival-balade` : Red à Lavanville, Blue Route 7. Au premier pas vers l'ouest, il passe Safrania
  et attend Route 8.
- `?aventure=1&sauvegarde=team-rocket` : un sbire sur le Pont Pépite, au nord d'Azuria. Une fois le Passe Bateau reçu de
  Léo, au bout de la Route 25, deux autres s'installent Route 5.
- `?aventure=1&sauvegarde=team-rocket-barrage` : quatre sbires barrent la route de Parmanie, à deux étapes de Red.

## Mesures du robot

Kanto entier, graines 1 et 2, trois starters, soit 6 parties avant et 6 après : 6 sur 6 jusqu'à Mewtwo des deux côtés, aucun
lieu fermé à la fin.

| | Sans | Avec |
|---|---|---|
| Combats | 1835 | 1726 |
| Défaites | 51 | 48 |
| Rival en balade | | 134 fois à trois étapes ou moins, 67 sur la route, 32 combats, 4 défaites |

- Six parties ne départagent pas ces écarts : le robot varie de 244 à 378 combats d'une partie à l'autre.
- Le robot n'a jamais croisé le camp de la Cave Taupiqueur, ni atteint ceux des Routes 7 et 18 : barrages et détours ne
  sont couverts que par `villains.test.ts` et la partie `team-rocket-barrage`.
- Johto (3 starters) et Hoenn (Gobou), graine 1 : rapports identiques avant et après.
