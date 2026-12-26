# Architecture — Procedural AAA Botanical Species

| # | Module | What it's for | Needs |
|---|---|---|---|
| 1 | SPECIES-PIPELINE | Shared grove pipeline discovers per-species photographic leaf atlases, cutout materials, wind, PBR traits, and MIT sources automatically from each species module | |
| 2 | HUCKLEBERRY | Red huckleberry shrub reads as airy green zig-zag canes with delicate photographic foliage and glossy 3D ruby berries | SPECIES-PIPELINE |
| 3 | DOGWOOD | Red-osier dogwood reads as glossy crimson riparian canes with opposite photographic leaves and 3D creamy-white flower cymes | SPECIES-PIPELINE |
| 4 | ALDER | Red alder tree reads as pale lenticel-barked multi-order branching with photographic serrated leaves and woody catkins/cones | SPECIES-PIPELINE |
| 5 | CEDAR | Western redcedar reads as fluted cinnamon-barked trunks with collared drooping boughs and lush braided photographic scale foliage | SPECIES-PIPELINE |
| 6 | HEMLOCK | Western hemlock reads as scaly dark-barked trunks with a nodding leader and feathery flat-ranked needle sprays | SPECIES-PIPELINE |
| 7 | BLEEDINGHEART | Pacific bleeding heart reads as arching racemes of real 3D heart-shaped pink blossoms over lacy blue-green divided leaves | SPECIES-PIPELINE |
| 8 | TRILLIUM | Western trillium reads as crisp three-bract whorls topped by sculpted 3D three-petal white/blush flowers and golden stamens | SPECIES-PIPELINE |
| 9 | FOAMFLOWER | Three-leaf foamflower reads as scalloped mottled basal rosettes with airy racemes of 3D starry white florets | SPECIES-PIPELINE |
| 10 | PNW-INTEGRATION | Full 21-species River Bend and Cinder Reach build, deliver, and render on Thrum Metal within 64 MiB ASTC4x4 and 96 MiB mesh budgets | HUCKLEBERRY, DOGWOOD, ALDER, CEDAR, HEMLOCK, BLEEDINGHEART, TRILLIUM, FOAMFLOWER |

## Module ownership and boundaries

`SPECIES-PIPELINE` runs first and owns removing every `salmonberry` / `salmonberry-leaves` special case from the shared grove runtime and test suite (`gltf.mjs`, `catalog.mjs`, `wind.mjs`, `banks.mjs`, `exhibit.mjs`, `in-situ.mjs`, `browser-fit.mjs`, `recipe.mjs`, `components.mjs`, `species/salmonberry.mjs`, and `botanical-archetypes.test.mjs`) so all shared files discover per-species `atlasGroups`, cutout materials, `traceGrid` leaf silhouettes, roughness, transmission, wind behavior, browser-fit priority, and MIT source inputs dynamically from `SPECIES` and `ATLAS_GROUPS`.

Each species module (`HUCKLEBERRY` through `FOAMFLOWER`) depends on `SPECIES-PIPELINE:WP1` and owns:
- Its isolated per-species file `factory/scripts/grove/species/<id>.mjs`: declarative `spec`, optional per-species 512×512 POT photographic `atlasGroups` (`file: '<id>.cutout.png'`, `width: 512`, `height: 512`, `rgba8Mips: 1398101`, `blockMips: 349525` ≈ 0.33 MiB ASTC4x4 on Mac Metal, `cutout: true`, `sources: [...]` naming MIT inputs in `factory/environments/grove/sources/`, and `traceGrid: 2` when using traced 2×2 `env.leafForms`), optional bespoke `grow(species, variant, lod, env, helpers)` override, and any species-specific 3D organ sculptors or photographic sheet helpers.
- Minimizing parallel merge conflicts: keep species-specific 3D organ helpers (such as bleeding-heart pendant corollas, dogwood cymes, alder catkins/strobiles, huckleberry single ruby berries, trillium 3-merous blossoms, foamflower raceme florets, or conifer seed cones) inside `factory/scripts/grove/species/<id>.mjs`; only place genuinely shared cross-species primitives in `factory/scripts/grove/organ-mesh.mjs`, and make zero edits to sibling `species/*.mjs` files or shared pipeline files.

Shared interfaces and fixed budgets across parallel builders:
- `factory/scripts/grove/species-registry.mjs`: `SPECIES`, `ATLAS_GROUPS`, `registerAtlasGroup()`, `registerSpecies()`, `planPalette()`.
- `factory/scripts/grove/archetypes.mjs`: `SHARED_HELPERS` passed to any `species.grow()` override (`barkTube`, `growWoodStem`, `emitStalk`, `emitCurvedPedicel`, `sprayFrame`, `windTuple`, `slotRect`, `halfSlotRect`, `quarterSlotRect`, `defaultFourPanelForms`).
- `factory/scripts/grove/organ-mesh.mjs`: reusable cross-species primitives (`extractBotanicalSheet`, `prepareBarkStudy`, `composePhotographicLeafSheet`, `sculptFlower`, `sculptAggregateBerry`, `sculptTrifoliateLeaf`).
- `factory/scripts/grove/verify-species.mjs`: deterministic validation and 6-panel macro-sheet capture contract.
- Device & license boundaries: 8 dedicated 512×512 POT leaf cutout atlases add ~2.67 MiB ASTC4x4 total (8 × 349,525 bytes), staying well inside the fixed 64 MiB ASTC4x4 texture ceiling and 96 MiB mesh ceiling; all source textures stay MIT-compatible (`assets.lock.json`), and `../thrum-engine` is never modified.

`PNW-INTEGRATION` depends on all 8 species modules and owns cross-species budget verification (proving full 21-species River Bend stays strictly within 64 MiB ASTC4x4 and 96 MiB mesh on Mac Metal) and golden-hour Thrum Metal stills for both River Bend and Cinder Reach.
