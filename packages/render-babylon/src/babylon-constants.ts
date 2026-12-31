/**
 * Babylon renderer constants (Phase 5 / plan 126). The world-space sizes, camera/
 * iso math, sprite timings and HUD layout that are engine-agnostic now live once in
 * `@pokemon-tactic/view-core` (plan 126 lot E) and are re-exported here under
 * their `BABYLON_`-prefixed names so existing import sites stay unchanged. Only the
 * genuinely Babylon-specific values — transparent `alphaIndex` ordering, rendering
 * groups, the `{r,g,b}` clear colour, foot-depth biases, silhouette + debug colours
 * — are declared locally below.
 */
export {
  ATTACK_ANIMATION_MAX_MS as BABYLON_ATTACK_ANIMATION_MAX_MS,
  AURA_RING_PULSE_MIN_ALPHA as BABYLON_AURA_RING_PULSE_MIN_ALPHA,
  AURA_RING_PULSE_PERIOD_MS as BABYLON_AURA_RING_PULSE_PERIOD_MS,
  AURA_RING_STACK_PITCH as BABYLON_AURA_RING_STACK_PITCH,
  AZIMUTH_LERP_EPSILON as BABYLON_AZIMUTH_LERP_EPSILON,
  AZIMUTH_STEP as BABYLON_AZIMUTH_STEP,
  CAMERA_AZIMUTH as BABYLON_CAMERA_AZIMUTH,
  CAMERA_DISTANCE as BABYLON_CAMERA_DISTANCE,
  CAMERA_PAN_EPSILON as BABYLON_CAMERA_PAN_EPSILON,
  CAMERA_PAN_LERP as BABYLON_CAMERA_PAN_LERP,
  CHAMP_PILL_HEIGHT as BABYLON_CHAMP_PILL_HEIGHT,
  CHAMP_PILL_LIFT as BABYLON_CHAMP_PILL_LIFT,
  CONFUSION_WOBBLE_ANGLE as BABYLON_CONFUSION_WOBBLE_ANGLE,
  CONFUSION_WOBBLE_PERIOD_MS as BABYLON_CONFUSION_WOBBLE_PERIOD_MS,
  DAMAGE_FLASH_DIM as BABYLON_DAMAGE_FLASH_DIM_EMISSIVE,
  DEFAULT_FRAME_DURATION_MS as BABYLON_DEFAULT_FRAME_DURATION_MS,
  DIMETRIC_ELEVATION as BABYLON_DIMETRIC_ELEVATION,
  DIRECTION_ARROW_ACTIVE_EMISSIVE as BABYLON_DIRECTION_ARROW_ACTIVE_EMISSIVE,
  DIRECTION_ARROW_TILE_FRACTION as BABYLON_DIRECTION_ARROW_TILE_FRACTION,
  DIRECTION_ARROW_Y_OFFSET as BABYLON_DIRECTION_ARROW_Y_OFFSET,
  DIRECTIONAL_LIGHT_INTENSITY as BABYLON_DIRECTIONAL_LIGHT_INTENSITY,
  FIELD_TERRAIN_FILL_ALPHA as BABYLON_FIELD_TERRAIN_FILL_ALPHA,
  FIELD_TERRAIN_OUTLINE_WIDTH as BABYLON_FIELD_TERRAIN_OUTLINE_WIDTH,
  FLOATING_TEXT_HEIGHT as BABYLON_FLOATING_TEXT_HEIGHT,
  FLOATING_TEXT_LIFT as BABYLON_FLOATING_TEXT_LIFT,
  FLOATING_TEXT_RISE as BABYLON_FLOATING_TEXT_RISE,
  FLOATING_TEXT_SECONDARY_LIFT as BABYLON_FLOATING_TEXT_SECONDARY_LIFT,
  FLOATING_TEXT_SECONDARY_SCALE as BABYLON_FLOATING_TEXT_SECONDARY_SCALE,
  HEMI_LIGHT_INTENSITY as BABYLON_HEMI_LIGHT_INTENSITY,
  HOVER_CURSOR_GAP as BABYLON_HOVER_CURSOR_GAP,
  HP_BAR_HEIGHT as BABYLON_HP_BAR_HEIGHT,
  HP_BAR_WIDTH as BABYLON_HP_BAR_WIDTH,
  HUD_ANCHOR_MARGIN_PX as BABYLON_HUD_ANCHOR_MARGIN_PX,
  HUD_AURA_FIRST_GAP as BABYLON_HUD_AURA_FIRST_GAP,
  HUD_AURA_ICON_SIZE as BABYLON_HUD_AURA_ICON_SIZE,
  HUD_AURA_SLOT_OFFSET as BABYLON_HUD_AURA_SLOT_OFFSET,
  HUD_DAMAGE_TEXT_GAP as BABYLON_HUD_DAMAGE_TEXT_GAP,
  HUD_DAMAGE_TEXT_HEIGHT as BABYLON_HUD_DAMAGE_TEXT_HEIGHT,
  HUD_STATUS_GAP as BABYLON_HUD_STATUS_GAP,
  HUD_STATUS_ICON_SIZE as BABYLON_HUD_STATUS_ICON_SIZE,
  HUD_TEXT_FONT_PX as BABYLON_HUD_TEXT_FONT_PX,
  HUD_TEXT_PADDING_PX as BABYLON_HUD_TEXT_PADDING_PX,
  JUMP_VERTICAL_LEAD as BABYLON_JUMP_VERTICAL_LEAD,
  KNOCKBACK_SHAKE_AMPLITUDE as BABYLON_KNOCKBACK_SHAKE_AMPLITUDE,
  KNOCKBACK_SHAKE_CYCLES as BABYLON_KNOCKBACK_SHAKE_CYCLES,
  KNOCKBACK_SHAKE_DURATION_MS as BABYLON_KNOCKBACK_SHAKE_DURATION_MS,
  LIQUID_DEPTH_RATIO as BABYLON_LIQUID_DEPTH_RATIO,
  LIQUID_SURFACE_RATIO as BABYLON_LIQUID_SURFACE_RATIO,
  PMD_DEFAULT_FRAME_TICKS as BABYLON_PMD_DEFAULT_FRAME_TICKS,
  PMD_TICK_DURATION_MS as BABYLON_PMD_TICK_DURATION_MS,
  PREVIEW_FLASH_DIM as BABYLON_PREVIEW_FLASH_DIM_EMISSIVE,
  PREVIEW_FLASH_PERIOD_MS as BABYLON_PREVIEW_FLASH_PERIOD_MS,
  PULSE_PERIOD_MS as BABYLON_PULSE_PERIOD_MS,
  ROTATION_LERP as BABYLON_ROTATION_LERP,
  SEMI_INVULNERABLE_LIFT as BABYLON_SEMI_INVULNERABLE_LIFT,
  SHADOW_ALPHA as BABYLON_SHADOW_ALPHA,
  SHADOW_GROUND_OFFSET as BABYLON_SHADOW_GROUND_OFFSET,
  SHADOW_RADIUS_BY_SIZE as BABYLON_SHADOW_RADIUS_BY_SIZE,
  SHADOW_RADIUS_DEFAULT as BABYLON_SHADOW_RADIUS_DEFAULT,
  SIDE_DARKEN as BABYLON_SIDE_DARKEN,
  SPRITE_GROUND_OFFSET_PX as BABYLON_SPRITE_GROUND_OFFSET_PX,
  SPRITE_HEAD_LIFT_FALLBACK as BABYLON_SPRITE_HEAD_LIFT_FALLBACK,
  SPRITE_PIXELS_PER_UNIT as BABYLON_SPRITE_PIXELS_PER_UNIT,
  TILE_CURSOR_WIDTH as BABYLON_TILE_CURSOR_WIDTH,
  TILE_HEIGHT_SCALE as BABYLON_TILE_HEIGHT_SCALE,
  TILE_HIGHLIGHT_ALPHA as BABYLON_TILE_HIGHLIGHT_ALPHA,
  TILE_MIN_HEIGHT as BABYLON_TILE_MIN_HEIGHT,
  TILE_OUTLINE_Y_OFFSET as BABYLON_TILE_OUTLINE_Y_OFFSET,
  TILE_RANGE_OUTLINE_WIDTH as BABYLON_TILE_RANGE_OUTLINE_WIDTH,
  VIEW_SIZE as BABYLON_VIEW_SIZE,
  ZOOM_DEFAULT_INDEX as BABYLON_ZOOM_DEFAULT_INDEX,
  ZOOM_LERP as BABYLON_ZOOM_LERP,
  ZOOM_LERP_EPSILON as BABYLON_ZOOM_LERP_EPSILON,
  ZOOM_LEVELS as BABYLON_ZOOM_LEVELS,
} from "@pokemon-tactic/view-core";

