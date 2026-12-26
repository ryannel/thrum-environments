# Architecture — Procedural AAA Botanical Species

| # | Module | What it's for | Needs |
|---|---|---|---|
| 1 | HUCKLEBERRY | Red huckleberry shrub reads as airy green zig-zag canes with delicate photographic foliage and glossy 3D ruby berries | |
| 2 | DOGWOOD | Red-osier dogwood reads as glossy crimson riparian canes with opposite photographic leaves and 3D creamy-white flower cymes | |
| 3 | ALDER | Red alder tree reads as pale lenticel-barked multi-order branching with photographic serrated leaves and woody catkins/cones | |
| 4 | CEDAR | Western redcedar reads as fluted cinnamon-barked trunks with collared drooping boughs and lush braided photographic scale foliage | |
| 5 | HEMLOCK | Western hemlock reads as scaly dark-barked trunks with a nodding leader and feathery flat-ranked needle sprays | |
| 6 | BLEEDINGHEART | Pacific bleeding heart reads as arching racemes of real 3D heart-shaped pink blossoms over lacy blue-green divided leaves | |
| 7 | TRILLIUM | Western trillium reads as crisp three-bract whorls topped by sculpted 3D three-petal white/blush flowers and golden stamens | |
| 8 | FOAMFLOWER | Three-leaf foamflower reads as scalloped mottled basal rosettes with airy racemes of 3D starry white florets | |
| 9 | PNW-INTEGRATION | Full 21-species River Bend and Cinder Reach build, deliver, and render on Thrum Metal within 64 MiB ASTC4x4 and 96 MiB mesh budgets | HUCKLEBERRY, DOGWOOD, ALDER, CEDAR, HEMLOCK, BLEEDINGHEART, TRILLIUM, FOAMFLOWER |

## Module ownership and boundaries

Each species module (`HUCKLEBERRY` through `FOAMFLOWER`) owns:
- Its per-species file `factory/scripts/grove/species/<id>.mjs` (spec, optional `atlasGroups` / slot painter, optional bespoke `grow(species, variant, lod, env, helpers)` override).
- Reusable 3D organ or photographic-sheet helpers added additively to `factory/scripts/grove/organ-mesh.mjs` when needed by that morphology (for example, 3D heart corollas, flat-topped cymes, alder catkins/cones, or single glossy berries).

Shared interfaces that stay stable across parallel builders:
- `factory/scripts/grove/species-registry.mjs`: `SPECIES`, `ATLAS_GROUPS`, `planPalette()`.
- `factory/scripts/grove/archetypes.mjs`: `SHARED_HELPERS` passed to any `species.grow()` override (`barkTube`, `growWoodStem`, `emitStalk`, `emitCurvedPedicel`, `sprayFrame`, `windTuple`, `slotRect`, `halfSlotRect`, `quarterSlotRect`, `defaultFourPanelForms`).
- `factory/scripts/grove/verify-species.mjs`: deterministic validation and macro-sheet capture contract.

`PNW-INTEGRATION` owns cross-species budget verification (verifying that any new per-species atlases still keep full 21-species River Bend under 64 MiB ASTC4x4 on Mac Metal) and golden-hour Thrum Metal stills for both River Bend and Cinder Reach.
