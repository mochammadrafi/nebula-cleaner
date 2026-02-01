/**
 * Build app icon from satellite.png (same look as Sidebar logo).
 * Output: resources/icons/icon.png (1024x1024) for electron-builder and dock.
 * Run: npm run build:icon (requires: npm install, including sharp)
 */
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const resourcesIcons = path.join(root, 'resources', 'icons');
const satellitePath = path.join(resourcesIcons, 'satellite.png');
const iconPath = path.join(resourcesIcons, 'icon.png');

const SIZE = 1024;
const LOGO_PADDING = 0.2; // logo uses 60% of size (padding 20% each side)
const LOGO_SIZE = Math.round(SIZE * (1 - LOGO_PADDING * 2)); // 614
const LOGO_OFFSET = Math.round((SIZE - LOGO_SIZE) / 2); // 205

// Sidebar: "from-blue-500 to-blue-600" → Tailwind blue-500 #3b82f6, blue-600 #2563eb
const BLUE_500 = { r: 59, g: 130, b: 246 };   // top (lighter)
const BLUE_600 = { r: 37, g: 99, b: 235 };   // bottom (darker)

async function buildIcon() {
  if (!fs.existsSync(satellitePath)) {
    console.warn('scripts/build-icon.js: satellite.png not found at', satellitePath);
    return;
  }

  try {
    // 1. Background: same gradient as Sidebar (from-blue-500 to-blue-600, top to bottom)
    const gradient = await sharp({
      create: {
        width: SIZE,
        height: SIZE,
        channels: 3,
        background: BLUE_500,
      },
    })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = gradient.data;
    for (let i = 0; i < SIZE; i++) {
      const t = i / SIZE;
      const r = Math.round(BLUE_500.r * (1 - t) + BLUE_600.r * t);
      const g = Math.round(BLUE_500.g * (1 - t) + BLUE_600.g * t);
      const b = Math.round(BLUE_500.b * (1 - t) + BLUE_600.b * t);
      for (let j = 0; j < SIZE; j++) {
        const idx = (i * SIZE + j) * 3;
        pixels[idx] = r;
        pixels[idx + 1] = g;
        pixels[idx + 2] = b;
      }
    }

    const background = await sharp(Buffer.from(pixels), {
      raw: { width: SIZE, height: SIZE, channels: 3 },
    })
      .png()
      .toBuffer();

    // 2. Satellite: resize then make white (like Sidebar "brightness-0 invert")
    const satelliteRaw = await sharp(satellitePath)
      .resize(LOGO_SIZE, LOGO_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { data: satData, info } = satelliteRaw;
    const logoPixels = Buffer.alloc(satData.length);
    for (let i = 0; i < info.width * info.height; i++) {
      const a = satData[i * 4 + 3];
      logoPixels[i * 4] = 255;     // R
      logoPixels[i * 4 + 1] = 255; // G
      logoPixels[i * 4 + 2] = 255; // B
      logoPixels[i * 4 + 3] = a;   // keep alpha
    }

    const logo = await sharp(Buffer.from(logoPixels), {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .png()
      .toBuffer();

    // 3. Composite logo centered on background
    const result = await sharp(background)
      .composite([{ input: logo, left: LOGO_OFFSET, top: LOGO_OFFSET }])
      .png()
      .toFile(iconPath);

    console.log('Icon written:', iconPath);
  } catch (err) {
    console.error('build-icon error:', err);
    process.exit(1);
  }
}

buildIcon();