/** Scene clear colour (rgb 0..1) — Babylon `Color4`-shaped (Three uses a hex). */
export const BABYLON_CLEAR_COLOR = { r: 0x1a / 255, g: 0x1a / 255, b: 0x2e / 255 } as const;

/**
 * Transparent draw-order indices (lower drawn first). Babylon sorts transparent
 * meshes by `alphaIndex` (Three sorts by `renderOrder` instead). The ground shadow
 * draws before tall-grass so grass on the same tile covers it.
 *
 * ⚠️ Convention: ANY new ALPHABLEND mesh in the combat scene MUST set an explicit
 * `alphaIndex` — the default `Number.MAX_VALUE` draws it last and the ortho-camera
 * distance sort can flip the order on a camera rotation.
 */
export const BABYLON_SHADOW_ALPHA_INDEX = 0;
/** Translucent liquid surface (plan 166): over the shadow, under the field-terrain fill + previews. */
export const BABYLON_LIQUID_SURFACE_ALPHA_INDEX = 1;
/** Waterline foam band (plan 166): drawn AFTER the liquid surface so it reads on top of the water. */
export const BABYLON_WATER_FOAM_ALPHA_INDEX = 2;
export const BABYLON_FIELD_TERRAIN_ALPHA_INDEX = 2;
/** Range/spawn fill on a liquid tile (plan 219): moved into the sprite group, drawn over the surface. */
export const BABYLON_LIQUID_HIGHLIGHT_ALPHA_INDEX = 2;
export const BABYLON_TILE_PREVIEW_ALPHA_INDEX = 3;
/** The weather lies over everything on the board, past Babylon's own default (`Number.MAX_VALUE`). */
export const BABYLON_WEATHER_ALPHA_INDEX = Number.POSITIVE_INFINITY;

