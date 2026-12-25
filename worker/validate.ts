import { z } from 'zod';
import { cameraTypeLabels, filmFormatLabels } from '../src/data/types';
import { licenses } from '../src/data/editor';

const short = z.string().trim().min(1).max(120);
const year = z
  .number()
  .int()
  .min(1800)
  // The Workers clock is not initialized until a request arrives.
  .refine((value) => value <= new Date().getUTCFullYear() + 1)
  .nullable();
const spec = z.string().trim().max(500).nullable();
const url = z.url({ protocol: /^https?$/ }).max(2048);
const id = z.uuid();
const photo = z.object({
  id,
  camera_id: id,
  kind: z.enum(['camera', 'sample']),
  position: z.number().int(),
  url: z.string().max(300),
  thumb_url: z.string().max(300),
  width: z.literal(2400),
  height: z.number().int().min(1).max(6000),
  dominant_color: z.string().regex(/^#[0-9a-f]{6}$/i),
  alt: z.string().trim().min(1).max(250),
  // Własne zdjęcia nie mają podpisu; zdjęcia z Commons zachowują autora i licencję.
  credit_author: z.string().trim().max(120),
  credit_license: z.enum([
    '',
    ...(Object.keys(licenses) as (keyof typeof licenses)[]),
  ]),
  credit_url: url.nullable(),
  license_url: url.nullable(),
  modification_note: z.string().max(500),
});
export const model = z
  .object({
    id,
    slug: z
      .string()
      .max(140)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    name: short,
    brand: short,
    model: z.string().trim().max(120).optional(),
    country: short,
    year_introduced: year,
    year_discontinued: year,
    camera_type: z.enum(
      Object.keys(cameraTypeLabels) as (keyof typeof cameraTypeLabels)[],
    ),
    film_format: z.enum(
      Object.keys(filmFormatLabels) as (keyof typeof filmFormatLabels)[],
    ),
    summary: z.string().trim().min(1).max(550),
    description_md: z.string().trim().min(1).max(40000),
    predecessor_id: id.nullable(),
    successor_id: id.nullable(),
    photos: z.array(photo).max(6),
    sources: z
      .array(z.object({ id, camera_id: id, title: short, url }))
      .max(15),
    specs: z.object({
      camera_id: id,
      frame_size: spec,
      lens_mount: spec,
      standard_lens: spec,
      shutter_type: spec,
      shutter_range: spec,
      metering: spec,
      exposure_modes: spec,
      focus: spec,
      weight_g: z.number().int().positive().max(999999).nullable(),
      dimensions_mm: spec,
    }),
  })
  .refine(
    (c) =>
      !c.year_introduced ||
      !c.year_discontinued ||
      c.year_introduced <= c.year_discontinued,
  )
  .refine((c) => new Set(c.photos.map((p) => p.id)).size === c.photos.length)
  .refine(
    (c) =>
      c.specs.camera_id === c.id &&
      [...c.photos, ...c.sources].every((x) => x.camera_id === c.id),
  );

export const brandStory = z.object({
  name: short,
  description: z.string().trim().max(10000),
});

/** Zwraca pełny adres https, null dla pustego pola albo undefined, gdy to nie Facebook. */
export function facebookUrl(value: unknown): string | null | undefined {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > 500) return undefined;
  const text = value.trim();
  try {
    const link = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
    link.protocol = 'https:';
    if (
      link.username ||
      link.password ||
      link.port ||
      !/^([a-z0-9-]+\.)*(facebook\.com|fb\.com|fb\.me)$/.test(link.hostname)
    )
      return undefined;
    return link.href;
  } catch {
    return undefined;
  }
}

// Obrazy wytwarza canvas. Sprawdzamy nagłówek WebP, rozmiar i wymiary obu wersji.
export async function webp(
  file: File | string | null,
  width: number,
  height: number,
) {
  if (
    !file ||
    typeof file === 'string' ||
    file.type !== 'image/webp' ||
    file.size < 32 ||
    file.size > (width === 600 ? 220000 : 1450000)
  )
    return null;
  const buffer = await file.arrayBuffer();
  const b = new DataView(buffer);
  const tag = (i: number) => b.getUint32(i);
  if (
    tag(0) !== 0x52494646 ||
    tag(8) !== 0x57454250 ||
    b.getUint32(4, true) !== buffer.byteLength - 8
  )
    return null;
  const u24 = (i: number) => b.getUint32(i, true) & 0xffffff;
  if (
    tag(12) === 0x56503858 &&
    !(b.getUint8(20) & 2) &&
    u24(24) + 1 === width &&
    u24(27) + 1 === height
  )
    return buffer;
  if (
    tag(12) === 0x56503820 &&
    u24(23) === 0x2a019d &&
    b.getUint16(26, true) === width &&
    b.getUint16(28, true) === height
  )
    return buffer;
  if (
    tag(12) === 0x5650384c &&
    b.getUint8(20) === 0x2f &&
    (u24(21) & 16383) + 1 === width &&
    ((b.getUint32(21, true) >>> 14) & 16383) + 1 === height
  )
    return buffer;
  return null;
}
