# Credits

Pokemon Tactics is a non-commercial fan project. It is not affiliated with, endorsed, or approved by
Nintendo, Game Freak, Creatures, or The Pokémon Company. Pokémon and all associated names are
trademarks of their respective owners.

The in-game Credits screen (main menu → Credits) carries the same attributions.

## Pokémon sprites & portraits

**Source:** [PMDCollab/SpriteCollab](https://github.com/PMDCollab/SpriteCollab) — browse at
<https://sprites.pmdcollab.org>
**License:** [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (Attribution-NonCommercial 4.0
International)

The sprites and portraits come from the PMDCollab community repository, originally based on the
Pokémon Mystery Dungeon artwork by CHUNSOFT / Spike Chunsoft, with many contributions from community
artists. Each Pokémon's artists are listed in its `credits.txt` on SpriteCollab; `pnpm extract-sprites`
downloads it alongside the sprites, and only the packed bundle (`sprites-*.bin`, `sprites-manifest.json`,
`portraits.webp`) ships with the game.

Mega Evolution sprites (36) by Caitemis, Deeshura, DeltaL, Emboarger, Emmuffin, G〜, JFain, Johanne2,
Kevin, Kevin0itachi, Michael12, Soulja, Top_Kec, baronessfaron and pi3.14; their portraits by 0palite,
Caitemis, chime, CinderedPhoenix, Crazy_Dragon, Deeshura, Emboarger, Emmuffin, G〜, Ichor, NOLASMOR,
Sonikku_A, Soulja, Sugi, Top_Kec, baronessfaron and ◥θ┴θ◤. A Mega without a sprite there borrows the one of
its species, enlarged.

License terms: non-commercial use only, with attribution to PMDCollab and the original artists.

## Terrain tileset

Custom isometric tiles generated from Pokémon Mystery Dungeon textures — same source as the sprites.

## World map (Adventure mode, not public yet)

- Coastlines: [Natural Earth](https://www.naturalearthdata.com/) — public domain.
- Relief: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS Open Data (Mapzen / Linux
  Foundation), attribution to the data sources listed there.
- Kanto layout and the trainer, Surf and Wingull overworld sprites: Pokémon FireRed (© Nintendo / Game
  Freak), read from the [pret/pokefirered](https://github.com/pret/pokefirered) decompilation.
- Flying and decorative Pokémon: PMDCollab sprites (above). Town, place, tree and cloud icons: drawn for
  this project.
- Dialogue portraits (Prof. Oak, Red, Blue, Silver, Gym Leaders, Elite Four, Team Rocket and its executives,
  Hoenn's characters, Team Aqua, Team Magma, Sinnoh's characters, Team Galactic, trainer classes): Game Freak
  trainer sprites served by [Pokémon Showdown](https://play.pokemonshowdown.com/sprites/trainers/); the Mom,
  Prof. Elm, Mr. Briney, Prof. Rowan and Charon portraits are by kyledove, also via Showdown.
- Adventure item and badge icons: [PokeAPI/sprites](https://github.com/PokeAPI/sprites) (© Nintendo / Game
  Freak).
- Trainer data, wild encounters and evolutions: [pret/pokefirered](https://github.com/pret/pokefirered);
  growth rates, catch rates and base experience: [PokeAPI](https://pokeapi.co/).
- Animated trainers on the battlefield: built with SpriteKiln from official artwork
  ([Poképédia](https://www.pokepedia.fr/), © Nintendo / Game Freak).

## Move effects

**Source:** [PMDCollab/RawAsset](https://github.com/PMDCollab/RawAsset) — the particle assets of
[Pokémon Mystery Dungeon Origins](https://github.com/audinowho/PMDODump)

The attack effect particles (impacts, projectiles, smoke, rings, beams) come from PMD Origins' raw
assets, themselves taken from the Pokémon Mystery Dungeon games (© Nintendo, Creatures, GAME FREAK,
Spike Chunsoft). They carry no license of their own. They are downloaded by `pnpm build-move-effects`
and only the packed sheet `move-effects.png` ships with the game.

## Held-item icons

**Source:** [Pokémon Showdown](https://play.pokemonshowdown.com) — the item icon sheet
(`sprites/itemicons-sheet.png`)

The 24×24 item icons are sliced from Pokémon Showdown's sheet, itself derived from the official games
(© Nintendo, Creatures, GAME FREAK). They carry no license of their own. They are downloaded by
`pnpm extract-item-icons` and only the packed sheet `item-icons.png` ships with the game.

## Sound

**Move sounds:** [Pokémon Reborn](https://www.rebornevo.com)'s sound effects (`PRSFX`), plus a few
RPG Maker XP library sounds, as used and timed by
[PokeRogue](https://github.com/pagefaultgames/pokerogue-assets)'s move animations. The Reborn sounds
are fan-edited rips of the official games (© Nintendo, Creatures, GAME FREAK). The two sounds of a Mega
Evolution are Reborn's as well.

**Hit sounds:** [PokeRogue](https://github.com/pagefaultgames/pokerogue-assets) (`audio/se/`), from
the official games.

**Cries:** [PokeAPI/cries](https://github.com/PokeAPI/cries) (`cries/pokemon/latest/`), the cries of
the current official games.

**Interface sounds:** [PokeRogue](https://github.com/pagefaultgames/pokerogue-assets) (`audio/ui/`):
the cursor, a window opening, a refusal.

**Music:** the official games' battle themes (© Nintendo, Creatures, GAME FREAK). The Diamond/Pearl
to Sun/Moon trainer and rival themes are the ones [Pokémon Showdown](https://github.com/smogon/pokemon-showdown-client)
plays, with its loop points; the gym, Elite Four and Champion themes up to Scarlet/Violet, and the
menu theme (from Pokémon Mystery Dungeon: Explorers), come from
[PokeRogue](https://github.com/pagefaultgames/pokerogue-assets) (`audio/bgm/`), with its loop points.
The menus' themes — title screens, Pokémon Centers, the GTS, Festival Plaza — are tracks of the
official soundtrack albums (the "Super Music Collection" series), as hosted on the
[Internet Archive](https://archive.org/search?query=Pok%C3%A9mon+Super+Music+Collection).
They are downloaded and re-encoded by `pnpm build-music`; one file per track ships with the game.

None of them carries a license of its own. The sounds are downloaded by `pnpm build-audio`, which keeps only
the sound names and timings of PokeRogue's (AGPL) animation files, never the files themselves; only
the packed files `sounds-*.bin`, their index `sounds-manifest.json` and the three interface sounds
(`audio/ui/`) ship with the game.

## Type, category and status icons

**Source:** [Poképédia](https://www.pokepedia.fr) — the icons of Pokémon Legends: Z-A

The type, move category and status icons are downloaded from Poképédia (`scripts/download-type-icons.ts`,
`scripts/download-status-icons.ts`) and come from the official game (© Nintendo, Creatures, GAME FREAK).

## Font

"Pokémon Emerald Pro" by crystalwalrein — [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
<https://fontstruct.com/fontstructions/show/832818>

## Interface

- Controller and keyboard glyphs: "Input Prompts Pixel 1-Bit" by Kenney —
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/) —
  <https://kenney.nl/assets/input-prompts-pixel-1-bit>
- Cursors and magnifiers: "Cursor Pixel Pack" by Kenney —
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/) — <https://kenney.nl/assets/cursor-pixel-pack>

## Code

Developed with the assistance of Claude (Anthropic).
