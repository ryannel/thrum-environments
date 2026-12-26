# Western redcedar (Thuja plicata) — Design

Upgrade western redcedar in `factory/scripts/grove/species/cedar.mjs` (reusing `SHARED_HELPERS` and photographic/relief foliage studies).

Botanical anatomy to capture:
- Deeply fluted, buttressed root-flared trunks with fibrous reddish-cinnamon stringy bark transitioning smoothly into collared J-sweeping drooping boughs.
- Lush, drooping braided flat sprays of scale-like cedar foliage with photographic macro texture depth (warm golden-lime sunlit outer tips over deep emerald inner sprays), clothing boughs cleanly all the way to the tips and apex without pancake tiers or bare needle spikes.
- Optional subtle small 3D cedar seed cones along upper outer sprays at LOD 0.

## Interfaces and constraints
- Own file: `factory/scripts/grove/species/cedar.mjs` (keep sibling species files untouched).
- Reusable 3D organ or photographic sheet primitives may be added additively to `factory/scripts/grove/organ-mesh.mjs`.
- Keep all sources MIT-compatible (derive photographic detail from `factory/environments/grove/sources/` or MIT-safe scans).
- Respect texture budgets: prefer reusing packed slots in `pnw-leaves.cutout.png` / `pnw-forbs.cutout.png` or, if adding a dedicated 512x512 POT leaf atlas group, verify via `planPalette()` that total 21-species River Bend stays within 64 MiB ASTC4x4 on Mac Metal.
- Always record at least 3 targeted `model.tags.inspect` close-up cameras (including bare-wood collar close-ups on woody species and unobstructed 3D organ close-ups on flowering/fruiting species).
