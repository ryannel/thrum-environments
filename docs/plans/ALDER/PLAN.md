# ALDER plan

## WP1 Upgrade Red alder (Alnus rubra) to AAA botanical craft
Work isolated inside `factory/scripts/grove/species/alder.mjs` (keeping alder-specific 3D organ sculptors and any 512×512 photographic `atlasGroups` compiler inside `species/alder.mjs` to avoid parallel merge conflicts). Run `node factory/scripts/grove/verify-species.mjs alder --out .orchestrate/evidence/alder` to iterate on macro sheets and compare side by side against docs/references/gold-maple.png (for broadleaf tree branching, bark collars, and crown volume) and docs/references/gold-salal.png (for photographic leaf detail).
