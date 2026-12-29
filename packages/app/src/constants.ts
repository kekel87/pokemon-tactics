export const TILE_SPAWN_ZONE_INACTIVE_COLOR = 0x8888aa;
export const TILE_SPAWN_ZONE_ALPHA = 0.5;
export const TILE_SPAWN_ZONE_INACTIVE_ALPHA = 0.25;
export const TILE_SPAWN_ZONE_OCCUPIED_ALPHA = 0.2;

// Loading overlay timing (plan 097 → 127). Visual styling lives in `styles/loading-overlay.css`.
export const LOADING_TIP_ROTATION_MS_DEFAULT = 3000;
export const LOADING_FADE_OUT_MS = 200;

/** Map editor (plan 344): cells the checker complains about, and those it only points out. */
export const MAP_FAULT_COLOR = 0xff3344;
export const MAP_WARNING_COLOR = 0xffaa33;
/** Light: what is under a faulty cell must still show. */
export const MAP_FAULT_ALPHA = 0.3;
/** Starting zones, while they are painted and while something else is. */
export const MAP_ZONE_ALPHA = 0.7;
export const MAP_ZONE_IDLE_ALPHA = 0.3;
/** The zone being drawn, before the button is released: what it lays, and what it takes away. */
export const MAP_AREA_COLOR = 0x55ccff;
export const MAP_AREA_REMOVE_COLOR = 0xff5566;
export const MAP_AREA_ALPHA = 0.25;
