# Plan 291 : l'IA ne lance plus un statut qui ne peut pas prendre

Statut : codé, recette à faire. Branche `precision-des-statuts`, partie de `couts-en-pv`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA ne lance plus Feu Follet sur un Pokémon déjà brûlé ou paralysé, ni Onde Folie sur un Pokémon déjà confus.
- En Moyenne et en Difficile, elle ne le lance plus non plus sur un type immunisé (Feu, Acier contre Toxik, Plante contre
  Vampigraine). Facile fait encore cette erreur, exprès.
- Difficile connaît les talents qui bloquent un statut, comme Insomnia ; Moyenne seulement après les avoir vus agir.
- À choisir entre Hypnose et Spore, elle préfère Spore, qui ne rate pas. Les 10 % de brûlure de Lance-Flammes ne pèsent plus
  autant qu'une brûlure certaine.

## Comment

- `BattleEngine.canReceiveStatus` répond à la même question que `handleStatus`, sans rien poser.
- `effectOdds` lit la chance d'un effet secondaire, Sérénité et Sans Limite compris ; elle se multiplie à la chance de toucher.

## Vérification

- Capacités de statut lancées pour rien, 400 combats au hasard par niveau : Difficile 37 sur 54 avant, 0 sur 12 après ; Moyenne
  125 sur 282, puis 7 sur 166 ; Facile 190 sur 572, puis 23 sur 409.
- Duels contre l'ancienne IA, 500 combats par niveau : Difficile 230 victoires à 232, Moyenne 233 à 241. Pas de gain de force.
- `can-receive-status.integration.test.ts` compare la réponse du moteur au vrai coup dans 14 situations.

## Laissé de côté

- Carapace Mue, qui bloque les statuts de capture, n'est pas lue par l'IA.
- Difficile joue très peu de statuts (12 en 400 combats) : leur poids est un réglage, pas un défaut.