/**
 * Opacity of each translucent liquid surface (plan 166) — lower = more see-through.
 * Tunable per liquid: swamp stays murky (barely translucent), deep water is the clearest,
 * shallow water sits in between. Groups absent here take `BABYLON_LIQUID_WATER_ALPHA`.
 */
export const BABYLON_LIQUID_ALPHA_BY_GROUP: Readonly<Record<string, number>> = {
  water: 0.84,
  deep_water: 0.75,
  swamp: 0.99,
  mud: 0.99,
  // Lava reads opaque but is routed as a near-opaque surface slab (α < 1 so it draws
  // over a submerged sprite in the transparent phase) — never a full-height opaque body
  // (that would X-ray-silhouette the sprite's legs through the lava).
  lava: 0.9999,
};
/** Fallback opacity for a translucent liquid with no explicit entry above. */
export const BABYLON_LIQUID_WATER_ALPHA = 0.84;

/**
 * Tint of the procedural waterline foam band (plan 166) per liquid, so the crest reads as
 * the right fluid — near-white water foam, murky swamp scum, molten lava froth. Hex 0xRRGGBB.
 */
export const BABYLON_LIQUID_FOAM_COLOR_BY_GROUP: Readonly<Record<string, number>> = {
  water: 0xeaf7ff,
  deep_water: 0xdcefff,
  swamp: 0xd7e2b4,
  mud: 0xc9b6cf,
  lava: 0xffd98a,
};
/** Fallback foam tint (near-white water) for a liquid with no explicit entry. */
export const BABYLON_LIQUID_FOAM_COLOR_DEFAULT = 0xeaf7ff;

