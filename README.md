# Nebula Cleaner

macOS app to scan cache and app data, then remove what you don’t need to free disk space.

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

**Releases (DMG on GitHub):**  
Push a version tag (e.g. `v1.0.0`). GitHub Actions will build the app and create a release with the DMG and zip attached.
```bash
git tag v1.0.0
git push origin v1.0.0
```
Then open **Releases** on the repo to download the DMG.

**Author:** Mochammad Rafi
