# Nebula Cleaner

macOS app to scan cache and app data, then remove what you don’t need to free disk space.

**[Download latest release (DMG)](https://github.com/mochammadrafi/nebula-cleaner/releases/latest)**

**Requirements:** Node 18+, macOS.

**Run locally:**
```bash
npm install
npm run electron:dev
```
Turn on Full Disk Access in System Settings if you want to scan system cache.

**Build:**
```bash
npm run electron:build
```
Artifacts go to `dist-electron/` (app, DMG, zip).

**License:** [MIT](LICENSE)
