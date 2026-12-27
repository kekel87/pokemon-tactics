#!/usr/bin/env bash
# L'essai d'intérieur et de façades : dessine les modèles, puis sert http://localhost:5295/. Ctrl+C arrête.
set -e
here="$(dirname "$(readlink -f "$0")")"
cd "$here/../.."
./node_modules/.bin/tsx scripts/build-decor-trial.ts > /dev/null
exec node "$here/serveur.mjs"
