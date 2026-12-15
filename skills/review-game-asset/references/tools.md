# Inspection

Run `node tools/grove.mjs review sorrel sorrel-1` from the game, substituting a family name or brief and the model IDs. The Three.js studio imports the actual GLBs. It saves viewpoints, silhouettes and close inspection frames under `build/grove/review`.

Camera yaw alone cannot show an underside. The [manual](../../../factory/scripts/grove/README.md) describes custom inspection points and the separate game replay. For a suspect plant, stone or surface in Thrum, `trace` turns a frame and a point into an ID estimate and suggested views. `retakes` separates review and stress cameras for comparing builds. `footing` finds a tree at risk of floating on a slope. Check what each view actually reveals.
