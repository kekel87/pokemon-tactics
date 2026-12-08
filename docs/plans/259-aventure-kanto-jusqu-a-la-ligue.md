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
| Arènes, badges | Élèves puis champion par l'action « Arène » (existant), 3 élèves | Faite par les données, trame ici |
| Rival | Combats aux étapes de la trame, équipe selon le starter (existant) | Ici |
| Team Rocket (Mont Sélénite, Repaire, Tour, Sylphe) | Lieux à étapes : une file de sbires puis le boss, par une action du lieu | Ici |
| CS hors combat (Coupe, Surf, Force, Flash, Vol) | Objets clés qui ouvrent un verrou de la carte, avec le badge du jeu ; aucune capacité à sacrifier | Ici, sauf Flash et Vol |
| Objets clés (Passe Bateau, Scope Sylphe, Pokéflûte, Clé Secrète, Dent d'Or) | Objets clés de la trame, rangés dans le Sac | Ici |
| Ronflex qui bloque la route | Verrou des routes 12 et 16 levé par la Pokéflûte ; Ronflex en sauvage, niveau 30 | Ici |
| Pierres d'évolution, échange | Pierres et Fil de Liaison vendus à Céladopole, donnés depuis le Sac | Faite |
| Ligue, Hall d'Honneur | Les 4 puis le Maître d'affilée, défaite = tout recommencer ; Hall d'Honneur en fin | Ici |
| Légendaires (Artikodin, Électhor, Sulfura, Mewtwo) | Sauvage seul, niveau du jeu, une seule chance par lieu | Ici |
| Mew | Pas dans le jeu de base sans événement | À valider |
| Pokédex vus / capturés | Compteur dans le Sac ; vu = croisé en combat | Plus tard |
| PC de Léo, boîtes | Le PC existe (une boîte) ; plusieurs boîtes quand l'équipe le demandera | Plus tard |
| Centre, Boutique | Existent ; Céladopole vend en plus pierres et Fil de Liaison | Faite |
| Pension | XP passive pendant qu'on joue | Plus tard |
| Dons (Évoli, Lokhlass, fossiles, Kicklee ou Tygnon) | Dons aux lieux du jeu | Plus tard |
| Casino, Coin Rare | Pas de sens en tactique sans mini-jeu | Écarté |
| Échanges en jeu contre PNJ | Échange fixe au lieu du jeu | Plus tard |
| Parc Safari | Rencontres du parc (existant) ; ses règles (cailloux, appâts) écartées | Rencontres seules |
| Repousse, Corde Sortie | Les rencontres sont déjà volontaires, le voyage est libre | Écarté |
| Vélo, Piste Cyclable | Le voyage est sur la carte, sans vitesse | Écarté |
| Dresseurs qui veulent recombattre | Revanche plus forte après la Ligue | Plus tard |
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

## À recetter

Serveur de dev ; `?aventure=1&sauvegarde=<nom>`, puis bouton Aventure.

1. Évolution par pierre : `azuria`, Menu, Sac, Pierre Foudre, Utiliser, Raichu : « Quoi ? Pikachu
   évolue ! », la silhouette qui bat, l'éclair, Raichu ; le Sac n'a plus de Pierre Foudre.
2. Évolution par niveau : un Pokémon qui passe son niveau d'évolution en combat (Roucool niveau 17 de
   `azuria` qui gagne un niveau) : même séquence au retour sur la carte.

## Avancement

- Données : 185 dresseurs et 73 tables de rencontres ajoutés (data-miner, sonnet, vérifiés par script).
- Évolutions : pierres et Fil de Liaison (core, données, Sac, Céladopole), séquence d'évolution.
