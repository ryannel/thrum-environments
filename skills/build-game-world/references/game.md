# Working in this game

`node tools/grove.mjs doctor` reports the receiving project, target, tools, content and limits. `node tools/grove.mjs --help` lists the available entry points. Run from the game root. The game owns `grove.json`, its referenced recipes, sources and decisions. The toolchain lives under `.grove`. Generated products go to `build/grove`.

An image can specify mood, scale, shape or all three. Decide which details matter with the creator. `reference` records a local visual brief. The agent interprets it. Scripts turn the resulting parameters into checkable output.

Run `node tools/grove.mjs blueprint <world>` for a map, JSON report and schema before planting. Use `--bounds=x0,z0,x1,z1` for a detail window. Add open footpaths, dirt roads and features to the terrain file referenced by the world's recipe. Distances are metres and points use `[x,z]`. Check each path's `issues` against the player's limits. Recheck the finished ground with `check` and inspect the shoulders in play. See [the layout example](../../../factory/scripts/grove/README.md#block-out-paths-and-features).

Resolve `conflicts` with held trees, anchors and fallen logs by editing the layout. For a `boulders` group, check that the requested main stones fit and inspect the loose talus at player height. Leave room between the group, the tread and any reserved footprints.

Inspect `earthwork` to judge cut and fill before committing to a road, pad or ledge. Follow the short strokes down a ledge's steep side. [Ponds and streams](../../../factory/scripts/grove/README.md#cut-a-pond-and-a-side-channel) share the active river stage. Check `water.profiles` in the blueprint and `waterProfiles` in the delivered check. Use `crossing: "ford"` on paths across shallow water and verify grade, footing and wading depth.

`terrain` can stand alone. `build` places assets across it. `check` tests the whole map. `attach` brings the result into a Thrum or Godot game that keeps its player and camera. `stage` prepares an edition without changing the game. Compare with `changes` and switch or restore with `activate`. In Thrum, `contacts` checks the staged ground and `continuity --pixels --edition` replays an earlier walk to find visible detail changes. `browser … export` includes a Thrum WebGPU module for your own canvas. Prove rendering in the game. `preview` uses Three.js. In Thrum, `explore` uses `native … reach` and recordings to find terrain past playtests missed.

Use `pick` to identify a tree, then `keep`, `move`, `omit` or `release` to preserve the developer’s intent. `why` explains the ground and what it can support. `seek` suggests nearby alternatives without moving anything. `place` finds sites for the game’s own prefabs and encounters. Let older features constrain younger ones, then use `diff` to see what survived an edit. The [manual](../../../factory/scripts/grove/README.md) covers formats, package boundaries, evidence and known gaps.
