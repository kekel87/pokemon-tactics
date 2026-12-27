import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PokemonType, type Position } from "@pokemon-tactic/core";
import { MoveEffectForm, type MoveEffectSpec } from "@pokemon-tactic/render-ports";
import { BABYLON_MOVE_EFFECT_STRONG_MARK_SCALE } from "./babylon-constants.js";
import * as classics from "./babylon-dedicated-effects-classics.js";
import * as contact from "./babylon-dedicated-effects-contact.js";
import * as electric from "./babylon-dedicated-effects-electric.js";
import * as energy from "./babylon-dedicated-effects-energy.js";
import * as familiarBlows from "./babylon-dedicated-effects-familiar-blows.js";
import * as familiars from "./babylon-dedicated-effects-familiars.js";
import * as ground from "./babylon-dedicated-effects-ground.js";
import * as blows from "./babylon-dedicated-effects-mainstay-blows.js";
import * as mainstays from "./babylon-dedicated-effects-mainstays.js";
import * as regularBlows from "./babylon-dedicated-effects-regular-blows.js";
import * as regulars from "./babylon-dedicated-effects-regulars.js";
import * as self from "./babylon-dedicated-effects-self.js";
import * as standbyBlows from "./babylon-dedicated-effects-standby-blows.js";
import * as standbys from "./babylon-dedicated-effects-standbys.js";
import type { DedicatedScene } from "./babylon-effect-bricks.js";
import {
  type EffectLayout,
  isMarkForm,
  type LayoutContext,
  tileDistance,
} from "./babylon-move-effect-layouts.js";
import type { Particle } from "./babylon-move-effect-particle.js";

/*
 * Effects of their own for the most played moves (plans 319 and 323), after their PMD Origins data.
 * With an empty `DEDICATED_MOVE_EFFECTS`, every move plays its family's effect.
 */

interface DedicatedMoveEffect {
  /** Its look only holds for its own type: a retyped move goes back to its family's effect. */
  type: PokemonType;
  /** Types the move also takes on without losing its look (Ball'Météo under a weather). */
  alsoTypes?: readonly PokemonType[];
  /** From the caster to the tiles, in place of the family's. */
  cast?(scene: DedicatedScene): EffectLayout;
  /** On each struck Pokémon, in place of the family's mark or the generic spark. */
  strike?(scene: DedicatedScene): Particle[];
  /** What a draining move brings back to its caster. */
  drain?(scene: DedicatedScene): Particle[];
}

