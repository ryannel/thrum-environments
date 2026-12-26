# Vision and scope — Procedural AAA Botanical Library

## Goal
Build a reusable, multi-biome procedural plant and tree system in `thrum-environments` where raw procedural ingredients (macro scans, bark/moss tiles) live locally in Git LFS so any species can always be built offline, and finished ready-to-use species kits (all stamp variations × 3 LODs + shared lossless PBR textures) are published into `thrum-assets` for reuse by game developers and as a verified cache.

## What this release delivers
1. **Per-species craft architecture**: Every species owns its module under `factory/scripts/grove/species/<id>.mjs`, reuses shared collared wood, `LeafSpace`, photographic atlas, and 3D sculpted organ primitives (`organ-mesh.mjs`), and passes `verify-species.mjs` with deterministic 6-panel macro close-up sheets.
2. **AAA Pacific Northwest species upgrade**: Bring the remaining 8 PNW species (`huckleberry`, `dogwood`, `alder`, `cedar`, `hemlock`, `bleedingheart`, `trillium`, `foamflower`) up to the visual craft bar proven by `docs/references/gold-salal.png`, `gold-maple.png`, `gold-flower.png`, and `gold-salmonberry.png`.
3. **Budget-proven multi-biome integration**: Prove the combined 21-species River Bend world on Thrum Metal strictly within the 64 MiB ASTC4x4 texture ceiling and 96 MiB mesh ceiling (0 clipped pixels, `flow: true`), and confirm zero regressions on Cinder Reach.

## How it will be judged
- **No synthetic shortcuts**: Any species that still uses flat `Math.sin` vector leaf silhouettes, X-crossed flower/berry billboards, pipe-stabbed wood forks, floating petioles/pedicels, or bare chopstick bases fails review.
- **Side-by-side macro parity**: Every species is judged from its deterministic 6-panel macro sheet (`v0`, `v1`, and raw atlas) opened beside the matching reference in `docs/references/`. Passing automated checks is necessary but never sufficient if the silhouette or close-up parts do not read as the real plant.
- **Engine & budget discipline**: Full 21-species River Bend cooks and renders cleanly on Thrum Metal within 64 MiB ASTC4x4 and 96 MiB mesh budgets. Engine gaps belong in `docs/thrum-issues.md`, never worked around by weakening visual gates.
- **MIT provenance**: Every source scan or generated texture remains MIT-compatible and reproducible offline.

## Out of scope for this release
- Changes inside `../thrum-engine` (track engine requests in `docs/thrum-issues.md`).
- Adding new non-PNW biome palettes beyond keeping the 10-archetype, 9-biome registry cleanly extensible.
