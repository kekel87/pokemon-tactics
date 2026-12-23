# Plan 291 : l'IA ne lance plus un statut qui ne peut pas prendre

Statut : codé, recette à faire. Branche `precision-des-statuts`, partie de `couts-en-pv`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA ne lance plus Feu Follet sur un Pokémon déjà brûlé ou paralysé, ni Onde Folie sur un Pokémon déjà confus.
- En Moyenne et en Difficile, elle ne le lance plus non plus sur un type immunisé (Feu, Acier contre Toxik, Plante contre
  Vampigraine). Facile fait encore cette erreur, exprès.
- Difficile connaît les talents qui bloquent un statut, comme Insomnia ; Moyenne seulement après les avoir vus agir.
- Pas de poudre (Spore, Poudre Dodo) sur un type Plante, ni de Rugissement ou Groz'Yeux sur un Pokémon protégé par Corps Sain,
  Brume ou un Clone.
- À choisir entre Hypnose et Spore, elle préfère Spore, qui ne rate pas. Les 10 % de brûlure de Lance-Flammes ne pèsent plus
  autant qu'une brûlure certaine.

## Comment

- `BattleEngine.canReceiveStatus` répond à la même question que `handleStatus`, sans rien poser.
- `canLowerStat` fait de même pour les baisses de stat. L'IA leur passe la cible telle qu'elle la connaît (`asKnown`) : un objet
  ou un talent pas encore révélé en est retiré.
- `effectOdds` lit, cible par cible, la chance d'un effet secondaire, condition, Sérénité, Sans Limite et Écran Poudre compris ; elle se multiplie à la chance de toucher.

## Vérification

- Capacités de statut lancées pour rien, 400 combats au hasard par niveau : Difficile 37 sur 54 avant, 0 sur 12 après ; Moyenne
  125 sur 282, puis 6 sur 169 ; Facile 190 sur 572, puis 23 sur 403.
- Duels contre l'ancienne IA, 500 combats par niveau : Difficile 229 victoires à 233, Moyenne 233 à 241. Pas de gain de force.
- `can-receive-status.integration.test.ts` compare la réponse du moteur au vrai coup dans 24 situations.

## Laissé de côté

- Bâillement ignore Brise Moule dans le moteur, l'IA croit l'inverse : aucun Pokémon n'a les deux.
- Crocs Feu et ses pareils : seule la peur est notée, pas la brûlure.
- Poudre Dodo a deux fois 75 % de chance (toucher, puis endormir) : question au tableau.
- Difficile joue très peu de statuts (12 en 400 combats) : leur poids est un réglage, pas un défaut.