/**
 * Texel density of a liquid surface: the top texture is 24×24 px over one world-unit tile, so the
 * shimmer effects snap their world-XZ sampling to a 1/24-unit grid → chunky pixel-art cells aligned
 * to the texture texels (no smooth sub-pixel gradient), matching the rest of the pixel-art look.
 */
export const BABYLON_LIQUID_SURFACE_PIXELS_PER_UNIT = 24;

/**
 * What stands by the water shows in it (2D-HD light only). `day` / `night`: share of the reflection in
 * the colour of the water. `shareByGroup`: how much of it each liquid takes; a group left out reflects
 * nothing. `reach`: only what rises less than this above the water shows, in world units, and only who
 * stands in it or just over it: higher up, a reflection lands far from what casts it, a stain on its own.
 */
export const BABYLON_WATER_REFLECTION: {
  readonly day: number;
  readonly night: number;
  readonly reach: number;
  readonly standing: number;
  readonly shareByGroup: Readonly<Record<string, number>>;
} = {
  day: 0.4,
  night: 0.4,
  reach: 0.7,
  standing: 0.1,
  shareByGroup: { water: 1, deep_water: 1, swamp: 0.6 },
};

/**
 * Procedural liquid "life" (2026-07-23): a `LiquidShimmerPlugin` on each liquid SURFACE material
 * synthesises animation over the static texture. NOT palette-cycling / not frame animation — the
 * PMD source sheets carry neither (their in-game animation is engine palette rotation, absent from
 * the rips; see `docs/tileset-mapping.md` § Provenance). Only the surface slab animates; the opaque
 * floor (sand / molten rock) stays still. Two brightness effects (per-liquid, mix freely) + a ripple:
 *
 * - `blob` : signed brightness of localized moving patches ("bubbles"). `> 0` brightens (lava),
 *   `< 0` darkens (swamp). `blobScale` = spatial frequency (radians/world-unit; ~1 tile = 1 unit),
 *   `blobSpeed` = how fast the patches churn.
 * - `sparkle` : brightness of a travelling shimmer band + twinkling glints (water). `sparkleScale`
 *   = band/glint frequency, `sparkleSpeed` = wave travel speed.
 * - `ripple` : vertical bob amplitude of the surface, world units (≈24 px/unit → 0.03 ≈ ¾ px).
 *   `rippleSpeed` = oscillations/s, `phaseFreq` = spatial frequency so neighbours bob out of phase.
 * - `flowX`/`flowZ` : world-XZ direction the sparkle wave travels and the blobs advect along.
 *   East = +Z, West = −Z, South = +X, North = −X (see `direction-arrow-layout.ts`); so `(0, 1)`
 *   is West→East and `(1, 1)` is North-West→South-East. `blobDrift` = how fast blobs slide along
 *   that flow (0 = no directional slide).
 * - `blobPatternCycle` : blob animation mode. `0` = churn in place (bubbles pop, e.g. lava). `1` =
 *   static pattern-cycle — three FIXED dark-zone layouts cross-faded by slow cosines so zones
 *   appear/disappear in place without drifting (e.g. swamp); `blobSpeed` sets the (slow) cycle rate.
 */
