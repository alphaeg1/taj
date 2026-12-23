#!/bin/sh
# يبني برنامج ويندوز: sh desktop/build.sh
cd "$(dirname "$0")" && python3 ../tools/release.py && rm -rf ui && mkdir ui && cp -r ../docs/admin ../docs/fonts ../docs/icons ../docs/app.css ../docs/core.js ../docs/label.js ../docs/config.js ../docs/app.json ui/ && npm i && npx electron-builder --win dir --x64 -p never && M=$(find ~/.cache/electron-builder -path "*linux/makensis" | head -1) && NSISDIR="$(dirname "$(dirname "$M")")" "$M" -INPUTCHARSET UTF8 setup.nsi
