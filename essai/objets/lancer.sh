#!/usr/bin/env bash
# Le visualiseur des objets voxel : dessine les modèles, puis sert http://localhost:5296/. Ctrl+C arrête.
set -e
here="$(dirname "$(readlink -f "$0")")"
cd "$here/../.."
./node_modules/.bin/tsx scripts/build-voxel-lot.ts > /dev/null
exec node "$here/serveur.mjs"
