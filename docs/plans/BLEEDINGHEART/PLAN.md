# BLEEDINGHEART plan

## WP1 Upgrade Pacific bleeding heart (Dicentra formosa) to AAA botanical craft
Work isolated inside `factory/scripts/grove/species/bleedingheart.mjs` (keeping bleeding-heart-specific 3D organ sculptors and any 512×512 photographic `atlasGroups` compiler inside `species/bleedingheart.mjs` to avoid parallel merge conflicts). Run `node factory/scripts/grove/verify-species.mjs bleedingheart --out .orchestrate/evidence/bleedingheart` to iterate on macro sheets and compare side by side against docs/references/gold-flower.png (for real 3D sculpted flowers and raceme posture) and docs/references/gold-salal.png (for photographic foliage craft).
