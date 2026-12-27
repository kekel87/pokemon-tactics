# Porter les murs et les façades dans le jeu

Essai seulement : rien ici n'est branché au jeu, aucune règle n'est changée.

- **Format de carte** : un champ facultatif `surroundings` sur la carte, quatre bords (`x-min`, `y-min`, `x-max`,
  `y-max`), chacun avec l'identifiant d'un décor de bord. Sans lui, la carte se dessine comme aujourd'hui. Le
  moteur de combat ne le lit pas : la zone jouable reste un rectangle ordinaire, sans numéro de protocole à changer.
- **Façades** : elles tiennent sur une couronne d'une case autour du terrain. Elle doit être du décor et non des
  cases : le rendu l'ajoute autour de la carte, au lieu d'agrandir la carte comme le fait cet essai.
- **Rendu** : `raisedShare` (`decor-stage.ts`) donne la hauteur d'un bord selon l'angle de la caméra. Le bord
  s'enfonce, et un plan de coupe au ras du sol cache ce qui est dessous. À reprendre dans `combat-scene.ts`, avec
  le cadrage qui compte la hauteur du décor.
- **Lumière** : le soleil du jeu est fixe, deux bords sur quatre seraient à l'ombre. Les bords ont leur propre
  lumière, qui suit la caméra. Leur reflet est coupé, sinon un grand sol clair vire au blanc dans une vue.
- **Sol dessiné** (carrelage, tapis) : une couche d'un voxel posée sur le terrain, sous la grille.
- **Mobilier** : des décorations ordinaires, avec leur hauteur et leur emprise dans les règles.
- **Reste à décider** : le choix d'un décor de bord dans l'éditeur, le rendu 2D de secours, le poids sur téléphone
  (non mesuré ici).
