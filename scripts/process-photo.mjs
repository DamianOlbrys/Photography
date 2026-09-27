import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Narzędzie lokalne. Nie jest endpointem ani panelem uploadu.
// Użycie: node scripts/process-photo.mjs plik-wejściowy slug nazwa-pliku
const [input, slug, stem] = process.argv.slice(2);
if (!input || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? '') ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(stem ?? '')) {
  throw new Error('Użycie: node scripts/process-photo.mjs <plik> <slug> <nazwa>');
}
const directory = path.resolve('public/images/cameras', slug);
await mkdir(directory, { recursive: true });
const full = await sharp(input).rotate().resize({ width: 2400 }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
const thumb = await sharp(input).rotate().resize({ width: 600 }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
await writeFile(path.join(directory, `${stem}.webp`), full.data);
await writeFile(path.join(directory, `${stem}-thumb.webp`), thumb.data);
const { dominant } = await sharp(full.data).stats();
const dominant_color = '#' + [dominant.r, dominant.g, dominant.b].map(value => value.toString(16).padStart(2, '0')).join('');
console.log(JSON.stringify({
  full: `/images/cameras/${slug}/${stem}.webp`,
  thumb: `/images/cameras/${slug}/${stem}-thumb.webp`,
  width: full.info.width,
  height: full.info.height,
  dominant_color,
  processing: 'Obrót według EXIF, zmiana rozmiaru, konwersja do WebP; metadane EXIF usunięte.'
}, null, 2));
