# Plan 295 : prévision des ruées

Statut : codé, recette à faire. Branche `previsions-exactes`, partie de `ia-effets-tactiques`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une ruée (Éclair Fou, Vive-Attaque, Roue de Feu…) annonce les dégâts qu'elle fera vraiment quand un champ, une zone ou un
  allié qui aide se trouve au départ ou à l'arrivée. Exemple mesuré : partie d'un Champ Électrifié vers l'extérieur, Éclair Fou
  annonçait 38 à 45 dégâts et en faisait 31. Il en annonce maintenant 29 à 34.
- L'IA lit la même prévision, elle choisit donc mieux ses ruées.

## Comment

- `dashPath` calcule où finit une ruée ; le vrai déplacement et `estimateDamage` l'utilisent tous les deux.
- La hauteur, le terrain et l'orientation restent lus au départ, comme pour le vrai coup.

## Vérification

- `forecast-accuracy.integration.test.ts` : champ au départ, champ à l'arrivée, allié à Don Floral près de l'arrivée.
  Les trois échouent sur l'ancien code.

## Laissé de côté

- Baie Sitrus mangée entre deux coups : la prévision devrait révéler un objet caché, choix de design.
