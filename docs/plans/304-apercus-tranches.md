# Plan 304 : les aperçus tranchés le 23/12

Statut : codé, recette à faire. Branche `apercus-tranches`, partie de `regles-tranchees`. Cartes TACHE-36, 37, 43 et 44.

## Ce que tu verras à l'écran

- Après Demi-Tour, Change Éclair ou Eau Revoir, les cases de lave, d'eau profonde et d'obstacle ne sont plus proposées
  au repli, sauf si ton Pokémon y survit.
- Tout ou Rien affiche « K.O. » quand il tue sa cible, rien sinon. Aucun chiffre.
- Une ruée colore en rouge seulement le Pokémon qu'elle frappe. Les alliés qu'elle traverse restent jaunes.
- Une ruée qui finit dans la lave ou l'eau profonde prévient pendant la visée et à la confirmation, avec « K.O. » sur
  ton Pokémon.

## Choix par défaut

- Le moteur refuse aussi un repli mortel (en ligne, un client modifié ne peut pas l'imposer) : le lanceur reste sur place.
- L'avertissement suit la case d'arrivée. Une chute ou un choc mortel en bout de ruée n'est pas annoncé.
- L'IA ne joue plus une ruée qui la laisse sur une case mortelle, même pour un K.O.
- La consigne s'affiche même si l'aperçu des dégâts est désactivé ; l'étiquette « K.O. » suit ce réglage.

## Vérification

- `forecast-of-landings.integration.test.ts` (prévision égale au résultat joué), `battle-orchestrator.test.ts`,
  `combat-preview-view.test.ts`, `action-scorer.test.ts`.
