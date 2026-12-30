---
paths:
  - "e2e/**"
---

# Règles e2e — Playwright (recette visuelle automatisée)

Spec testée = le cahier de recette (graphe de mémoire, entités `recette`). Principe (plan 127) : automatiser le **sens**, pas les
**pixels**. Du moins cher au plus coûteux : unit `view-core` → DOM → scene-graph → golden.

## Déterminisme (RÈGLE DURE)

- Le hasard vient **du seed du moteur** : config sandbox `seed` → `createPrng(seed)` injecté
  (`BattleEngine` dérive son PRNG du seed). Un test = **un seed fixe**.
- **JAMAIS** d'override de `Math.random` côté navigateur (`addInitScript` qui remplace
  `Math.random`) — faille de sécurité classique + inutile ici. Banni.
- Le hook de debug (scène) est **strippé du build prod** (`import.meta.env.VITE_E2E`,
  dead-code-elimination) et la surface exposée est `Object.freeze` (lecture seule).

## Page Objects via fixtures (pas de `new` dans les tests)

- POM = classes encapsulant les interactions ; **instanciées dans des fixtures** `test.extend`,
  pas avec `beforeEach`. Composables (une fixture peut dépendre d'une autre).
- Sélecteurs DOM : ordre de priorité **officiel Playwright** — `getByRole` (boutons, headings,
  `progressbar`, `listitem`…) > `getByText` / `getByLabel` / `getByPlaceholder` (texte user-facing)
  > **`getByTestId`** (fallback résilient quand aucun rôle/texte ne convient : lignes de données,
  divs cliquables). **Jamais de classe CSS** (`.bc-move-item`, `.battle-ui > div:nth-child(2)`) —
  couplée au DOM/au style, donc fragile.
- **`data-testid`** : kebab-case, ajouté à la source via le helper `el(tag, className, testId)`
  (ui-dom + screens) ou `node.dataset.testid = "…"`. Le testid est un **contrat de test** stable,
  indépendant du libellé i18n et du `text-transform` CSS (⚠️ un titre affiché en MAJUSCULES via CSS
  a un `textContent` non transformé → `getByText` exact casse ; préférer un testid).
- Scène 3D : interroger via `page.evaluate` sur le handle exposé (`__ptE2e__` : `isReady`,
  `clickTile`, `hoverTile`, `meshNames`/`countByName`/`meshInfo`), **extraire des primitives
  sérialisables** (les objets Babylon ne le sont pas).
- Mesh épinglé à un coin d'ÉCRAN (boussole, glyphe de rotation) : sa position monde est recalculée
  depuis la caméra à chaque frame → passer par `meshScreenBox(name)` (projection, CSS px) pour le
  situer, et par une vraie pression `page.mouse` pour l'actionner (`clickTile` ne joue que les tiles).

## Vitesse

- **L'app est servie en BUILD** : le serveur de dev transforme le graphe de modules à chaque navigation, pour
  tous les workers. `PT_E2E_DEV=1` le rend, pour DÉBOGUER seulement.
- 🔴 **`reuseExistingServer: Boolean(process.env.PT_E2E_DEV)`** : réutiliser un `vite preview` debout sauterait
  le build et testerait un bundle périmé.
- **Booter par config sandbox**, pas par clics de menu : entrer droit dans l'état voulu via
  `pnpm dev:sandbox`-équivalent / URL + JSON seedé. Amortit le boot.
- **Grouper par `projects`** : `smoke` (gate rapide) → `combat` → `visual`. Lancer `smoke`
  d'abord en CI.
- **Worker-scoped fixtures** pour le setup **immuable** coûteux (assets) ; **test-scoped** pour
  tout état mutable (scène, combat) → isolation préservée. Jamais muter un fixture worker partagé.
- Port unique par worktree : `fullyParallel` OK (Vite gère N connexions, app stateless) ; sinon
  série.

## Ressources machine (RÈGLE DURE)

L'humain **travaille et joue sur cette machine pendant que la suite tourne** : une suite qui prend tous les
cœurs lui coûte sa session.

- **Toujours `pnpm test:e2e:affected`**, jamais `pnpm test:e2e` en cours de chantier : le niveau se décide
  depuis le diff (`scripts/e2e-affected.ts`).
- 🔴 **Toujours `--since-main` en appel manuel** : sans lui le sélecteur se cadre sur le dernier commit, et le
  commit WIP vide le diff. Lire l'avertissement du script quand la base n'élargit rien.
- Le plafond noyau est posé par `scripts/with-cpu-cap.sh`, le nombre de workers par `playwright.config.ts`
  (`PT_E2E_WORKERS`). **`PT_FULL_SPEED=1` débride** : seulement si personne n'utilise la machine, et annoncé.
- Un run long s'annonce et se lance en tâche de fond, pour l'arrêter (`TaskStop`) dès que l'humain réclame sa
  machine. `test:e2e:ui` n'est pas bridé : c'est l'humain qui le pilote.

## Après avoir INTERROMPU une suite

- 🔴 **Tuer un run Playwright avec `SIGINT`, pas `SIGTERM`** : le runner ne gère que SIGINT, et sur SIGTERM le
  `webServer` détaché survit. Sous `PT_E2E_DEV=1`, le run suivant réutilise ce serveur mourant.
- **Signature** : tous les tests échouent vite en `net::ERR_CONNECTION_REFUSED`, smoke de boot compris. Ce n'est
  pas une régression du code.
- **Avant de relancer** : vérifier que le port e2e (port dev +1000, `6173` par défaut) est libre
  (`ss -ltnp | grep 6173`). Ne tuer que ses propres process.
- Rediriger la sortie vers un fichier (`> run.log 2>&1`) : un `| tail` perd tout si le run est tué.

## Binaire Playwright manquant (piège vécu — 2026-09-02)

Le projet `visual` tourne sur **`chrome-headless-shell`**, une variante distincte du Chromium que
les autres projets utilisent. Une mise à jour de Playwright peut la laisser absente du cache : les
519 autres tests passent, et **les 5 du projet `visual` échouent en bloc** sur
`Executable doesn't exist at ~/.cache/ms-playwright/chromium_headless_shell-<n>/…`.

- **Signature à reconnaître** : *tous* les tests d'un **seul projet** tombent, avec un message de
  lancement de navigateur — jamais une différence de capture.
- **Remède** : `pnpm exec playwright install chromium-headless-shell` (~115 Mo dans le cache
  utilisateur, aucune installation globale). Puis rejouer **le seul projet** :
  `npx playwright test --project=visual`, pas les 524.
- 🔴 **Ne JAMAIS répondre par `--update-snapshots`.** Le réflexe est tentant quand des tests visuels
  échouent en masse ; ici il aurait réécrit cinq références saines sur la foi d'un faux positif, et
  la prochaine vraie régression visuelle serait passée inaperçue. Un échec de capture montre une
  **différence d'image** ; celui-ci montre un binaire absent — deux choses sans rapport.

## Attente (anti-flaky)

- **Bannir `page.waitForTimeout(ms)`**.
- Boot : `page.waitForFunction(() => window.<flag>SceneReady === true)`.
- Assertion qui converge (anim en cours) : `expect.poll(() => page.evaluate(…), { timeout, intervals })`.
- **Une attente qui converge trop vite est aussi suspecte qu'un timeout** (décision #861) : tout hook global de
  readiness se désinstalle (gardé par identité) à la destruction de la scène, sinon `isReady()` répond pour une
  scène détruite.

## Scene-graph (préféré au pixel)

- Hook exposé **sous `import.meta.env.VITE_E2E`** : `Object.freeze({ getMesh, isSettled, … })`.
- Asserter l'**intention** : position monde == centre de la tile, `renderingGroupId` (occlusion),
  `isVisible`/`isEnabled`, couleur matériau — **pas** des pixels.
- Attendre « scène stabilisée » (signal idle) avant d'asserter.

## Screenshots (`toHaveScreenshot`) — minimal

- Réservé au **vrai visuel** (couleur d'overlay, z-fighting) que le scene-graph ne capture pas.
  La logique → scene-graph/unit, **jamais** screenshot.
- `animations: 'disabled'`, `maxDiffPixelRatio` réglé, **`clip`** une région (pas la scène
  entière), `mask` les zones dynamiques. Baselines générées sur l'OS CI (Linux).
- **Plafond ~8 screenshots** sur tout le projet. 1 par scénario visuel distinct, pas 1 par test.
- Régénérer **intentionnellement** (`--update-snapshots`) après un changement visuel voulu.

## Où tourne le harness

- **Deux endroits, deux rôles** (décision #924) :
  - **En local, bloquant et rapide** : `/ci-gate fast` joue le **tour des écrans** en parallèle des
    vérifications statiques ; `/ci-gate full` joue `e2e:affected`.
  - **Sur GitHub, asynchrone et complet** : `.github/workflows/e2e.yml`, la suite complète en tranches. Verdict
    par `/e2e-status`.
- La CI sert un build : un runner ne tient pas à la fois le rendu logiciel (SwiftShader) et le serveur de dev.
  Mesa llvmpipe n'obtient aucun contexte WebGL : ne pas rouvrir sans mesure.
- `retries: process.env.CI ? 2 : 0` : **en local 0 retry**, un test qui passe au second essai est instable, on
  corrige la cause. La CI rejoue 2 fois (gigue d'un runner partagé), ce qui masque des instables.
- **Rasteriseur** : `PT_GL` arbitre (`playwright.config.ts`, `rasterizerArgs`). 🔴 Une liste d'arguments vide ou
  `--disable-gpu` retombe en silence sur SwiftShader : sonder avec `scripts/webgl-probe.ts` avant de conclure.
- Artefacts en échec : `trace: 'on-first-retry'`, `video`/`screenshot` `on-failure`.

## Anti-patterns bannis

`waitForTimeout` fixe · sélecteurs CSS fragiles · tests interdépendants/ordre · `toHaveScreenshot`
comme assertion fonctionnelle · fixture worker mutée · `retries` > 2 · hook debug en prod ·
override `Math.random`.
