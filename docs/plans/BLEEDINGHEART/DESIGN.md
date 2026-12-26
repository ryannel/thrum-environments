# Pacific bleeding heart (Dicentra formosa) — Design

Upgrade Pacific bleeding heart in `factory/scripts/grove/species/bleedingheart.mjs` (reusing `SHARED_HELPERS` and `organ-mesh.mjs`, keeping bleeding-heart-specific 3D pendant heart-corolla and divided-leaf helpers inside `species/bleedingheart.mjs`).

Botanical anatomy to capture:
- Grounded basal rhizome mound producing lush arching blue-green glaucous fern-like divided leaves on slender 3D petioles (photographic/textured cuticle, layered natural rosette).
- Gracefully arching leafless pink-tinted 3D flower scapes rising above the foliage.
- Real 3D sculpted pendant heart-shaped rosy-pink blossoms (paired puffed outer spurs + protruding cream-white inner petal drop!) hanging from delicate curved 3D pedicels along each arching raceme — replacing flat 2D flower cards completely.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/bleedingheart.mjs` (keep sibling species files and shared pipeline files untouched; keep bleeding-heart-specific 3D heart-corolla and sheet helpers inside `species/bleedingheart.mjs`, only placing genuinely cross-species primitives in `factory/scripts/grove/organ-mesh.mjs` to avoid parallel merge conflicts).
- Per-species photographic atlas (`SPECIES-PIPELINE`): may declare a dedicated 512×512 POT cutout `atlasGroups` entry in `species/bleedingheart.mjs` (`file: 'bleedingheart.cutout.png'`, `width: 512`, `height: 512`, `rgba8Mips: 1398101`, `blockMips: 349525` ≈ 0.33 MiB ASTC4x4, `cutout: true`, `sources: [...]` naming MIT inputs in `factory/environments/grove/sources/`, plus `traceGrid: 2` or `windGrid` as appropriate) with `foliageMat: 'bleedingheart'`, keeping full 21-species River Bend well within 64 MiB ASTC4x4 and 96 MiB mesh on Mac Metal without touching `../thrum-engine`.
- Keep all sources strictly MIT-compatible (derive photographic detail from `factory/environments/grove/sources/`).
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