export interface LiquidShimmerParams {
  readonly blob: number;
  readonly blobScale: number;
  readonly blobSpeed: number;
  readonly blobDrift: number;
  readonly blobPatternCycle: number;
  readonly sparkle: number;
  readonly sparkleScale: number;
  readonly sparkleSpeed: number;
  readonly ripple: number;
  readonly rippleSpeed: number;
  readonly phaseFreq: number;
  readonly flowX: number;
  readonly flowZ: number;
}
/** Swamp: static dark-zone patterns that appear/disappear in place (no drift), slow cycle; ripple. */
const SWAMP_SHIMMER: LiquidShimmerParams = {
  blob: -0.24,
  blobScale: 7,
  blobSpeed: 0.9,
  blobDrift: 0,
  blobPatternCycle: 1,
  sparkle: 0,
  sparkleScale: 0,
  sparkleSpeed: 0,
  ripple: 0.035,
  rippleSpeed: 0.7,
  phaseFreq: 1.4,
  flowX: 0,
  flowZ: 0,
};
export const BABYLON_LIQUID_SHIMMER_BY_GROUP: Readonly<Record<string, LiquidShimmerParams>> = {
  // Lava: warm bubble blobs churning in place (no directional drift); light ripple.
  lava: {
    blob: 0.3,
    blobScale: 8,
    blobSpeed: 1.6,
    blobDrift: 0,
    blobPatternCycle: 0,
    sparkle: 0,
    sparkleScale: 0,
    sparkleSpeed: 0,
    ripple: 0.03,
    rippleSpeed: 1.3,
    phaseFreq: 1.7,
    flowX: 1,
    flowZ: 0,
  },
  // Shallow water: a travelling sparkle wave, West→East; medium ripple.
  water: {
    blob: 0,
    blobScale: 0,
    blobSpeed: 0,
    blobDrift: 0,
    blobPatternCycle: 0,
    sparkle: 0.18,
    sparkleScale: 5,
    sparkleSpeed: 1.9,
    ripple: 0.06,
    rippleSpeed: 1.2,
    phaseFreq: 1.2,
    flowX: 0,
    flowZ: 1,
  },
  // Deep water: subtler sparkle wave, calmer, kept on the NW→SE diagonal; medium ripple.
  deep_water: {
    blob: 0,
    blobScale: 0,
    blobSpeed: 0,
    blobDrift: 0,
    blobPatternCycle: 0,
    sparkle: 0.13,
    sparkleScale: 4,
    sparkleSpeed: 1.4,
    ripple: 0.045,
    rippleSpeed: 1,
    phaseFreq: 1,
    flowX: 1,
    flowZ: 1,
  },
  swamp: SWAMP_SHIMMER,
  mud: SWAMP_SHIMMER,
};

/**
 * Window-depth bias pulling a sprite's flattened foot depth toward the camera so it
 * wins the depth tie against its own tile/shadow while taller terrain still occludes.
 * Babylon-only (the X-ray silhouette + `SpriteDepthPlugin` are not ported to Three).
 */
export const BABYLON_SPRITE_DEPTH_BIAS = 0.0025;
/** Extra foot-depth bias during an attack lunge (Babylon-only). */
export const BABYLON_ATTACK_DEPTH_BIAS = 0.012;
/** Opacity of the team-coloured X-ray silhouette over occluding terrain (Babylon-only). */
export const BABYLON_SILHOUETTE_ALPHA = 1;

/**
 * A Mega nobody has drawn yet is its species' sprite with this glow around it, which says it is a
 * stand-in. The glow also shows on any Pokémon while it Mega Evolves.
 */
export const BABYLON_MEGA_AURA = {
  /** How far the glow reaches past the sprite on every side, in the sprite's own pixels. */
  widthPx: 2,
  minAlpha: 0.65,
  maxAlpha: 1,
  pulsePeriodMs: 1800,
  /** Behind the sprite it surrounds, by this much window depth. */
  depthPush: 0.0005,
} as const;
/**
 * Mega Evolution, in combat time: the sprite turns to light, a shell shuts it in, bursts at
 * `BURST_MS` with the sprite changed inside it, and the light comes off the Mega. Its sounds are as
 * long as its two halves (`mega-gather`, `mega-burst`).
 */
