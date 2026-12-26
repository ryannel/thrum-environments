# Shared Dynamic Per-Species Atlas & Material Pipeline — Design

Eliminate all `salmonberry` / `salmonberry-leaves` hardcoding across the shared grove pipeline so any species module `factory/scripts/grove/species/<id>.mjs` can declare its own photographic cutout `atlasGroups` entry, material ID, `traceGrid` leaf silhouettes, PBR roughness, backlit transmission, wind mask behavior, browser-fit texture priority, and MIT source dependencies with zero edits outside `species/<id>.mjs`.

## Declarative `species/<id>.mjs` contract

Each species module exports `spec`, optional `atlasGroups`, and optional `grow(species, variant, lod, env, helpers)`:

- `atlasGroups[groupId]`:
  - `file`: output texture filename in the kit directory (for example `'<id>.cutout.png'`).
  - `width`, `height`, `rgba8Mips`, `blockMips`, `cutout`: dimensions and mip-chain byte budgets (for a 512×512 POT RGBA cutout: `width: 512`, `height: 512`, `rgba8Mips: 1398101`, `blockMips: 349525` ≈ 0.33 MiB ASTC4x4, `cutout: true`).
  - `compile(dir)`: async compiler writing `join(dir, file)` strictly from MIT sources in `factory/environments/grove/sources/`.
  - `traceGrid` (optional positive integer, e.g. `2` for a 2×2 multi-stage leaf sheet): instructs `catalog.mjs`, `verify-species.mjs`, `thrum-assets.mjs`, `in-situ.mjs`, and tests to trace `leafForms` (`traceLeafAtlas(join(dir, file), traceGrid)`) into `env.leafForms`, and instructs `wind.mjs` to compute per-tile leaf-axis wind intervals.
  - `windGrid` (optional positive integer): explicit UV grid subdivision for `wind.mjs` per-tile wind intervals when `traceGrid` is omitted (defaults to `traceGrid` when present).
  - `sources` (optional `string[]`): MIT source IDs from `factory/environments/grove/sources/inputs.json` read by `compile(dir)` (may also be listed on `spec.sources`).
  - `priority` (optional number): texture downscaling priority for `browser-fit.mjs` (defaults to `3.55` for species cutout atlases).
  - `material` (optional string): explicit glTF material key when different from `file.replace(/\.cutout\.png$/, '')` and `spec.foliageMat`.
- `spec`:
  - `atlas`: ordered list of `ATLAS_GROUPS` keys (with `spec.atlas[0]` as primary foliage atlas).
  - `foliageMat` (plus optional `accentMat`, `woodMat`): glTF material IDs emitted on `Model` parts.
  - `roughness`: `{ foliage, wood?, accent? }`.
  - `transmission`: `[r, g, b, strength]` backlit foliage transmission tuple.
  - `sources` (optional `string[]`): additional MIT source IDs required when building the species family.

Migrate `factory/scripts/grove/species/salmonberry.mjs` onto this exact contract (`traceGrid: 2` and `sources: ['salal', 'flush', 'patina', 'notch']` on `atlasGroups['salmonberry-leaves']`) so `salmonberry` requires zero special cases in shared files.

## Shared pipeline mechanisms to generalize

1. **`factory/scripts/grove/gltf.mjs`**:
   - Remove hardcoded `salmonberry: 'salmonberry'` from `cutouts`.
   - In `describe(material)`, dynamically resolve any cutout material declared in `ATLAS_GROUPS` (`cutout: true`, matching `group.material`, `group.file.replace(/\.cutout\.png$/, '')`, or `groupId`) or referenced as `sp.foliageMat` / cutout `sp.accentMat` in `SPECIES` (including species added at runtime via `registerAtlasGroup()` / `registerSpecies()`) to `{ base: group.file, sides: true, mask: true, rough: sp?.roughness?.foliage ?? group.rough ?? 0.84 }`. Continue throwing `Missing material <id>` for unknown materials.

2. **`factory/scripts/grove/catalog.mjs`** (aligned with `verify-species.mjs` and `thrum-assets.mjs`):
   - Remove `salmonForms` and hardcoded `'salmonberry-leaves'` / `kind === 'salmonberry'`.
   - After compiling `missingPnw` atlases, trace `traceLeafAtlas(join(dir, primary.file), primary.traceGrid ?? 2)` once per unique `(file, grid)` for every species whose primary atlas declares `traceGrid` (or `sp.compound === 'trifoliate'`), and pass `env = { leafForms }` into `growSpecies(kind, id, lod, env)`.

3. **`factory/scripts/grove/wind.mjs`**:
   - Remove `'salmonberry'` from `free` and `intervals()`.
   - Dynamically admit all species cutout materials from `SPECIES` / `ATLAS_GROUPS` in `motionMasks()`.
   - In `intervals(name, uv)`, resolve `side = group.windGrid ?? group.traceGrid` dynamically for species cutout materials (alongside `'salal'` -> `2` and `'willow'` -> `1`) so traced multi-panel leaf sheets flex along each tile's exposed blade axis while cutout sheets without `windGrid` / `traceGrid` fall through cleanly to `_WIND` vertex tip weights.

