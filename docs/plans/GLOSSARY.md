# Glossary

- **Macro sheet**: The 6-panel deterministic PNG emitted by `verify-species.mjs` / `macro-inspect.mjs` showing side, elevated 3/4, underside, and three named `tags.inspect` close-up frames (including bare-wood collar frames with cutouts hidden).
- **Gold reference**: A committed macro sheet in `docs/references/` (`gold-salal.png`, `gold-maple.png`, `gold-flower.png`, `gold-salmonberry.png`) that defines the visual bar for foliage density, bark/wood joins, and 3D sculpted organs.
- **Species module**: The self-contained file `factory/scripts/grove/species/<id>.mjs` that owns one species' declarative spec, optional custom atlas compiler, and optional bespoke `grow()` override.
- **Collared fork**: A wood-to-wood branch join built with `growWoodStem()` (`shoot-junction.mjs:socket()` + swollen compression collar + `combCollar()` parent-normal blending) and verified by `growthEvidence()` (`unverified === 0`).
- **3D organ**: True 3D sculpted flowers, berries, bracts, catkins, cones, or compound leaflets built with `organ-mesh.mjs` and connected via real 3D petioles or curved Bezier pedicels (never X-crossed billboards).
- **Species gate**: Running `node factory/scripts/grove/verify-species.mjs <id> --out <dir>` and passing glTF validation, topology (0 opposing/inverted/degenerate), bearing, collared junctions, monotonic LOD reduction, root wind pinning, and silhouette continuity.

### Atlas group

A named texture-compilation entry in `ATLAS_GROUPS` (declared via `atlasGroups` in a **species module** or `registerAtlasGroup()`) specifying one output atlas file, its pixel dimensions and mip-chain byte budgets (`rgba8Mips`, `blockMips`), its `cutout` flag, its async MIT-backed `compile(dir)` builder, and optional `traceGrid`, `windGrid`, `sources`, `priority`, `material`, `rough`, and `transmission` metadata.

- **Not:**
  - **Species module**: a species module (`species/<id>.mjs`) owns one plant species as a whole and may declare or reference one or more atlas groups alongside its `spec` and optional `grow()` override.
- **Proposed:** by the planner, 2026-12-26. Not yet agreed by the user.