export const BABYLON_MEGA_LIGHT_RISE_MS = 600;
export const BABYLON_MEGA_BURST_MS = 1600;
export const BABYLON_MEGA_LIGHT_FALL_MS = 680;
/** From the burst to the end of the scene, the sign gone out. */
export const BABYLON_MEGA_REVEAL_MS = 1050;
export const BABYLON_MEGA_SHELL = {
  /** Its height against the sprite's, and the smallest it gets, in world units. */
  heightShare: 1.25,
  minRadius: 0.8,
  /** How high its middle stands, against its radius: under 1, it covers the feet too. */
  liftShare: 0.62,
  /** The part of its picture the shell itself fills, light rays left out. */
  drawnShare: 0.8,
  closesAtMs: 390,
  closing: { frames: [0, 2], frameMs: 70 },
  light: { frames: [3, 8], frameMs: 75 },
  stone: { frames: [9, 13], frameMs: 100 },
  ribbonsScale: 1.35,
  ribbonsFrameMs: 55,
} as const;
/** Golden streaks flying into the shell from `reach` radii away. */
export const BABYLON_MEGA_STREAKS = {
  count: 22,
  startMs: 0,
  everyMs: 50,
  travelMs: 190,
  reach: 2.1,
} as const;
/** The shell's pieces, thrown up to `reach` radii away. */
export const BABYLON_MEGA_SHARDS = { count: 16, lifeMs: 530, reach: 2.2, arc: 0.45 } as const;
/** The Mega sign above the head, `lift` world units over it on screen: the Mega cries as it lights up. */
export const BABYLON_MEGA_SIGN = { startMs: 250, frameMs: 75, lift: 0.4, scale: 1 } as const;
/** The wave: rings leaving the feet, one every this long, each this much bigger than the last. */
export const BABYLON_MEGA_WAVE_RINGS = 3;
export const BABYLON_MEGA_WAVE_EVERY_MS = 140;
export const BABYLON_MEGA_WAVE_GROWTH = 0.8;
export const BABYLON_MEGA_WAVE_SPARKLES = 8;

/** Polygon depth-offset of the highlight/cursor fill quads (Three uses polygonOffsetUnits). */
export const BABYLON_TILE_HIGHLIGHT_Z_OFFSET = -2;

/**
 * Rendering-group layering of the combat scene (each tested against the depth of the
 * groups before it; Three has no equivalent and uses `renderOrder`):
 *  0 = terrain + decorations + ground shadows · 1 = X-ray silhouettes · 2 = sprite
 *  billboards · 3 = hover cursor + world-anchored HUD.
 */
/** Entry-hazard voxel props sit on the ground (group 0) so terrain occludes them and sprites draw over. */
export const BABYLON_ENTRY_HAZARD_RENDERING_GROUP = 0;
export const BABYLON_SILHOUETTE_RENDERING_GROUP = 1;
export const BABYLON_SPRITE_RENDERING_GROUP = 2;
export const BABYLON_HOVER_CURSOR_RENDERING_GROUP = 3;
export const BABYLON_HUD_RENDERING_GROUP = 3;

/** La ball lancée de l'Aventure (plan 258), en unités du monde (une case = 1) et en ms de combat. */
export const BABYLON_BALL_SIZE = 0.28;
/** Hauteur de la main du dresseur au-dessus de sa case, d'où part la ball. */
export const BABYLON_BALL_HAND_HEIGHT = 0.55;
/** Hauteur de la ball posée, son centre au-dessus de la case du sauvage. */
export const BABYLON_BALL_REST_HEIGHT = 0.15;
/** Sommet de l'arc, au-dessus de la plus haute des deux extrémités. */
export const BABYLON_BALL_ARC_PEAK = 1.1;
export const BABYLON_BALL_FLIGHT_MS = 520;
/** Bascule de la ball pendant une secousse et à l'ouverture, en radians. */
export const BABYLON_BALL_SHAKE_TILT = 0.45;
/** Tours sur elle-même pendant le vol. */
export const BABYLON_BALL_FLIGHT_TURNS = 2;
/** Ouverture : rebond de la ball et éclair blanc qui avale le sauvage. */
export const BABYLON_BALL_OPEN_MS = 300;
export const BABYLON_BALL_BOUNCE_HEIGHT = 0.18;
export const BABYLON_BALL_OPEN_SIZE = 1.1;
/** Halo blanc, à l'ouverture comme quand le sauvage s'échappe. */
export const BABYLON_BALL_BURST_MS = 320;
export const BABYLON_BALL_BURST_COLOR = "#ffffff";
/** Le sauvage qui s'échappe fait un halo plus grand que l'ouverture. */
export const BABYLON_BALL_BREAK_SIZE = 1.6;
/** Capture : la ball s'assombrit (part de la luminosité ôtée) et trois étoiles montent. */
export const BABYLON_BALL_CAPTURE_MS = 600;
export const BABYLON_BALL_CAPTURE_DIM = 0.45;
export const BABYLON_BALL_STAR_COLOR = "#ffe14d";
export const BABYLON_BALL_STAR_RISE = 0.5;

