# Development map

A game owns its recipes, placement overrides and movement budgets. This repository owns the reusable logic. [Thrum Assets](https://github.com/ryannel/thrum-assets) owns the source pack. [Valley Showcase](https://github.com/ryannel/valley-showcase) consumes a released installer. The engine is a separate build dependency for runtime review.

## Where to change behavior

| Capability | Start here |
| --- | --- |
| CLI and game discovery | [Command router](../factory/scripts/grove/cli.mjs) · [Project](../factory/scripts/grove/project.mjs) |
| Agent guidance | [Game-local skills](../skills) |
| Source packs | [Resolver](../cli/assets.mjs) · [Version lock](../assets.lock.json) |
| Families and material production | [Recipes](../factory/environments/grove/recipes) · [Catalogue](../factory/scripts/grove/catalog.mjs) · [Materials](../factory/scripts/grove/materials.mjs) |
| Terrain and structures | [Survey](../factory/scripts/grove/survey.mjs) · [Terrain](../factory/scripts/world/terrain.mjs) · [Earthworks](../factory/scripts/grove/earthworks.mjs) |
| Biomes and population | [Habitat](../factory/scripts/world/habitat.mjs) · [Ecology](../factory/scripts/grove/ecology.mjs) · [Placement](../factory/scripts/grove/placement.mjs) |
| Optimization and review | [Budget checks](../factory/scripts/grove/production.mjs) · [Contacts](../factory/scripts/grove/contacts.mjs) · [Motion](../factory/scripts/grove/continuity.mjs) |
| Providers | [Nano Banana](../factory/scripts/nano_banana) · [Blender](../factory/scripts/grove/fuse.py) · [Tripo mesh import](../factory/scripts/grove/windbreak.mjs) |
| Adapters | [Thrum](../factory/scripts/grove/thrum-game) · [Godot](../factory/scripts/grove/godot) |
| Distribution | [Packager](../factory/scripts/grove/bundle.mjs) · [Installer](../factory/scripts/grove/distribution/install.mjs) |

The internal `factory/scripts/grove` path and `grove.json` format keep existing project launchers and recipes compatible. The example recipes are a fixed starter set. Editing a showcase game does not change the templates.

## Make a release

Use Node 24, npm, Git, curl, tar and Python 3. Run `npm run setup`, `npm test` and `npm run bundle`. The latter prints the installer path, archive path, revision and SHA-256. The packaged runtime includes the pinned source material for offline reuse. A game needs no checkout of this repository or of the source library.

Run the [clean host tests](verification.md#repeat-the-host-exercise). Keep engine-specific evidence labelled. Publish the archive and its checksum beside a version tag. Update the game’s version lock only after verification. Do not commit generated runtime directories, captured provider requests, private references or credentials.
