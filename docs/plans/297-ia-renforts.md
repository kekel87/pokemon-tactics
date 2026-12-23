# Plan 297 : l'IA frappe plutôt que de crier

Statut : codé, recette à faire. Branche `ia-renforts`, partie de `efficacite-unique`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Avec une bonne attaque à portée, l'IA frappe au lieu de lancer Grondement encore et encore.
- Elle ne lance plus Acupression sur un allié à Contraire, qui y perdrait des crans.
- Elle ne craint plus à tort une ruée ennemie qui ne peut pas l'atteindre en diagonale.

## Comment

- `boostWithOpening` sert à Grondement et à Coaching : juste au-dessus de la fin de tour, sous une vraie frappe.
- `strikerOf` laisse le lanceur sur sa case quand la cible n'est pas alignée avec lui.

## Vérification

- 60 combats par niveau avec Grondement sur chaque Pokémon, Grondement joué alors qu'une attaque aurait fait au moins 10 % des PV :

| Niveau | Avant | Après |
|---|---|---|
| Moyenne | 392 | 73 |
| Difficile | 107 | 67 |

- Duels de 500 combats contre `efficacite-unique` : 237 à 237, 235 à 235, 230 à 230.
- Trois tests, en échec sur l'ancien code.
