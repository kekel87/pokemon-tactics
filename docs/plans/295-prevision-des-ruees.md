# Plan 295 : prévision des ruées

Statut : codé, recette à faire. Branche `previsions-exactes`, partie de `ia-effets-tactiques`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une ruée (Éclair Fou, Vive-Attaque, Roue de Feu…) annonce les dégâts qu'elle fera vraiment quand un champ, une zone ou un
  allié qui aide se trouve au départ ou à l'arrivée. Exemple mesuré : partie d'un Champ Électrifié vers l'extérieur, Éclair Fou
  annonçait 38 à 45 dégâts et en faisait 31. Il en annonce maintenant 29 à 34.
- La chance de critique annoncée suit aussi la case d'arrivée (Lentilscope dans une Zone Magique).
- L'IA lit la même prévision, elle choisit donc mieux ses ruées et la case où elle s'arrête.
- Avec une attaque faible à portée, l'IA renforce un allié avec Coaching plutôt que de finir son tour.
- Elle ne lance plus Grondement ni Vibra Soin quand ils ne feraient rien.

## Comment

- `dashPath` calcule où finit une ruée ; le vrai déplacement et `estimateDamage` l'utilisent tous les deux.
- `strikerOf` place le lanceur à l'arrivée ; ses propres auras (Garde Amie, Don Floral) le suivent.
- La hauteur, le terrain et l'orientation restent lus au départ, comme pour le vrai coup.

## Vérification

- 200 combats par niveau avec Coaching sur chaque Pokémon, tours finis à vide alors qu'un renfort était possible :

| Niveau | Avant | Après |
|---|---|---|
| Facile | 466 | 389 |
| Moyenne | 384 | 182 |
| Difficile | 404 | 1 |

- Duels de 500 combats contre `ia-effets-tactiques` : 239 à 235 (Facile), 234 à 236 (Moyenne), 232 à 230 (Difficile), dans le bruit.
- `forecast-accuracy.integration.test.ts` : champ au départ, champ à l'arrivée, allié à Don Floral près de l'arrivée, Garde Amie
  portée par le lanceur, critique dans une Zone Magique. Tous échouent sur l'ancien code.

## Laissé de côté

- Baie Sitrus mangée entre deux coups : la prévision devrait révéler un objet caché, choix de design.
