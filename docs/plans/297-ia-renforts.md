# Plan 297 : l'IA frappe plutôt que de crier

Statut : codé, recette à faire. Branche `ia-renforts`, partie de `efficacite-unique`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Avec une bonne attaque à portée, l'IA frappe bien plus souvent au lieu de répéter Grondement, Acupression ou Coup d'Main.
- Elle ne lance plus Acupression sur un allié à Contraire, qui y perdrait des crans.
- Elle ne craint plus à tort une ruée ennemie qui ne peut pas l'atteindre, en diagonale ou trop loin.

## Comment

- `boostWithOpening` sert à Grondement, Coaching, Acupression et Coup d'Main : juste au-dessus de la fin de tour, sous une vraie frappe.
- `strikerOf` laisse le lanceur sur sa case quand la cible n'est pas alignée avec lui ou dépasse la portée de la ruée.

## Vérification

- 60 combats par niveau avec Grondement sur chaque Pokémon, Grondement joué alors qu'une attaque aurait fait au moins 10 % des PV :

| Niveau | Avant | Après |
|---|---|---|
| Facile | 619 | 244 |
| Moyenne | 392 | 73 |
| Difficile | 107 | 67 |

- Duels de 500 combats contre `efficacite-unique` : 236 à 237 (Facile), 234 à 237 (Moyenne), 230 à 230
  (Difficile), dans le bruit.
- Tests de Grondement et d'Acupression, du petit renfort près d'un ennemi et de la ruée hors d'atteinte, en échec sur l'ancien code.

## Laissé de côté

- En Moyenne, une attaque faible (moins de 8 % des PV environ) passe encore après Grondement : l'IA peut monter à +6 avant de frapper.
- En Facile, l'IA finit un peu plus de tours alors que Grondement servirait (202 puis 289 sur 60 combats).
