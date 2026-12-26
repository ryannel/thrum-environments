# Western hemlock (Tsuga heterophylla) — Design

Upgrade western hemlock in `factory/scripts/grove/species/hemlock.mjs` (reusing `SHARED_HELPERS` and `organ-mesh.mjs`, keeping hemlock-specific needle-spray and pendant cone helpers inside `species/hemlock.mjs`).

Botanical anatomy to capture:
- Dark purplish-brown scaly-furrowed trunk with its signature gracefully nodding drooping apex leader.
- Fine feathery horizontal-to-drooping boughs with collared trunk joins and flat-ranked irregular-length needle sprays (rich photographic micro-texture, fresh bright chartreuse spring tips over deep shade-tolerant green needles).
- Small pendant 3D hemlock cones hanging cleanly from fine outer twig tips at LOD 0.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/hemlock.mjs` (keep sibling species files and shared pipeline files untouched; keep hemlock-specific 3D cone and spray-sheet helpers inside `species/hemlock.mjs`, only placing genuinely cross-species primitives in `factory/scripts/grove/organ-mesh.mjs` to avoid parallel merge conflicts).
- Per-species photographic atlas (`SPECIES-PIPELINE`): may declare a dedicated 512×512 POT cutout `atlasGroups` entry in `species/hemlock.mjs` (`file: 'hemlock.cutout.png'`, `width: 512`, `height: 512`, `rgba8Mips: 1398101`, `blockMips: 349525` ≈ 0.33 MiB ASTC4x4, `cutout: true`, `sources: [...]` naming MIT inputs in `factory/environments/grove/sources/`, plus `traceGrid: 2` or `windGrid` as appropriate) with `foliageMat: 'hemlock'`, keeping full 21-species River Bend well within 64 MiB ASTC4x4 and 96 MiB mesh on Mac Metal without touching `../thrum-engine`.
- Keep all sources strictly MIT-compatible (derive photographic detail from `factory/environments/grove/sources/`).
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