/** Move → its own effect. Drop an entry and the move plays its family's effect again. */
export const DEDICATED_MOVE_EFFECTS: Readonly<Record<string, DedicatedMoveEffect>> = {
  // Plan 319.
  flamethrower: {
    type: PokemonType.Fire,
    cast: energy.flamethrowerCast,
    strike: energy.flamethrowerStrike,
  },
  thunderbolt: {
    type: PokemonType.Electric,
    cast: electric.thunderboltCast,
    strike: electric.thunderboltStrike,
  },
  surf: { type: PokemonType.Water, cast: energy.surfCast, strike: energy.waterDropsStrike },
  earthquake: {
    type: PokemonType.Ground,
    cast: ground.earthquakeCast,
    strike: ground.earthquakeStrike,
  },
  // Plan 323, first lot.
  "ice-beam": { type: PokemonType.Ice, cast: energy.iceBeamCast, strike: energy.iceBeamStrike },
  "swords-dance": { type: PokemonType.Normal, cast: self.swordsDanceCast },
  psychic: { type: PokemonType.Psychic, cast: energy.psychicCast },
  "knock-off": { type: PokemonType.Dark, strike: contact.knockOffStrike },
  "sludge-bomb": {
    type: PokemonType.Poison,
    cast: energy.sludgeBombCast,
    strike: energy.sludgeBombStrike,
  },
  "shadow-ball": {
    type: PokemonType.Ghost,
    cast: energy.shadowBallCast,
    strike: energy.shadowBallStrike,
  },
  "calm-mind": { type: PokemonType.Psychic, cast: self.calmMindCast },
  "nasty-plot": { type: PokemonType.Dark, cast: self.nastyPlotCast },
  crunch: { type: PokemonType.Dark, strike: contact.crunchStrike },
  "body-slam": { type: PokemonType.Normal, strike: contact.bodySlamStrike },
  "stealth-rock": { type: PokemonType.Rock, cast: ground.stealthRockCast },
  "close-combat": { type: PokemonType.Fighting, strike: contact.closeCombatStrike },
  // Plan 323, second lot.
  "rock-slide": {
    type: PokemonType.Rock,
    cast: ground.rockSlideCast,
    strike: ground.rockSlideStrike,
  },
  "sucker-punch": { type: PokemonType.Dark, strike: contact.suckerPunchStrike },
  "fire-blast": {
    type: PokemonType.Fire,
    cast: energy.fireBlastCast,
    strike: energy.fireBlastStrike,
  },
  recover: { type: PokemonType.Normal, cast: self.recoverCast },
  "giga-drain": {
    type: PokemonType.Grass,
    cast: energy.gigaDrainCast,
    drain: energy.gigaDrainReturn,
  },
  "thunder-wave": { type: PokemonType.Electric, cast: electric.thunderWaveCast },
  "hydro-pump": {
    type: PokemonType.Water,
    cast: energy.hydroPumpCast,
    strike: energy.waterDropsStrike,
  },
  "air-slash": { type: PokemonType.Flying, cast: energy.airSlashCast },
  agility: { type: PokemonType.Psychic, cast: self.agilityCast },
  slash: { type: PokemonType.Normal, strike: contact.slashStrike },
  "double-edge": { type: PokemonType.Normal, strike: contact.doubleEdgeStrike },
  // Plan 323, third lot.
  thunder: {
    type: PokemonType.Electric,
    cast: electric.thunderCast,
    strike: electric.thunderboltStrike,
  },
  "earth-power": { type: PokemonType.Ground, cast: ground.earthPowerCast },
  "dragon-dance": { type: PokemonType.Dragon, cast: self.dragonDanceCast },
  waterfall: {
    type: PokemonType.Water,
    cast: contact.waterfallCast,
    strike: contact.waterfallStrike,
  },
  "aerial-ace": { type: PokemonType.Flying, strike: contact.aerialAceStrike },
  "iron-defense": { type: PokemonType.Steel, cast: self.ironDefenseCast },
  "ice-punch": { type: PokemonType.Ice, strike: contact.icePunchStrike },
  "fire-punch": { type: PokemonType.Fire, strike: contact.firePunchStrike },
  "thunder-punch": { type: PokemonType.Electric, strike: contact.thunderPunchStrike },
  roost: { type: PokemonType.Flying, cast: self.roostCast },
  "focus-blast": {
    type: PokemonType.Fighting,
    cast: energy.focusBlastCast,
    strike: energy.focusBlastStrike,
  },
  "quiver-dance": { type: PokemonType.Bug, cast: self.quiverDanceCast },
  "bulk-up": { type: PokemonType.Fighting, cast: self.bulkUpCast },
  // Plan 323, fourth lot.
  hypnosis: { type: PokemonType.Psychic, cast: energy.hypnosisCast },
  "volt-switch": {
    type: PokemonType.Electric,
    cast: electric.voltSwitchCast,
    strike: electric.voltSwitchStrike,
  },
  "bug-buzz": { type: PokemonType.Bug, cast: energy.bugBuzzCast },
  "stone-edge": { type: PokemonType.Rock, cast: ground.stoneEdgeCast },
  "shell-smash": { type: PokemonType.Normal, cast: self.shellSmashCast },
  "sleep-powder": { type: PokemonType.Grass, cast: energy.sleepPowderCast },
  "extreme-speed": {
    type: PokemonType.Normal,
    cast: contact.extremeSpeedCast,
    strike: contact.extremeSpeedStrike,
  },
  substitute: { type: PokemonType.Normal, cast: self.substituteCast },
  spikes: { type: PokemonType.Ground, cast: ground.spikesCast },
  "dazzling-gleam": { type: PokemonType.Fairy, cast: energy.dazzlingGleamCast },
  "weather-ball": {
    type: PokemonType.Normal,
    alsoTypes: [PokemonType.Fire, PokemonType.Water, PokemonType.Ice, PokemonType.Rock],
    cast: energy.weatherBallCast,
    strike: energy.weatherBallStrike,
  },
  "drill-peck": {
    type: PokemonType.Flying,
    cast: contact.drillPeckCast,
    strike: contact.drillPeckStrike,
  },
  // Plan 323, fifth lot.
  "u-turn": { type: PokemonType.Bug, strike: contact.uTurnStrike },
  "body-press": { type: PokemonType.Fighting, strike: contact.bodyPressStrike },
  moonblast: {
    type: PokemonType.Fairy,
    cast: energy.moonblastCast,
    strike: energy.moonblastStrike,
  },
  "energy-ball": {
    type: PokemonType.Grass,
    cast: energy.energyBallCast,
    strike: energy.energyBallStrike,
  },
  "draco-meteor": { type: PokemonType.Dragon, cast: ground.dracoMeteorCast },
  "play-rough": { type: PokemonType.Fairy, strike: contact.playRoughStrike },
  liquidation: {
    type: PokemonType.Water,
    cast: contact.liquidationCast,
    strike: contact.liquidationStrike,
  },
  "dark-pulse": { type: PokemonType.Dark, cast: energy.darkPulseCast },
  "flare-blitz": {
    type: PokemonType.Fire,
    cast: contact.flareBlitzCast,
    strike: contact.flareBlitzStrike,
  },
  psyshock: {
    type: PokemonType.Psychic,
    cast: energy.psyshockCast,
    strike: energy.psyshockStrike,
  },
  "iron-head": { type: PokemonType.Steel, strike: contact.ironHeadStrike },
  "brave-bird": {
    type: PokemonType.Flying,
    cast: contact.braveBirdCast,
    strike: contact.braveBirdStrike,
  },
  // Plan 323, sixth lot.
  poltergeist: {
    type: PokemonType.Ghost,
    cast: energy.poltergeistCast,
    strike: energy.poltergeistStrike,
  },
  scald: { type: PokemonType.Water, cast: energy.scaldCast, strike: energy.scaldStrike },
  "shadow-sneak": {
    type: PokemonType.Ghost,
    cast: contact.shadowSneakCast,
    strike: contact.shadowSneakStrike,
  },
  "aqua-jet": {
    type: PokemonType.Water,
    cast: contact.aquaJetCast,
    strike: contact.aquaJetStrike,
  },
  "heavy-slam": { type: PokemonType.Steel, strike: contact.heavySlamStrike },
  "power-whip": { type: PokemonType.Grass, strike: contact.powerWhipStrike },
  "draining-kiss": {
    type: PokemonType.Fairy,
    strike: contact.drainingKissStrike,
    drain: contact.drainingKissReturn,
  },
  "grass-knot": { type: PokemonType.Grass, strike: contact.grassKnotStrike },
  synthesis: { type: PokemonType.Grass, cast: self.synthesisCast },
  discharge: {
    type: PokemonType.Electric,
    cast: electric.dischargeCast,
    strike: electric.voltSwitchStrike,
  },
  "leaf-storm": {
    type: PokemonType.Grass,
    cast: energy.leafStormCast,
    strike: energy.leafStormStrike,
  },
  "triple-axel": { type: PokemonType.Ice, strike: contact.tripleAxelStrike },
  "power-gem": {
    type: PokemonType.Rock,
    cast: energy.powerGemCast,
    strike: energy.powerGemStrike,
  },
  "flip-turn": { type: PokemonType.Water, strike: contact.flipTurnStrike },
  // Plan 323, seventh lot.
  superpower: { type: PokemonType.Fighting, strike: contact.superpowerStrike },
  facade: { type: PokemonType.Normal, strike: contact.facadeStrike },
  "zen-headbutt": { type: PokemonType.Psychic, strike: contact.zenHeadbuttStrike },
  "iron-tail": { type: PokemonType.Steel, strike: contact.ironTailStrike },
  "rapid-spin": { type: PokemonType.Normal, cast: ground.rapidSpinCast },
  "sticky-web": { type: PokemonType.Bug, cast: ground.stickyWebCast },
  "icicle-crash": {
    type: PokemonType.Ice,
    cast: ground.icicleCrashCast,
    strike: ground.icicleCrashStrike,
  },
  toxic: { type: PokemonType.Poison, cast: energy.toxicCast },
  "aura-sphere": {
    type: PokemonType.Fighting,
    cast: energy.auraSphereCast,
    strike: energy.auraSphereStrike,
  },
  // Plan 323, after the first viewing.
  "hyper-beam": {
    type: PokemonType.Normal,
    cast: energy.hyperBeamCast,
    strike: energy.hyperBeamStrike,
  },
  // Plan 323, eighth lot: the most played, then the best known.
  "drain-punch": {
    type: PokemonType.Fighting,
    strike: classics.drainPunchStrike,
    drain: classics.drainPunchReturn,
  },
  "hyper-voice": {
    type: PokemonType.Normal,
    cast: classics.hyperVoiceCast,
    strike: classics.hyperVoiceStrike,
  },
  "gunk-shot": {
    type: PokemonType.Poison,
    cast: classics.gunkShotCast,
    strike: classics.gunkShotStrike,
  },
  "leaf-blade": { type: PokemonType.Grass, strike: classics.leafBladeStrike },
  "flash-cannon": {
    type: PokemonType.Steel,
    cast: classics.flashCannonCast,
    strike: classics.flashCannonStrike,
  },
  hurricane: {
    type: PokemonType.Flying,
    cast: classics.hurricaneCast,
    strike: classics.hurricaneStrike,
  },
  "sludge-wave": {
    type: PokemonType.Poison,
    cast: classics.sludgeWaveCast,
    strike: classics.sludgeWaveStrike,
  },
  "heat-wave": {
    type: PokemonType.Fire,
    cast: classics.heatWaveCast,
    strike: classics.catchFireStrike,
  },
  "dragon-claw": { type: PokemonType.Dragon, strike: classics.dragonClawStrike },
  blizzard: { type: PokemonType.Ice, cast: classics.blizzardCast, strike: classics.blizzardStrike },
  "solar-beam": {
    type: PokemonType.Grass,
    cast: classics.solarBeamCast,
    strike: classics.solarBeamStrike,
  },
  overheat: { type: PokemonType.Fire, cast: classics.overheatCast },
  outrage: { type: PokemonType.Dragon, cast: classics.outrageCast },
  explosion: { type: PokemonType.Normal, cast: classics.explosionCast },
  "leech-seed": { type: PokemonType.Grass, cast: classics.leechSeedCast },
  "razor-leaf": { type: PokemonType.Grass, cast: classics.razorLeafCast },
  "vine-whip": {
    type: PokemonType.Grass,
    cast: classics.vineWhipCast,
    strike: classics.vineWhipStrike,
  },
  "water-gun": {
    type: PokemonType.Water,
    cast: classics.waterGunCast,
    strike: energy.waterDropsStrike,
  },
  ember: { type: PokemonType.Fire, cast: classics.emberCast, strike: classics.catchFireStrike },
  "thunder-shock": {
    type: PokemonType.Electric,
    cast: classics.thunderShockCast,
    strike: classics.thunderShockStrike,
  },
  // Plan 323, ninth lot: the most played left.
  "ancient-power": {
    type: PokemonType.Rock,
    cast: mainstays.ancientPowerCast,
    strike: mainstays.ancientPowerStrike,
  },
  "foul-play": { type: PokemonType.Dark, cast: blows.foulPlayCast, strike: blows.foulPlayStrike },
  megahorn: { type: PokemonType.Bug, cast: blows.megahornCast, strike: blows.megahornStrike },
  "scale-shot": {
    type: PokemonType.Dragon,
    cast: mainstays.scaleShotCast,
    strike: mainstays.scaleShotStrike,
  },
  "mystical-fire": {
    type: PokemonType.Fire,
    cast: mainstays.mysticalFireCast,
    strike: mainstays.mysticalFireStrike,
  },
  boomburst: {
    type: PokemonType.Normal,
    cast: mainstays.boomburstCast,
    strike: mainstays.boomburstStrike,
  },
  "meteor-beam": {
    type: PokemonType.Rock,
    cast: mainstays.meteorBeamCast,
    strike: mainstays.ancientPowerStrike,
  },
  "wild-charge": {
    type: PokemonType.Electric,
    cast: blows.wildChargeCast,
    strike: blows.wildChargeStrike,
  },
  growth: { type: PokemonType.Grass, cast: mainstays.growthCast },
  "brick-break": { type: PokemonType.Fighting, strike: blows.brickBreakStrike },
  coil: { type: PokemonType.Poison, cast: mainstays.coilCast },
  "defense-curl": { type: PokemonType.Normal, cast: mainstays.defenseCurlCast },
  amnesia: { type: PokemonType.Psychic, cast: mainstays.amnesiaCast },
  "acid-armor": { type: PokemonType.Poison, cast: mainstays.acidArmorCast },
  "seed-bomb": { type: PokemonType.Grass, cast: mainstays.seedBombCast },
  "head-smash": { type: PokemonType.Rock, strike: blows.headSmashStrike },
  encore: { type: PokemonType.Normal, cast: mainstays.encoreCast },
  "will-o-wisp": { type: PokemonType.Fire, cast: mainstays.willOWispCast },
  "confuse-ray": { type: PokemonType.Ghost, cast: mainstays.confuseRayCast },
  "tri-attack": {
    type: PokemonType.Normal,
    cast: mainstays.triAttackCast,
    strike: mainstays.triAttackStrike,
  },
  "dynamic-punch": { type: PokemonType.Fighting, strike: blows.dynamicPunchStrike },
  "icicle-spear": {
    type: PokemonType.Ice,
    cast: blows.icicleSpearCast,
    strike: blows.icicleSpearStrike,
  },
  taunt: { type: PokemonType.Dark, cast: mainstays.tauntCast },
  curse: { type: PokemonType.Ghost, cast: mainstays.curseCast },
  "bullet-seed": {
    type: PokemonType.Grass,
    cast: mainstays.bulletSeedCast,
    strike: mainstays.bulletSeedStrike,
  },
  "wood-hammer": { type: PokemonType.Grass, strike: blows.woodHammerStrike },
  "ice-spinner": { type: PokemonType.Ice, strike: blows.iceSpinnerStrike },
  "x-scissor": { type: PokemonType.Bug, strike: blows.xScissorStrike },
  "shift-gear": { type: PokemonType.Steel, cast: mainstays.shiftGearCast },
  "pollen-puff": { type: PokemonType.Bug, cast: mainstays.pollenPuffCast },
  // Tenth lot.
  "leech-life": {
    type: PokemonType.Bug,
    strike: regularBlows.leechLifeStrike,
    drain: regularBlows.leechLifeReturn,
  },
  "throat-chop": { type: PokemonType.Dark, strike: regularBlows.throatChopStrike },
  "psychic-fangs": { type: PokemonType.Psychic, strike: regularBlows.psychicFangsStrike },
  "freeze-dry": {
    type: PokemonType.Ice,
    cast: regulars.freezeDryCast,
    strike: regulars.freezeDryStrike,
  },
  "dragon-pulse": {
    type: PokemonType.Dragon,
    cast: regulars.dragonPulseCast,
    strike: regulars.dragonPulseStrike,
  },
  bite: { type: PokemonType.Dark, strike: regularBlows.biteStrike },
  rest: { type: PokemonType.Psychic, cast: regulars.restCast },
  "poison-jab": { type: PokemonType.Poison, strike: regularBlows.poisonJabStrike },
  reflect: { type: PokemonType.Psychic, cast: regulars.reflectCast },
  "psychic-noise": {
    type: PokemonType.Psychic,
    cast: regulars.psychicNoiseCast,
    strike: regulars.psychicNoiseStrike,
  },
  "slack-off": { type: PokemonType.Normal, cast: regulars.slackOffCast },
  "low-kick": { type: PokemonType.Fighting, strike: regularBlows.lowKickStrike },
  "alluring-voice": {
    type: PokemonType.Fairy,
    cast: regulars.alluringVoiceCast,
    strike: regulars.alluringVoiceStrike,
  },
  "wave-crash": {
    type: PokemonType.Water,
    cast: regularBlows.waveCrashCast,
    strike: regularBlows.waveCrashStrike,
  },
  "horn-leech": {
    type: PokemonType.Grass,
    cast: regularBlows.hornLeechCast,
    strike: regularBlows.hornLeechStrike,
    drain: regularBlows.hornLeechReturn,
  },
  "high-horsepower": { type: PokemonType.Ground, strike: regularBlows.highHorsepowerStrike },
  psybeam: {
    type: PokemonType.Psychic,
    cast: regulars.psybeamCast,
    strike: regulars.psybeamStrike,
  },
  sing: { type: PokemonType.Normal, cast: regulars.singCast },
  eruption: { type: PokemonType.Fire, cast: regulars.eruptionCast },
  "shadow-claw": { type: PokemonType.Ghost, strike: regularBlows.shadowClawStrike },
  "wing-attack": {
    type: PokemonType.Flying,
    cast: regularBlows.wingAttackCast,
    strike: regularBlows.wingAttackStrike,
  },
  moonlight: { type: PokemonType.Fairy, cast: regulars.moonlightCast },
  "seismic-toss": { type: PokemonType.Fighting, strike: regularBlows.seismicTossStrike },
  "bullet-punch": {
    type: PokemonType.Steel,
    cast: regularBlows.bulletPunchCast,
    strike: regularBlows.bulletPunchStrike,
  },
  // Eleventh lot.
  "poison-fang": { type: PokemonType.Poison, strike: familiarBlows.poisonFangStrike },
  "fury-swipes": { type: PokemonType.Normal, strike: familiarBlows.furySwipesStrike },
  "cross-chop": { type: PokemonType.Fighting, strike: familiarBlows.crossChopStrike },
  screech: { type: PokemonType.Normal, cast: familiars.screechCast },
  counter: { type: PokemonType.Fighting, cast: familiars.counterCast },
  "toxic-spikes": { type: PokemonType.Poison, cast: familiars.toxicSpikesCast },
  "fake-out": { type: PokemonType.Normal, strike: familiarBlows.fakeOutStrike },
  "morning-sun": { type: PokemonType.Normal, cast: familiars.morningSunCast },
  acrobatics: { type: PokemonType.Flying, strike: familiarBlows.acrobaticsStrike },
  "mach-punch": {
    type: PokemonType.Fighting,
    cast: familiarBlows.machPunchCast,
    strike: familiarBlows.machPunchStrike,
  },
  "dual-wingbeat": { type: PokemonType.Flying, strike: familiarBlows.dualWingbeatStrike },
  "ice-shard": {
    type: PokemonType.Ice,
    cast: familiarBlows.iceShardCast,
    strike: familiarBlows.iceShardStrike,
  },
  "psycho-cut": {
    type: PokemonType.Psychic,
    cast: familiars.psychoCutCast,
    strike: familiars.psychoCutStrike,
  },
  "revelation-dance": {
    type: PokemonType.Normal,
    alsoTypes: Object.values(PokemonType),
    cast: familiars.revelationDanceCast,
    strike: familiars.revelationDanceStrike,
  },
  "ivy-cudgel": {
    type: PokemonType.Grass,
    alsoTypes: [PokemonType.Water, PokemonType.Fire, PokemonType.Rock],
    cast: familiars.ivyCudgelCast,
    strike: familiars.ivyCudgelStrike,
  },
  bonemerang: {
    type: PokemonType.Ground,
    cast: familiarBlows.bonemerangCast,
    strike: familiarBlows.bonemerangStrike,
  },
  "gyro-ball": {
    type: PokemonType.Steel,
    cast: familiarBlows.gyroBallCast,
    strike: familiarBlows.gyroBallStrike,
  },
  crabhammer: { type: PokemonType.Water, strike: familiarBlows.crabhammerStrike },
  "light-screen": { type: PokemonType.Psychic, cast: familiars.lightScreenCast },
  "icy-wind": {
    type: PokemonType.Ice,
    cast: familiars.icyWindCast,
    strike: familiars.icyWindStrike,
  },
  "high-jump-kick": { type: PokemonType.Fighting, strike: familiarBlows.highJumpKickStrike },
  "sacred-fire": {
    type: PokemonType.Fire,
    cast: familiars.sacredFireCast,
    strike: familiars.sacredFireStrike,
  },
  "meteor-mash": { type: PokemonType.Steel, strike: familiarBlows.meteorMashStrike },
  // Twelfth lot.
  "feather-dance": { type: PokemonType.Flying, cast: standbys.featherDanceCast },
  glare: { type: PokemonType.Normal, cast: standbys.glareCast },
  "petal-blizzard": {
    type: PokemonType.Grass,
    cast: standbys.petalBlizzardCast,
    strike: standbys.petalBlizzardStrike,
  },
  "lava-plume": { type: PokemonType.Fire, cast: standbys.lavaPlumeCast },
  disable: { type: PokemonType.Normal, cast: standbys.disableCast },
  imprison: { type: PokemonType.Psychic, cast: standbys.imprisonCast },
  "rock-tomb": { type: PokemonType.Rock, cast: standbys.rockTombCast },
  "rain-dance": { type: PokemonType.Water, cast: standbys.rainDanceCast },
  "destiny-bond": { type: PokemonType.Ghost, cast: standbys.destinyBondCast },
  "stored-power": {
    type: PokemonType.Psychic,
    cast: standbys.storedPowerCast,
    strike: standbys.storedPowerStrike,
  },
  "psycho-boost": {
    type: PokemonType.Psychic,
    cast: standbys.psychoBoostCast,
    strike: standbys.psychoBoostStrike,
  },
  "headlong-rush": {
    type: PokemonType.Ground,
    cast: standbyBlows.headlongRushCast,
    strike: standbyBlows.headlongRushStrike,
  },
  "sacred-sword": { type: PokemonType.Fighting, strike: standbyBlows.sacredSwordStrike },
  "stomping-tantrum": { type: PokemonType.Ground, strike: standbyBlows.stompingTantrumStrike },
  "sunny-day": { type: PokemonType.Fire, cast: standbys.sunnyDayCast },
  "bubble-beam": { type: PokemonType.Water, cast: standbys.bubbleBeamCast },
  "aurora-beam": {
    type: PokemonType.Ice,
    cast: standbys.auroraBeamCast,
    strike: standbys.auroraBeamStrike,
  },
  swift: { type: PokemonType.Normal, cast: standbys.swiftCast, strike: standbys.swiftStrike },
  "water-spout": {
    type: PokemonType.Water,
    cast: standbys.waterSpoutCast,
    strike: standbys.waterSpoutStrike,
  },
  "fire-fang": { type: PokemonType.Fire, strike: standbyBlows.fireFangStrike },
  "rock-blast": {
    type: PokemonType.Rock,
    cast: standbys.rockBlastCast,
    strike: standbys.rockBlastStrike,
  },
  "volt-tackle": {
    type: PokemonType.Electric,
    cast: standbyBlows.voltTackleCast,
    strike: standbyBlows.voltTackleStrike,
  },
  "night-slash": { type: PokemonType.Dark, strike: standbyBlows.nightSlashStrike },
};

