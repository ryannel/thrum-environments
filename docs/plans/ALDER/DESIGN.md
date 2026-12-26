# Red alder (Alnus rubra) — Design

Upgrade red alder in `factory/scripts/grove/species/alder.mjs` (reusing `SHARED_HELPERS` and `organ-mesh.mjs`, keeping alder-specific 3D catkin/strobile and leaf helpers inside `species/alder.mjs`).

Botanical anatomy to capture:
- Smooth pale silver-grey trunks with horizontal lenticels and subtle lichen mottling, often leaning or double-stemmed on riverbanks, with 3-order collared branching (trunk -> ascending limb -> fine twig).
- Photographic doubly-serrated pleated alder leaves (derived from MIT macro scans, 7-row traced curved blades via broadleaf.mjs + LeafSpace) attached by real 3D petioles, replacing flat 2x2 synthetic leaf quads.
- Small hanging 3D woody cone-like strobiles (and/or early spring catkins) on short 3D stalks near outer twigs.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/alder.mjs` (keep sibling species files and shared pipeline files untouched; keep alder-specific 3D organ and sheet helpers inside `species/alder.mjs`, only placing genuinely cross-species primitives in `factory/scripts/grove/organ-mesh.mjs` to avoid parallel merge conflicts).
- Per-species photographic atlas (`SPECIES-PIPELINE`): may declare a dedicated 512×512 POT cutout `atlasGroups` entry in `species/alder.mjs` (`file: 'alder.cutout.png'`, `width: 512`, `height: 512`, `rgba8Mips: 1398101`, `blockMips: 349525` ≈ 0.33 MiB ASTC4x4, `cutout: true`, `sources: [...]` naming MIT inputs in `factory/environments/grove/sources/`, and `traceGrid: 2` when using traced 2×2 `env.leafForms`) with `foliageMat: 'alder'`, keeping full 21-species River Bend well within 64 MiB ASTC4x4 and 96 MiB mesh on Mac Metal without touching `../thrum-engine`.
- Keep all sources strictly MIT-compatible (derive photographic detail from `factory/environments/grove/sources/`).
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
