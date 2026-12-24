#!/bin/sh
# Regenerate the committed size-audit snapshots from fresh builds.
# Requires: npm ci already run, network access to GitHub codeload for Jewelry Studio.
set -eu
npm run build
node tools/audit-size.mjs dist > docs/size-audit/source-build.json
npm run build:sealed
node tools/audit-size.mjs dist-sealed > docs/size-audit/sealed.json
npm run build:hybrid
node tools/audit-size.mjs dist-hybrid > docs/size-audit/hybrid.json
node tools/room-budgets.mjs > docs/size-audit/rooms.json
