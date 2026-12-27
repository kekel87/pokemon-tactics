#!/usr/bin/env node

import { launchDevMode } from "./launch-dev-mode.js";

// Visualiseur de cartes : `pnpm dev:map`. Méthode : `scripts/maps/METHODE.md`.
launchDevMode("VITE_MAP_VIEWER", "VITE_MAP_VIEWER_CONFIG");
