# Plan 280 : dégel par le Feu, vol de baie avant la riposte

Statut : codé, recette à faire. Branche `ecarts-de-regles-4`, partie de `ecarts-de-regles-3`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une attaque Feu qui blesse un Pokémon gelé le dégèle, comme dans les jeux. Ébullition et Sable Ardent
  aussi. Elle ne le brûle pas du même coup, et un Clone protège du dégel.
- Picore et Piqûre mangent la baie de la cible avant qu'elle serve : plus de soin de Baie Sitrus ni de riposte de
  Baie Jaboca ou Pommo, même si l'attaque met K.O. Une baie de résistance qui vient de servir n'est plus à voler.
- Tension rend inutile la baie de résistance de l'adversaire : elle réduisait les dégâts sans jamais être mangée.
- L'IA évite de dégeler un adversaire avec une attaque Feu qui ne le met pas K.O.
- L'Herbe Mentale soigne l'Attraction donnée par Joli Sourire, et celle que Nœud Destin renvoie.

## Laissé de côté

- Le dégel du lanceur (Roue de Feu, Feu Sacré, Boutefeu) : le tour d'un Pokémon gelé est sauté avant tout choix.
  Question au tableau.
- Les baies Figuy, Wiki, Mago, Gowav et Papaya sur Champ Brumeux : toutes les signatures de baies à changer pour un cas
  très étroit (`.claude/deferred-findings.md`).

## Vérification

`thaw-and-theft.integration.test.ts` ; `passive-healing.integration.test.ts` ajusté : un lanceur mis K.O. par la riposte
a déjà mangé la baie.

## À tester

1. Laser Glace jusqu'au gel, puis Flammèche sur le Pokémon gelé : il dégèle.
2. Picore sur un porteur de Baie Sitrus autour de la moitié de ses PV : c'est l'attaquant qui se soigne.
