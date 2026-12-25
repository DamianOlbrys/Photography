import type { Photo } from './types';
export type Pair = { full: Blob; thumb: Blob };
async function encode(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  max: number,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  for (const quality of [0.88, 0.79, 0.69, 0.56, 0.42]) {
    const file = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    );
    if (file?.type !== 'image/webp')
      throw Error('Użyj przeglądarki obsługującej zapis WebP, np. Chrome.');
    if (file.size <= max) return file;
  }
  throw Error('Nie udało się zmniejszyć pliku. Wybierz inne zdjęcie.');
}
export async function preparePhoto(
  file: File,
  camera_id: string,
  name: string,
): Promise<{ photo: Photo; pair: Pair }> {
  if (
    !['image/jpeg', 'image/webp', 'image/png'].includes(file.type) ||
    file.size > 25 * 1024 * 1024
  )
    throw Error('Wybierz JPG, PNG lub WebP do 25 MB.');
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  }).catch(() => {
    throw Error('Nie udało się odczytać tego zdjęcia.');
  });
  try {
    const height = Math.round((2400 * bitmap.height) / bitmap.width);
    if (height < 240 || height > 6000)
      throw Error('Wybierz zdjęcie o mniej wydłużonym kadrze.');
    const full = await encode(bitmap, 2400, height, 1450000);
    const thumb = await encode(bitmap, 600, Math.round(height / 4), 220000);
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0, 30, 30);
    const pixels = ctx.getImageData(0, 0, 30, 30).data;
    const colors = new Map<number, number>();
    for (let i = 0; i < pixels.length; i += 4) {
      const rgb =
        ((pixels[i] & 240) << 16) +
        ((pixels[i + 1] & 240) << 8) +
        (pixels[i + 2] & 240) +
        0x080808;
      colors.set(rgb, (colors.get(rgb) ?? 0) + 1);
    }
    const dominant = [...colors].sort((a, b) => b[1] - a[1])[0][0];
    return {
      pair: { full, thumb },
      photo: {
        id: crypto.randomUUID(),
        camera_id,
        position: 1,
        kind: 'camera',
        url: '',
        thumb_url: URL.createObjectURL(thumb),
        width: 2400,
        height,
        dominant_color: '#' + dominant.toString(16).padStart(6, '0'),
        alt: name,
        credit_author: '',
        credit_license: '',
        credit_url: null,
        license_url: null,
        modification_note: '',
      },
    };
  } finally {
    bitmap.close();
  }
}