/** Tile-edge debug grid colour (rgb 0..1). */
export const BABYLON_TILE_GRID_COLOR = { r: 0, g: 1, b: 1 } as const;
/** World-Y lift of the debug tile-grid lines above the tile top (z-fight guard). */
export const BABYLON_TILE_GRID_Z_OFFSET = 0.01;

/** Move effects (plan 234): one PMDO particle frame lasts this long, in combat ms. */
export const BABYLON_MOVE_EFFECT_FRAME_MS = 50;
/** Shortest flight, so an adjacent shot still reads as a shot. */
export const BABYLON_MOVE_EFFECT_MIN_FLIGHT_MS = 120;
/** World-Y of an effect above its tile top (about a sprite's chest). */
export const BABYLON_MOVE_EFFECT_LIFT = 0.55;
/** Pull towards the camera so an effect on a Pokémon's tile draws over its sprite. */
export const BABYLON_MOVE_EFFECT_CAMERA_PULL = 0.6;
/** Delay between two tiles of a spreading effect (cone, zone, wave), per tile of distance. */
export const BABYLON_MOVE_EFFECT_SPREAD_MS_PER_TILE = 60;
/** Stat strokes: how far they travel (world units), how many, and how long each lives. */
export const BABYLON_MOVE_EFFECT_STAT_TRAVEL = 0.7;
export const BABYLON_MOVE_EFFECT_STAT_STROKES = 4;
export const BABYLON_MOVE_EFFECT_STAT_LIFE_MS = 420;
/** Drain bubbles: how many, and how long each takes back to the caster. */
export const BABYLON_MOVE_EFFECT_DRAIN_BUBBLES = 5;
export const BABYLON_MOVE_EFFECT_DRAIN_FLIGHT_MS = 420;
/** Status pictures that drift up (bubbles, Z, hearts): how many, and how far (world units). */
export const BABYLON_MOVE_EFFECT_STATUS_RISERS = 3;
export const BABYLON_MOVE_EFFECT_STATUS_DRIFT = 0.35;
/** Restored HP: how many times the ground ring pulses, and how many sparkles rise. */
export const BABYLON_MOVE_EFFECT_HEAL_RINGS = 3;
export const BABYLON_MOVE_EFFECT_HEAL_SPARKLES = 6;
/*
 * Plan 234, after PMD Origins' engine (RogueEssence): its reference pace is 10 tiles/s — 6 frames
 * at 60 fps per tile — for rays, shots and growing rings alike.
 */