4. **`factory/scripts/grove/banks.mjs`**:
   - Remove `salmonberry: .79` from the static `rough` table in `residentStand()`.
   - Keep static shared material roughness values (`pnwbark: .86`, `pnwleaves: .79`, `pnwforbs: .74`, etc.) intact, and resolve species-specific materials dynamically from `SPECIES` (`sp.roughness?.foliage`, `sp.roughness?.accent`, `sp.roughness?.wood`) before falling back to `.87`.

5. **`factory/scripts/grove/exhibit.mjs` and `factory/scripts/grove/in-situ.mjs`**:
   - In `exhibit.mjs`, remove `salmonberry: [.34, .66, .86, .28]` from `foliageTransmission`; keep shared `'pnw-leaves'` and `'pnw-forbs'` defaults and populate per-species cutout texture keys (`identify(group.file)`) from `group.transmission ?? sp.transmission`.
   - In `in-situ.mjs`, ensure `growInSituHeroTree()`, `growInSitu()`, and `emitSpatialBatches()` dynamically support species-declared `foliageMat` / `accentMat` on hero trees (`cedar`, `alder`, `hemlock`) and nurse flora: auto-create `parts[surf.material]`, supply traced `leafForms` in `treeEnv` when a hero tree's primary atlas uses `traceGrid`, check for the hero tree's actual foliage texture file in `root` rather than requiring `pnw-leaves.cutout.png`, and derive `emitSpatialBatches` `style[mat]` from `SPECIES` / `ATLAS_GROUPS` for species cutout materials.

6. **`factory/scripts/grove/browser-fit.mjs`**:
   - Remove `'salmonberry': 3.55` from static `priority`.
   - Derive priority for dynamic `ATLAS_GROUPS` entries by `identify(group.file)` as `group.priority ?? (group.cutout ? 3.55 : 3.65)` while preserving static shared entries (`'pnw-leaves'`, `'pnw-forbs'`, `'pnw-bark'`, `'pnw-bark-normal'`).

7. **`factory/scripts/grove/recipe.mjs` and `factory/scripts/grove/components.mjs`**:
   - Remove `s.id === 'salmonberry' ? ...` from `recipe.mjs`, and merge `families.json` with `SPECIES` so `families.json` never overwrites species-declared `sources` or `variants`: each species' `families[s.id].assets` is the deduplicated union of `baseFamilies[s.id]?.assets ?? ['bark', 'drift', 'moss']`, `s.sources ?? []`, and `s.atlas.flatMap(a => ATLAS_GROUPS[a]?.sources ?? [])`.
   - Derive per-species `recipes[id]` entries in `components.mjs` from `SPECIES` so `catalogFiles()` needs zero edits when species modules change.

8. **`factory/scripts/grove/botanical-archetypes.test.mjs`** (and `botanical-atlas.mjs` cleanup):
   - Remove unused `compileSalmonberryAtlas` from `botanical-atlas.mjs` (or avoid any hardcoded salmonberry logic in the shared runtime files: `gltf.mjs`, `catalog.mjs`, `wind.mjs`, `banks.mjs`, `exhibit.mjs`, `browser-fit.mjs`, `recipe.mjs` must contain zero occurrences of `salmonberry`).
   - Replace hardcoded atlas lists (`['pnw-bark', 'pnw-forbs', 'pnw-leaves', 'salmonberry-leaves']`), `id === 'salmonberry' ? { leafForms: salmonForms } : null`, and `treeParts.pnwleaves` assertions in `botanical-archetypes.test.mjs` with dynamic discovery from `SPECIES` and `ATLAS_GROUPS`.
   - Add an automated test in `botanical-archetypes.test.mjs` that registers a temporary 512×512 cutout `atlasGroups` entry + species (`foliageMat`, `traceGrid: 2`, `sources`, `roughness`, `transmission`) and verifies `compilePnwAtlases`, `describe`, `field`, `webFit`, `recipe.mjs` MIT sources, `growInSituHeroTree`, and glTF validation end-to-end.

## Constraints and boundaries
- Do not modify `../thrum-engine`.
- Do not raise the 64 MiB ASTC4x4 texture ceiling or 96 MiB mesh ceiling.
- Keep all source assets strictly MIT-compatible (`assets.lock.json` / `factory/environments/grove/sources/inputs.json`).
- Do not modify the 8 target species files (`huckleberry.mjs`, `dogwood.mjs`, `alder.mjs`, `cedar.mjs`, `hemlock.mjs`, `bleedingheart.mjs`, `trillium.mjs`, `foamflower.mjs`) in this module so parallel species builders start from a clean baseline.
