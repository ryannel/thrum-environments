# Three-leaf foamflower (Tiarella trifoliata) — Design

Upgrade three-leaf foamflower in `factory/scripts/grove/species/foamflower.mjs` (reusing `organ-mesh.mjs` for tiny 3D starry floret clusters).

Botanical anatomy to capture:
- Grounded basal rosette of scalloped, deeply 3-lobed (maple-like) photographic green leaves with dark bronze-purple central vein blotches on hairy-looking slender 3D petioles.
- Slender upright 3D flower stalks rising cleanly out of the rosette center.
- Airy, frothy panicles/racemes of real 3D tiny starry cream-white florets with delicate stamens on fine branched 3D pedicels (replacing flat painted spray cards) so close-ups show genuine 3D feathery sparkle just like gold-flower.png.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/foamflower.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