/** PMD Origins' pace: one tile every this long (rays growing, rings spreading). A ray then stays lit for the linger, and cuts out at once. */
export const BABYLON_MOVE_EFFECT_TILE_MS = 100;
/** Shots fly at that same pace. */
export const BABYLON_MOVE_EFFECT_PROJECTILE_TILES_PER_SECOND = 1000 / BABYLON_MOVE_EFFECT_TILE_MS;
export const BABYLON_MOVE_EFFECT_BEAM_LINGER_MS = 100;
/** A ray's frames (its body pulses thin to thick) and its thickness against the sprite density. */
export const BABYLON_MOVE_EFFECT_BEAM_FRAME_MS = 33;
export const BABYLON_MOVE_EFFECT_BEAM_SCALE = 0.3;
/** A jet: how many particles, one every this long, each flying the whole line. */
export const BABYLON_MOVE_EFFECT_STREAM_SHOTS = 8;
export const BABYLON_MOVE_EFFECT_STREAM_EVERY_MS = 83;
/** A fan (breath, wind): bursts of particles released within ±45° of the blow's direction. */
export const BABYLON_MOVE_EFFECT_FAN_BURSTS = 4;
export const BABYLON_MOVE_EFFECT_FAN_PER_BURST = 2;
export const BABYLON_MOVE_EFFECT_FAN_EVERY_MS = 100;
/** Power gathering: particles converging from this radius, one every this long, each this long. */
export const BABYLON_MOVE_EFFECT_GATHER_COUNT = 8;
export const BABYLON_MOVE_EFFECT_GATHER_EVERY_MS = 33;
export const BABYLON_MOVE_EFFECT_GATHER_TRAVEL_MS = 267;
export const BABYLON_MOVE_EFFECT_GATHER_RADIUS = 1;
/** Pictures at ground level: lift above the tile top. */
export const BABYLON_MOVE_EFFECT_GROUND_LIFT = 0.05;
/** A song's notes: how many, and how long each takes to drift to its tile. */
export const BABYLON_MOVE_EFFECT_SONG_NOTES = 6;
export const BABYLON_MOVE_EFFECT_SONG_TRAVEL_MS = 600;
/** A melee lunge carries the sprite this far towards its target (16 px: two thirds of a tile). */
export const BABYLON_ATTACK_LUNGE_DISTANCE = 2 / 3;
/** A rush's after-images: one every this long, each lasting this long, at this opacity. */
export const BABYLON_AFTERIMAGE_EVERY_MS = 33;
export const BABYLON_AFTERIMAGE_LIFE_MS = 133;
export const BABYLON_AFTERIMAGE_ALPHA = 0.5;
/** Melee marks (plan 234): a bite at the mouth (0) to the target (1), else this far towards it. */
export const BABYLON_MOVE_EFFECT_MARK_REACH = 0.35;
/** A one-picture mark (a fist, a foot) still shows this long; a super-effective one is bigger. */
export const BABYLON_MOVE_EFFECT_MARK_MIN_LIFE_MS = 300;
export const BABYLON_MOVE_EFFECT_STRONG_MARK_SCALE = 1.3;
/** Drained HP: small bubbles, on a low arc of varying height. */
export const BABYLON_MOVE_EFFECT_DRAIN_BUBBLE_SCALE = 0.15;
export const BABYLON_MOVE_EFFECT_DRAIN_ARC_MIN = 0.3;
export const BABYLON_MOVE_EFFECT_DRAIN_ARC_SPREAD = 0.4;
/** Gathered power: small orbs. A song's notes rise on a low arc. A gaze's glint, at the eye. */
export const BABYLON_MOVE_EFFECT_GATHER_SCALE = 0.25;
export const BABYLON_MOVE_EFFECT_SONG_ARC = 0.3;
export const BABYLON_MOVE_EFFECT_GAZE_SCALE = 0.6;
/** How many camera pulls further a blow's mark sits, to draw over the struck Pokémon. */
export const BABYLON_MOVE_EFFECT_IN_FRONT_PULL = 2;
/** Live particles at once (one sprite manager, one draw call). */
export const BABYLON_MOVE_EFFECT_CAPACITY = 256;

/** The ground around a map is drawn darker: where one can walk must be seen at a glance. */
export const BABYLON_SCENERY_GROUND_SHADE: readonly [number, number, number] = [0.68, 0.68, 0.68];
/** Snow and ice in the shade are blue: darkened like the rest, they look like bare stone. */
export const BABYLON_SCENERY_COLD_SHADE: readonly [number, number, number] = [0.74, 0.81, 0.89];
