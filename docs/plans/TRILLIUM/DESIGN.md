# Western trillium (Trillium ovatum) — Design

Upgrade western trillium in `factory/scripts/grove/species/trillium.mjs` (reusing `sculptFlower` / additive 3D sepal+petal+stamen helpers in `organ-mesh.mjs`).

Botanical anatomy to capture:
- Smooth upright fleshy green-burgundy 3D stem emerging from grounded soil/duff collar.
- A crisp 3-fold whorl of broad diamond-ovate photographic green bracts radiating at 120 degrees directly from the upper stem node, with realistic pleated arcuate venation and organic surface droop.
- A real 3D sculpted blossom seated above the bract whorl on a short 3D pedicel: 3 pointed green calyx sepals alternating with 3 silky undulating white (or rose-blushed on older variant 1!) 3D petals, plus 6 connected 3D golden-yellow stamens and central pale pistil.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/trillium.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
