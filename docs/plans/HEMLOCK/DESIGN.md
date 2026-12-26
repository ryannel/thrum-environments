# Western hemlock (Tsuga heterophylla) — Design

Upgrade western hemlock in `factory/scripts/grove/species/hemlock.mjs` (reusing `SHARED_HELPERS`).

Botanical anatomy to capture:
- Dark purplish-brown scaly-furrowed trunk with its signature gracefully nodding drooping apex leader.
- Fine feathery horizontal-to-drooping boughs with collared trunk joins and flat-ranked irregular-length needle sprays (rich photographic micro-texture, fresh bright chartreuse spring tips over deep shade-tolerant green needles).
- Small pendant 3D hemlock cones hanging cleanly from fine outer twig tips at LOD 0.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/hemlock.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
