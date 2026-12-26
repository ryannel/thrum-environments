# Red-osier dogwood (Cornus sericea) — Design

Upgrade red-osier dogwood in `factory/scripts/grove/species/dogwood.mjs` (reusing `SHARED_HELPERS` and additive 3D cyme helpers in `organ-mesh.mjs`).

Botanical anatomy to capture:
- Glossy crimson-red arching riparian canes with pale transverse lenticels and collared opposite lateral forks.
- Strictly opposite pairs of photographic ovate leaves with deep arcuate curving veins and subtle autumn-crimson tip blush on real 3D petioles, staged via LeafSpace.
- True 3D flat-topped creamy-white flower cymes (replacing the current 2-card X-crossed cyme cutout!) composed of branched 3D pedicels topped with clustered tiny 4-petal 3D florets and golden stamens.
- Grounded spreading riparian thicket stool with low leafy suckers.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/dogwood.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
