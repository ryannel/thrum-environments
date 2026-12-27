---
name: build-asset-family
description: Turn a reference, biome brief or art direction into a reproducible family of game assets. Use for procedural variation, pipeline experiments and reusable production tools.
---

# Build an asset family

A creator should be able to say “make this forest older” or switch to an arid, alpine, tropical or alien biome and get a believable family from the same reusable generators.

Choose the approach. Use judgment for art direction and scripts for repetition. [Tools and access](references/tools.md) describes the options available here.

Thrum comes first. Keep sources portable. Show how the family looks and performs from the player's perspective.

Check `doctor` and `list` for existing game extensions. For reusable ground art, [pin a named material](../../factory/scripts/grove/README.md#share-a-biome-and-its-materials) in `world/materials`. Inspect the layer on two slopes and confirm that a paint edit preserves placements.

Use [`craft`](../../factory/scripts/grove/README.md#inspect-an-asset-offline) to prepare a square four-organ study, inspect a tile under opposing lights or test a prop before embedding it. Check the exported levels and support, then keep the selected sheets alongside a representative player view. Private iteration needs no release record. Never infer a licence from a filename or an image generator.

For [stone and timber](../../factory/scripts/grove/README.md#take-a-rock-or-fallen-log), take the shared collection with `stamp rock` or one form with `stamp windthrow 5`. Keep the licence. Use `craft family` to examine the packed outputs and their change of detail.

For [stock trail props](../../factory/scripts/grove/README.md#take-a-trail-prop), use `prop <id>` for a standalone product. Review its six panels, inspect all three levels and [both silhouette changes](../../factory/scripts/grove/README.md#compare-prop-levels) and check the licence. Use `--as name` only to add a game-owned copy.

## AAA botanical craft standards

Match or beat the repository's gold-standard assets (`salal`, `maple`, `flower`, `fir`) before scaling any new family into a world:

- **Use real photographic or Nano Banana organ studies, not code-painted leaves**: leaf atlases need genuine micro-venation, matte cuticle grain, and 3–4 natural age/damage variants (mature, young flush, aged patina, insect-notched) processed with clean background matting and edge bleed (`organ-mesh.mjs`). Do not ship `Math.sin()` vector-drawn leaves or flat tint-multiplied pipes for hero flora.
- **Sculpt real 3D organs**: build flowers with cupped 3D petals, 3D calyx sepals and stamens (`organ-mesh.mjs` `sculptFlower`), aggregate berries with clustered 3D drupelets (`sculptAggregateBerry`), and curved multi-row traced leaf blades (`broadleaf.mjs` + `LeafSpace`) matching the species' real botany (such as trifoliate compound leaves on salmonberry). Do not use X-crossed billboard cards for hero blossoms or fruit.
- **Grow organic, connected woody structure**: connect branches through `shoot-junction.mjs` collared joins (normal-blended and swollen, not raw pipes poked into cylinders), match bark grain scale across forks (`taperUV`) using gnarled high-contrast bark textures, and give canes crooked internode rhythm and sprawling volume rather than straight radiating bundles.
- **Prove one species close up before multiplying**: isolate each species in `factory/scripts/grove/species/<id>.mjs` (see the [extending guide](../../docs/extending.md)), record `model.tags.inspect` cameras and `model.tags.junctions`, run `node factory/scripts/grove/verify-species.mjs <id> --out <dir>`, and [review the exported asset](../review-game-asset/SKILL.md) side-by-side with [docs/references/](../../docs/references/README.md) before expanding across a biome.

The test of reuse is whether another agent can rebuild and vary it offline from local Git LFS ingredients in `factory/environments/grove/sources/`. Leave the selected inputs, recipe, relevant seeds and versions, rebuild command and evidence with the asset. Once verified, publish finished ready-to-use kits (quantized glTF 2.0 + shared lossless PBR textures + preview sheet) to `../thrum-assets` with `node factory/scripts/grove/publish-asset.mjs <id> --out ../thrum-assets` — keep raw procedural ingredients out of `thrum-assets`.

Public Thrum Assets need MIT-compatible provenance through every input (`assets.lock.json` and `factory/environments/grove/sources/rights.json`). Keep uncertain material out of the library and carry the MIT notice into distributions using the pack.
