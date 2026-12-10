import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const GALLERY_DIR = path.resolve('public/images/gallery');
const SIZE_THRESHOLD_BYTES = 400 * 1024;
const TARGET_WIDTH = 1600;
const WEBP_QUALITY = 80;

async function optimizeScrollImages() {
  const entries = await fs.readdir(GALLERY_DIR);
  const targets = entries
    .filter((name) => /^scroll-\d+\.(png|jpe?g)$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (targets.length === 0) {
    console.log('No scroll-* PNG/JPEG images found in public/images/gallery.');
    return;
  }

  for (const filename of targets) {
    const inputPath = path.join(GALLERY_DIR, filename);
    const stats = await fs.stat(inputPath);
    const meta = await sharp(inputPath).metadata();
    const outName = filename.replace(/\.(png|jpe?g)$/i, '.webp');
    const outputPath = path.join(GALLERY_DIR, outName);

    if (stats.size > SIZE_THRESHOLD_BYTES) {
      const info = await sharp(inputPath)
        .rotate()
        .resize({ width: TARGET_WIDTH, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 5 })
        .toFile(outputPath);

      console.log(
        `${filename} (${Math.round(stats.size / 1024)} KB, ${String(meta.width)}x${String(meta.height)}) -> ${outName} (${Math.round(info.size / 1024)} KB, ${String(info.width)}x${String(info.height)})`,
      );
    } else {
      console.log(`${filename} is ${Math.round(stats.size / 1024)} KB (under 400 KB limit).`);
    }
  }
}

optimizeScrollImages().catch((err) => {
  console.error(err);
  process.exit(1);
});
