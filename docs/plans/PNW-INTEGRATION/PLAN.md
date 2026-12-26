# PNW-INTEGRATION plan

## WP1 Prove full 21-species River Bend and Cinder Reach on Thrum Metal
Build `factory/scripts/grove/verify-pnw-integration.mjs` (plus fast offline unit tests in `factory/scripts/grove/verify-pnw-integration.test.mjs`) to initialize an isolated scratch Thrum project, populate all 21 Pacific Northwest species with `projection.inSitu` in River Bend while keeping Cinder Reach and `examples/` untouched, verify `64.00 MiB` ASTC4x4 and `96.00 MiB` mesh budgets, and save the 7 golden-hour River Bend Metal stills, 5 default-daylight Cinder Reach Metal stills, and `report.json` to `.orchestrate/evidence/PNW-INTEGRATION/`.
