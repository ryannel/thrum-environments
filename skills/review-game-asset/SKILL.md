---
name: review-game-asset
description: Inspect exported game assets for visual quality before scaling a family, diagnosing a screenshot or judging a revision.
---

# Review a game asset

Find what breaks the illusion for a player standing next to the asset before you multiply it across a world.

Use `doctor` to locate game-owned materials and props. Confirm that edits to [named material recipes](../../factory/scripts/grove/README.md#share-a-biome-and-its-materials) leave placements intact. Check a surface on two slopes, including at a seam, and compare the selected variants with the device's measured budget.

When reviewing a species, request [all variants](../../docs/extending.md) and check the measured width under each panel. Revisit any joint in `sheets[].misses`. A replacement detail shows the nearest visible surface and can miss the intended organ. The software review shows base colour, vertex tint and cutout coverage. Confirm normal response, wind and grounding in the game.

Run [`craft prop`](../../factory/scripts/grove/README.md#inspect-an-asset-offline) before placing a game mesh. Read the contact polygon, check disconnected parts, and compare the pivot and silhouette of each supplied level. For foliage inspect both background colours. For ground and bark look at the middle joint of the repeat, then compare the two light directions. Keep geometry acceptance, visual review and rights decisions separate.

Review roughness, normal direction and emission under the fixed studio lights. For [lanterns](../../factory/scripts/grove/README.md#light-a-trail), check that every detail level keeps its light positions, colour, intensity and range. Inspect the cast light on the nearest wall and ground in play. Compare a second view with `propLights` turned off in Thrum to isolate glare and shadows.

Do not judge an asset from one wide shot or ask a broad question such as "does this tree look ok?" Broad questions invite vague approval and miss broken joins, synthetic textures, or crossed-card shortcuts hidden behind dusk lighting.

For [rocks and logs](../../factory/scripts/grove/README.md#take-a-rock-or-fallen-log), check `packed` in the `craft family` report for support at every level. Look end on at the fallen timber and along the main rock ridges. Compare both silhouette changes, then check the lighting and contact in motion.

Compare [stock props](../../factory/scripts/grove/README.md#take-a-trail-prop) across the recommended distances. Check the installed GLBs with `craft prop <name>`, including the far silhouette and the position of each light. Read the [transition sheets](../../factory/scripts/grove/README.md#compare-prop-levels) and inspect the angle with the lowest overlap in the game. A stock name alone cannot establish the rights to a game copy.

## Compare side-by-side against a gold-standard asset

Always render the candidate in the same inspection camera beside the closest existing gold-standard asset (`salal` for shrubs, `maple` or `fir` for trees, `flower` for blossoms/forbs). If the candidate looks visibly flatter, sparser, more geometric or more synthetic than the reference at the same distance, fail it and name the exact gap.

## Identify the parts of interest first

Before capturing images, list the specific places on this asset where procedural or hand-authored geometry fails most often. For plants and trees, include every applicable seam:

- **Ground contact**: trunk flare, buttress roots, sprawling stool base, rhizome or cushion skirt meeting sloped ground—flag saw-cut flat tube bottoms.
- **Wood-to-wood collars**: trunk-to-bough and cane-to-shoot forks, inspected **with foliage stripped** so bark swell, normal blending, facet count and bark grain continuity across the join cannot hide behind leaves.
- **Bark texture and grain flow**: whether ridges, peeling strips and lenticels look photographic and flow continuously from parent into branch without flat solid-colour plastic tubes, scale jumps or blocky pixels.
- **Organ realism and attachments**: trace every leaf blade, compound leaflet, frond, blossom and berry cluster from tip back to soil through a real 3D petiole, rachis, pedicel or scape. Flag any X-crossed billboard flower card, synthetic vector-painted leaf teeth, floating organ or stem piercing through thick wood.
- **Silhouette, crown volume and edge-on reads**: check side, three-quarter above and underside elevations for natural crooked branching and lush layered density rather than straight chopsticks in a vase or flat cards turning into thin lines.
- **LOD transitions and motion**: check the asset in place in the target renderer, in wind motion and across detail boundaries.

## Capture and judge each part separately

1. Capture the whole asset from multiple azimuths and elevations, then fill the frame (0.2–1.2 m span) with each part of interest from `model.tags.inspect` or explicit close-up cameras.
2. Inspect each close-up individually against one falsifiable question (for example: "Are the salmonberry blossoms sculpted 3D cupped petals with a sepal calyx, or flat intersecting quads?" or "Do the bark ridges swell and keep the same grain scale across the alder fork?").
3. Report confirmed defects first with the image path, part name and offending file/line, separate from unverified angles or remaining doubts. If a joint is hidden behind leaves, mark it unreviewed rather than passing it.

When handing a review to another agent, give it the candidate sheets, the gold-standard reference sheets, the parts list and the questions above—never your own conclusion that the asset looks good. Make reporting a failure as expected as reporting a pass.

[Capture tools](references/tools.md)
