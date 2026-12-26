# Pacific bleeding heart (Dicentra formosa) — Design

Upgrade Pacific bleeding heart in `factory/scripts/grove/species/bleedingheart.mjs` (adding a reusable 3D pendant heart-corolla sculptor to `organ-mesh.mjs`).

Botanical anatomy to capture:
- Grounded basal rhizome mound producing lush arching blue-green glaucous fern-like divided leaves on slender 3D petioles (photographic/textured cuticle, layered natural rosette).
- Gracefully arching leafless pink-tinted 3D flower scapes rising above the foliage.
- Real 3D sculpted pendant heart-shaped rosy-pink blossoms (paired puffed outer spurs + protruding cream-white inner petal drop!) hanging from delicate curved 3D pedicels along each arching raceme — replacing flat 2D flower cards completely.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/bleedingheart.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
