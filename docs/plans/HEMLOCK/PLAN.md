# HEMLOCK plan

## WP1 Upgrade Western hemlock (Tsuga heterophylla) to AAA botanical craft
Work isolated inside `factory/scripts/grove/species/hemlock.mjs` (keeping hemlock-specific 3D organ sculptors and any 512×512 photographic `atlasGroups` compiler inside `species/hemlock.mjs` to avoid parallel merge conflicts). Run `node factory/scripts/grove/verify-species.mjs hemlock --out .orchestrate/evidence/hemlock` to iterate on macro sheets and compare side by side against docs/references/gold-maple.png (for collared branching & bark continuity) and docs/references/gold-salal.png (for photographic texture depth).
