# Red huckleberry (Vaccinium parvifolium) — Design

Upgrade red huckleberry in `factory/scripts/grove/species/huckleberry.mjs` (reusing `SHARED_HELPERS` and additive helpers in `organ-mesh.mjs`).

Botanical anatomy to capture:
- Slender, angular, bright green-olive zig-zagging primary canes and fine airy lateral twigs with collared forks and continuous bark texture (woody brown only at older lower root collar, fresh green above).
- Small, delicate, translucent bright-green deciduous oval leaves on fine 3D petioles with natural LeafSpace spacing (photographic macro cuticle derived from MIT scans in `factory/environments/grove/sources/`, not synthetic Math.sin curves).
- Single plump glossy translucent ruby-red 3D berries (with 5-point calyx crown at the distal end, not aggregate drupelets) hanging individually on delicate curved 3D pedicels from twig undersides.
- Grounded crooked multi-stem stool (no bare chopstick bundle).

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/huckleberry.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
