# Plan 281 : le jugement de l'IA sur les capacités de statut, testé

Statut : codé, recette à faire. Branche `tests-ia`, partie de `ecarts-de-regles-4`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA ne se sacrifie plus avec Vœu Soin quand elle est en pleine forme, ni pour soigner ni pour ressusciter un allié :
  au-dessus de 80 % de ses PV, elle vaut plus que l'allié rendu à moitié. Menacée de K.O., elle le joue.
- Avec Échange et Imitation, elle vise aussi Coloforce, Force Pure, Turbo, Impudence, Incisif et Annule Garde.
- Elle ne gaspille plus Bâillement, Hypnose ou Cage Éclair sur un Clone ou sous Rune Protect.
- Avec Suc Digestif et Soucigraine, elle vise aussi Coloforce, Garde Mystik, Multiécaille, Solide Roc et les talents qui
  absorbent un type.

## Vérification

`status-move-judgment.test.ts` : pour une trentaine de capacités, une situation où l'IA doit vouloir la jouer et celles où
elle doit s'abstenir. Avant ce lot, `action-scorer.ts` n'avait que 48 % de ses lignes exécutées par les tests.
