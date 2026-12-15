# What the screenshots show

The [gallery](../README.md) uses actual 1280 × 720 Thrum output from the December 2026 development checkpoint. The images predate the repository split. They are visual baselines for the new package. No synthetic reference art or stock photographs are included.

| Capture | Host | Point of comparison |
| --- | --- | --- |
| [River](images/river-bend.png) and [bank at dusk](images/woodland.png) | Chrome WebGPU | Live river walk, captured with the sunset study |
| [Before](images/host-before-metal.png) and [after](images/host-after-metal.png) | Metal offscreen | Same controller at tick 60, in a clean host |
| [Bank](images/bank-metal.png) and [Cinder](images/cinder-metal.png) | Metal offscreen | Forest frame 450 and basin frame 477 |
| [Cinder basin](images/host-cinder-webgpu.png) | Chrome WebGPU | Clean host at tick 60 |

## The glade edit

In the [host exercise](../factory/scripts/grove/integration/exercise.mjs), a developer keeps one tree, opens a 19 m glade and increases the local fern density. The original host reused 348 of 384 pages. Of the 36 pages rebuilt, six changed. The chosen fir retained its ID, pose and scale. The exercise replays the previous version while the input recipe is incomplete and compares generated files in a cold build.

## Performance baseline

The walks below were measured on Apple silicon at 1280 × 720 on [Thrum 62af44b](https://github.com/ryannel/Thrum/commit/62af44b2911156cc0bdcb1c0f3a9118574b0c987). The machine was doing other work. The routes, clocks and memory counters differ. Rerun each in isolation for optimization decisions.

| Counter | Metal offscreen | Chrome WebGPU with recording |
| --- | ---: | ---: |
| Walk distance | 42.73 m | 52.27 m |
| Required ground page checks | 12,935 | 3,949 |
| Missing pages | 0 | 0 |
| Median interval | 96.01 ms | 66.70 ms |
| 95th percentile | 169.78 ms | 200.00 ms |
| Mean rate | 9.69 completions/s | 8.68 submissions/s |
| Memory | 4.65 GiB process footprint | 329.81 MiB WebAssembly capacity |

Chrome recorded 251 video frames. Zero missing pages can coexist with a visible detail switch. Inspect the young fir at frame 374 and salal at 539 in the showcase’s separate 960-frame forest walk. The bank still looks too smooth. The host checks cover Godot 4.8 headless motion and collision. Visual parity with Godot remains unverified.

## Repeat the host exercise

From the tools checkout, set BUNDLE to the absolute path of an extracted installer. Configure the [engine prerequisites](../factory/scripts/grove/README.md) first. Use `--offline` with a warm npm cache.

```sh
CHECKS="$BUNDLE/runtime/factory/scripts/grove/integration"
npm run scratch -- node "$CHECKS/install-check.mjs" "$BUNDLE"
mkdir -p tmp/evidence
npm run scratch -- sh -ec '
  node "$1/exercise.mjs" "$2" "$THRUM_RUN/thrum" --thrum --both --cold --browser
  cp "$THRUM_RUN/thrum/proof.json" tmp/evidence/thrum.json
' host "$CHECKS" "$BUNDLE"
npm run scratch -- sh -ec '
  node "$1/exercise.mjs" "$2" "$THRUM_RUN/godot" --both --cold
  cp "$THRUM_RUN/godot/proof.json" tmp/evidence/godot.json
' host "$CHECKS" "$BUNDLE"
```

Compare preserved edits, changed pages, rollback, cold parity and measured paths in the two saved reports. Each rerun replaces its previous report. The temporary games and captures expire when their command exits.
