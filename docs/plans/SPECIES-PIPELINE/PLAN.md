# SPECIES-PIPELINE plan

## WP1 Make the shared grove pipeline discover per-species photographic atlases and materials dynamically
Generalize `gltf.mjs`, `catalog.mjs`, `wind.mjs`, `banks.mjs`, `exhibit.mjs`, `in-situ.mjs`, `browser-fit.mjs`, `recipe.mjs`, `components.mjs`, and `botanical-archetypes.test.mjs` to read per-species `atlasGroups`, cutout materials, `traceGrid` leaf silhouettes, roughness, transmission, wind grids, priorities, and MIT `sources` dynamically from `SPECIES` and `ATLAS_GROUPS`, and migrate `species/salmonberry.mjs` to declare `traceGrid: 2` and `sources: ['salal','flush','patina','notch']` so zero `salmonberry` references remain in the 7 shared runtime files. Leave the 8 target species modules untouched for their parallel builders.
