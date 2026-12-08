# Plan 259 : Aventure, Kanto jusqu'à la Ligue

**Statut : in-progress** · Branche `aventure-jouable` · Suite des plans 255 et 258. Mission de nuit du
2026-12-08 (Michaël absent) : finir l'histoire de Kanto jusqu'au Conseil des 4, puis Mewtwo et Mew, en
reprenant ce que les jeux de base proposent. Les choix de design non évidents vont dans « À valider par
Michaël ».

## Ce que tu verras à l'écran

- La carte s'ouvre jusqu'au Plateau Indigo au fil des badges et des objets clés, avec un « ! » sur la
  prochaine étape.
- Les Arènes 3 à 8, l'Océane, le Repaire Rocket, la Tour Pokémon, Sylphe SARL, le Manoir et la Ligue se
  jouent par une action du lieu, comme l'Arène d'Argenta.
- Une pierre ou le Fil de Liaison, donnés depuis le Sac, déclenchent la séquence d'évolution.

## Inventaire : les jeux de base, adaptés au tactique

| Fonction de Rouge Feu | Adaptation proposée | Priorité |
|---|---|---|
| Arènes, badges | Élèves puis champion par l'action « Arène » (existant), 3 élèves | Fait |
| Rival | Combats aux étapes de la trame, équipe selon le starter (existant) | Fait |
| Team Rocket (Mont Sélénite, Repaire, Tour, Sylphe) | Lieux à étapes : une file de sbires puis le boss, par une action du lieu | Fait |
| CS hors combat (Coupe, Surf, Force, Flash, Vol) | Objets clés qui ouvrent un verrou de la carte, avec le badge du jeu ; aucune capacité à sacrifier | Fait, sauf Flash et Vol |
| Objets clés (Passe Bateau, Scope Sylphe, Pokéflûte, Clé Secrète, Dent d'Or) | Objets clés de la trame, rangés dans le Sac | Fait |
| Ronflex qui bloque la route | Verrou des routes 12 et 16 ; la Pokéflûte le réveille au départ de Red, puis il se bat en sauvage, niveau 30 | Fait |
| Pierres d'évolution, échange | Pierres et Fil de Liaison vendus à Céladopole, donnés depuis le Sac | Faite |
| Ligue, Hall d'Honneur | Les 4 puis le Maître d'affilée, défaite = tout recommencer ; Hall d'Honneur en fin | Fait |
| Légendaires (Artikodin, Électhor, Sulfura, Mewtwo) | Sauvage seul, niveau du jeu, une seule chance par lieu | Fait |
| Mew | Pas dans le jeu de base sans événement ; mis au Manoir après la Ligue | Fait, à valider |
| Pokédex vus / capturés | Ligne dans le Sac ; vu = croisé en combat, capturé = possédé un jour (évolutions comprises) | Fait |
| PC de Léo, boîtes | Le PC existe (une boîte) ; plusieurs boîtes quand l'équipe le demandera | Plus tard |
| Centre, Boutique | Existent ; Céladopole vend en plus pierres et Fil de Liaison | Faite |
| Pension | XP passive pendant qu'on joue | Plus tard |
| Dons (Évoli, Lokhlass, fossiles, Kicklee ou Tygnon) | Dons aux lieux du jeu, une fois chacun, au PC si l'équipe est pleine | Fait |
| Casino, Coin Rare | Pas de sens en tactique sans mini-jeu | Écarté |
| Échanges en jeu contre PNJ | Échange fixe au lieu du jeu | Plus tard |
| Parc Safari | Rencontres du parc (existant) ; ses règles (cailloux, appâts) écartées | Rencontres seules |
| Repousse, Corde Sortie | Les rencontres sont déjà volontaires, le voyage est libre | Écarté |
| Vélo, Piste Cyclable | Le voyage est sur la carte, sans vitesse | Écarté |
| Dresseurs qui veulent recombattre | Revanche plus forte après la Ligue, par l'action « Revanche » du lieu | Fait, à valider |
| Objets cachés | Pas d'exploration fine sur la carte du monde | Écarté |

## Trame, dans l'ordre du jeu

1. Azuria → Route 25 : Léo, après ses dresseurs, donne le Passe Bateau.
2. Carmin sur Mer : l'Océane (dresseurs, rival), le Capitaine donne la CS Coupe. Arène de Major Bob
   (l'arbre se coupe). Route 9 et Grotte : la Coupe ouvre la route d'Azuria vers l'est.
3. Lavanville : la Tour Pokémon, fermée par les fantômes sans Scope Sylphe.
4. Céladopole : Arène d'Érika ; Repaire Rocket (sbires, Giovanni) donne le Scope Sylphe.
5. Tour Pokémon : Médiums, rival, M. Fuji libéré donne la Pokéflûte.
6. Ronflex des routes 12 et 16 réveillé à la Pokéflûte ; Parmanie : Arène de Koga ; Parc Safari : la CS
   Surf et la Dent d'Or, échangée contre la CS Force.
7. Safrania : Sylphe SARL (sbires, rival, Giovanni) ; puis l'Arène de Morgane s'ouvre.
8. Surf : routes 19, 20, 21, Îles Écume, Cramois'Île ; le Manoir donne la Clé Secrète, qui ouvre l'Arène
   d'Auguste.
9. Jadielle : l'Arène de Giovanni s'ouvre avec 7 badges.
10. Route 22 (rival), Route 23 (8 badges), Route Victoire (Force), Plateau Indigo : le Conseil des 4 et
    le Maître, puis le Hall d'Honneur.
11. Après le Hall d'Honneur : la Caverne Azurée et Mewtwo.

## À valider par Michaël

1. Le Câble Link s'appelle « Fil de Liaison » dans nos données de référence (nom officiel FR de Légendes
   Arceus) : c'est celui qu'affiche le jeu. Il se vend 2 100 ₽ à Céladopole, comme les pierres, et se
   dépense à l'usage.
2. Évolutions : Nostenfer et Leuphorie (bonheur) au niveau 40 ; Flagadoss au 37 (manquait) ; Évoli
   seulement par pierre (Mentali et Noctali, bonheur plus heure, demanderaient un choix au niveau :
   écartés pour l'instant) ; tous les échanges, avec ou sans objet tenu (Tarpaud, Roigada, Steelix,
   Hyporoi, Cizayox, Porygon2 compris), passent par le Fil de Liaison ; pas de Joliflor (Pierre Soleil
   absente de Kanto).
3. Séquence d'évolution : le sprite de combat au repos, agrandi ×4, sur fond bleu nuit ; sa silhouette
   blanche à halo bleu bat avec celle de la nouvelle forme de plus en plus vite (environ 2 s), un éclair
   blanc, la nouvelle forme en couleurs, puis « Félicitations ! ». Pas de bouton pour annuler l'évolution
   ni de musique dédiée.
4. CS : des objets clés qui ouvrent un verrou de la carte, chacun avec le badge du jeu (Coupe : Cascade ;
   Surf : Âme ; Force : Prisme). Aucun Pokémon ne doit apprendre la capacité. Flash (Grotte) et Vol sont
   écartés : la Grotte se traverse sans lumière, le voyage est déjà libre.
5. Safrania n'est pas fermée par les gardes (pas de Thé) : sans souterrains sur la carte, elle est le seul
   passage entre Céladopole et Lavanville. Sylphe SARL s'ouvre avec la Pokéflûte, l'Arène de Morgane une
   fois Sylphe libérée.
6. Bâtiments (Océane, Repaire, Tour, Sylphe, Manoir) : 3 à 5 dresseurs choisis par bâtiment, pas tous les
   étages ; une défaite fait recommencer le bâtiment depuis le dernier dresseur debout.
7. Ligue : défaite = retour au Centre et tout recommencer, comme le jeu.
8. Mew : proposé au Manoir Pokémon après le Hall d'Honneur (les journaux du Manoir parlent de lui),
   niveau 30, une seule chance.
9. Les noms FR des classes de dresseurs ajoutées (Oiseleur, Canon, Karatéka, Cogneur, Médium, Psy, Joueur,
   Pokémaniaque, Dompteur, Topdresseur, Motard…) viennent de mémoire : à relire.
10. Dresseurs retirés pour tenir à 3 par étape (31 de route, les élèves d'Arène au-delà de 3) et doubles
    combats (Jumelles, Couples) écartés.

11. Safrania reste traversable, mais les routes 7 et 8 vers elle demandent la Coupe et le Badge Cascade :
    elles tiennent lieu du souterrain, que la carte n'a pas. L'entrée de la Cave Taupiqueur sur la Route 2
    demande aussi la Coupe (sinon elle contourne tout Kanto par la Route 11).
12. Sprites de grille : les champions et le Conseil sans sprite à eux empruntent celui d'un personnage
    proche (Koga, Peter : Gamin ; Auguste, Aldo : Montagnard ; Olga, Agatha : Fillette ; Morgane et Érika
    ont le leur). Les bustes de dialogue, eux, sont les vrais (Showdown, Rouge Feu). À faire par
    `/dresseur` si tu veux les vrais sur la grille.
13. Le buste du Capitaine de l'Océane est celui du Marin (Showdown n'a pas de capitaine).
14. Hyper Ball (1 200 ₽) vendue de Céladopole au Plateau Indigo ; Master Ball donnée par le président de
    Sylphe SARL, jamais vendue.
15. Les répliques des champions et du Conseil sont réécrites à partir du ton du jeu, pas recopiées.
16. Le Parc Safari se fouille en une action : CS Surf, Dent d'Or et CS Force d'un coup.
17. Dons : Évoli niveau 25 (Céladopole), Kicklee ou Tygnon et Lokhlass niveau 25 (Safrania, après
    Sylphe), un fossile au choix (Amonita ou Kabuto) et Ptéra niveau 5 (Cramois'Île). Les fossiles se
    choisissent au laboratoire, pas au Mont Sélénite, et sans objet fossile dans le Sac.
18. Refontes proposées par la revue de la branche (réutilisation, simplification, efficacité, altitude),
    trop larges pour ce lot ; aucune n'est faite. Par ordre d'intérêt :
    - **Chargement à la demande** : les écrans Aventure et Carte importés dynamiquement, comme l'atelier
      des capacités, et ce que le combat lit de l'Aventure sorti dans un petit module sans les
      dresseurs. Environ 40 à 50 Ko gzippés de moins au démarrage pour tous les joueurs. Touche au
      démarrage et au gestionnaire d'écrans.
    - **Une session de combat** : un objet posé sur `CombatSetup` (sortie, musique de victoire,
      récompenses, replay, reprise, profil d'IA, placement) que l'Aventure et le Stade fournissent, au
      lieu des quatorze `if (adventure)` de `combat-screen.ts`.
    - **Un seul passage des pertes de PV dans le core** (`applyHpLoss`), qui porte la règle des coups
      du dresseur, au lieu de trois formulations (`trainerDamage`, `estimateDamage`, `readNaiveDamage`)
      et d'une quinzaine de tests `isTrainer`.
    - **Le rôle d'un dresseur en donnée** : `characterId`, `tutorial`, `tier: "major"` portés par
      chaque dresseur, au lieu de préfixes d'id (`leader-`, `rival-`) et de listes de genres.
    - **Les verrous de la carte en donnée de la carte** : étendre `WorldMapUnlock` (Coupe, Surf, Force,
      Pokéflûte, badges) sur les liaisons, au lieu de la table `EDGE_LOCKS` à côté.
    - **Les actions des lieux en une table** (Léo, Safari, maison, labo, stock des boutiques, verrous
      d'Arène), comme le sont déjà les lieux à étapes, les dons et les légendaires.
    - **Un descripteur par Pokémon engagé** (niveau, capacités, nature, PV, rôle) sur `TeamSelection`,
      au lieu des sept tables parallèles du contexte de combat.
    - **L'usage d'un objet en donnée** (`usage: { in, target }`), au lieu de quatre `switch` sur
      `effect.kind` (core, orchestrateur, panneaux, texte).
19. Peaufinage visuel (mesuré en 568 × 320, 1280 × 800 et 2560 × 1440, rien ne déborde) :
    - le Pokédex n'a pas d'icône dans le Sac (aucune dans PokeAPI) ; sa ligne garde la place, alignée.
      À dessiner, ou à prendre sur un autre objet (Holo-Lanceur) ;
    - en 2560 px, l'en-tête et la légende de la carte restent petits, les panneaux sont à l'échelle de
      l'écran : un cran de `--wm-scale` de plus au-delà de 1920 px est à essayer à l'œil ;
    - les nombres du script suivent la langue (« 15 000 ₽ ») ; les CS partagent une seule icône.
20. Revanches : après le Hall d'Honneur, chaque dresseur de route déjà battu propose « Revanche » sur son
    lieu, sans limite. Ses Pokémon gagnent 25 niveaux, au moins 40 ; chaque victoire paie sa récompense
    d'origine. Les dresseurs des Arènes, des lieux à étapes et le rival ne reviennent pas.
21. Relecture de correction (/relire-code, main..HEAD) : 5 majeurs, 3 corrigés (portrait d'un dresseur en
    combat, Croc Fatal / Effort / Tout ou Rien sans effet sur un dresseur, boutons des panneaux sans
    `data-testid`), effets d'objet passés en objet constant. Laissés à ton arbitrage :
    - les types des étapes et des lignes de bilan de l'app (`OutcomeLine`) restent en chaînes littérales,
      comme 12 autres cas de `main` : les passer en objets constants ?
    - les fonctions d'aide des tests (`buildTrainerTarget`, `saveWith`…) assemblent déjà les mocks de
      `testing/` : la revue les lit comme des mocks en ligne. Défaut : les garder ;
    - mineurs écartés : la chute d'un dresseur (il n'a pas de capacité de ruée, aucun chemin n'y mène),
      `incapacitated` peut-être mort dans `BattleEngine` (à trancher avec un vrai combat), types et
      fonctions mêlés dans `adventure-item.ts`.

## À recetter

Serveur de dev ; `?aventure=1&sauvegarde=<nom>`, puis bouton Aventure.

1. Évolution par pierre : `azuria`, Menu, Sac, Pierre Foudre, Utiliser, Raichu : « Quoi ? Pikachu
   évolue ! », la silhouette qui bat, l'éclair, Raichu ; le Sac n'a plus de Pierre Foudre.
2. Évolution par niveau : un Pokémon qui passe son niveau d'évolution en combat (Roucool niveau 17 de
   `azuria` qui gagne un niveau) : même séquence au retour sur la carte.
3. Céladopole vend pierres, Fil de Liaison et Hyper Ball : `celadopole`, Tab, Boutique.
4. Océane : `carmin`, Tab : « Arène » répond par l'arbre ; « Monter à bord de l'Océane » : dresseurs un à
   un, le rival, puis le Capitaine donne la CS Coupe ; l'Arène de Major Bob s'ouvre.
5. Repaire Rocket : `celadopole`, Tab, « Repaire Rocket » : sbires, Giovanni, Scope Sylphe ; la Tour
   Pokémon s'ouvre à Lavanville.
6. Ronflex : `celadopole` après la Tour (ou `parmanie` sans ses drapeaux), partir de Céladopole vers la
   Route 16 : la flûte, le combat contre Ronflex, la route ouverte quelle que soit l'issue.
7. Sylphe SARL : `parmanie`, aller à Safrania : sbires, rival, Giovanni, Master Ball ; Arène de Morgane.
8. Manoir et Clé Secrète : `cramois-ile`, « Explorer le Manoir », puis l'Arène d'Auguste.
9. Ligue : `ligue`, Tab, « Ligue Pokémon » : Olga, Aldo, Agatha, Peter, Blue ; perdre un combat fait tout
   recommencer ; gagner le dernier : Prof. Chen, Hall d'Honneur.
10. Après la Ligue : `apres-ligue`, aller à la Caverne Azurée : Mewtwo niveau 70, une seule chance ;
    Mew au Manoir Pokémon. Les trois oiseaux : Îles Écume, Centrale, Route Victoire.
11. Carte : sur chaque sauvegarde, le « ! » est sur la prochaine étape et les lieux derrière un verrou sont
    gris ; cliquer dessus dit pourquoi (arbre, mer, rochers, Ronflex, garde).
12. Dons : `celadopole`, « Manoir Céladon » : Évoli rejoint l'équipe (au PC si elle est pleine). `cramois-ile`,
    Cramois'Île, « Laboratoire Pokémon » : deux cartes, Amonita ou Kabuto ; puis « Vieil Ambre ».
13. Pokédex : n'importe quelle sauvegarde, Sac : « Pokédex : N vus, M capturés sur 151 » ; un combat
    sauvage contre une espèce nouvelle augmente « vus », une capture ou une évolution « capturés ».
14. Revanches : `apres-ligue`, aller sur la Route 24, menu du lieu : « Revanche : <dresseur> », combat
    contre des Pokémon de niveau 40 et plus, la récompense est payée à chaque victoire.

## Avancement

- Données : 185 dresseurs et 73 tables de rencontres ajoutés (data-miner, sonnet, vérifiés par script).
- Évolutions : pierres et Fil de Liaison (core, données, Sac, Céladopole), séquence d'évolution.
- Bustes (28) et icônes (20) ajoutés (asset-manager, sonnet).
- Trame : lieux à étapes, verrous de la carte, Arènes 3 à 8 et leurs conditions, Léo, Parc Safari,
  Ronflex, légendaires, Ligue et Hall d'Honneur ; sauvegardes de test `carmin` à `apres-ligue`. Vu au
  navigateur : menus des lieux sur 4 sauvegardes, verrou de l'Arène de Carmin, premier combat de
  l'Océane. Pas encore vu : une file entière jusqu'à sa récompense, la Ligue jusqu'au Hall d'Honneur.
- Hyper Ball et Master Ball.
- Revue de branche (réutilisation, simplification, code mort) puis relecture de correction : corrigés
  au fil de commits WIP. Peaufinage visuel : mesures en 568, 1280 et 2560 px, icônes du Sac, nombres
  selon la langue, teintes en jetons. Revanches des dresseurs de route après la Ligue.
