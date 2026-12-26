# Red alder (Alnus rubra) — Design

Upgrade red alder in `factory/scripts/grove/species/alder.mjs` (reusing `SHARED_HELPERS` and additive organ helpers in `organ-mesh.mjs`).

Botanical anatomy to capture:
- Smooth pale silver-grey trunks with horizontal lenticels and subtle lichen mottling, often leaning or double-stemmed on riverbanks, with 3-order collared branching (trunk -> ascending limb -> fine twig).
- Photographic doubly-serrated pleated alder leaves (derived from MIT macro scans, 7-row traced curved blades via broadleaf.mjs + LeafSpace) attached by real 3D petioles, replacing flat 2x2 synthetic leaf quads.
- Small hanging 3D woody cone-like strobiles (and/or early spring catkins) on short 3D stalks near outer twigs.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/alder.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