/** The move's own effect, or null when it has none: its family's then plays (`layoutMoveEffect`). */
export function layoutDedicatedMoveEffect(
  context: LayoutContext,
  origin: Position,
  spec: MoveEffectSpec,
  launch: Vector3,
  effects = DEDICATED_MOVE_EFFECTS,
): EffectLayout | null {
  const dedicated = spec.moveId === undefined ? undefined : effects[spec.moveId];
  if (!dedicated) {
    return null;
  }
  if (dedicated.type !== spec.type && !dedicated.alsoTypes?.includes(spec.type)) {
    return null;
  }
  const isMark = isMarkForm(spec.form);
  const scene: DedicatedScene = {
    context,
    type: spec.type,
    // A melee mark plays from its caster: its scene is the struck Pokémon's all the same.
    origin: isMark ? spec.targetPosition : origin,
    caster: origin,
    launch,
    target: spec.targetPosition,
    tiles: spec.affectedTiles.filter((tile) => tileDistance(origin, tile) > 0),
    sinceAttackStartMs: spec.sinceAttackStartMs ?? 0,
    strength: spec.effectiveness > 1 ? BABYLON_MOVE_EFFECT_STRONG_MARK_SCALE : 1,
  };
  if (isMark || spec.form === MoveEffectForm.Impact) {
    return dedicated.strike ? { particles: dedicated.strike(scene), impactMs: 0 } : null;
  }
  if (spec.form === MoveEffectForm.Drain) {
    return dedicated.drain ? { particles: dedicated.drain(scene), impactMs: 0 } : null;
  }
  return dedicated.cast?.(scene) ?? null;
}
