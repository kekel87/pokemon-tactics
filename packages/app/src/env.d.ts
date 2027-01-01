/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SANDBOX?: string;
  readonly VITE_SANDBOX_CONFIG?: string;
  readonly VITE_ATELIER?: string;
  readonly VITE_ATELIER_CONFIG?: string;
  readonly VITE_MAP_VIEWER?: string;
  readonly VITE_E2E?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __APP_VERSION__: string;
/** Content hash of `sprites-base.bin`, read from the sprite manifest at build time. */
declare const __SPRITE_BASE_HASH__: string;

/** Les modèles des cartes, un paquet par carte ; vide hors du build (`prop-packs-plugin.ts`). */
declare const __PROP_PACKS__: import("@pokemon-tactic/render-babylon").PropPackList;
