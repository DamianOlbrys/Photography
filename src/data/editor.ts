import type { CameraDetail } from './types';

export const licenses = {
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY-SA 2.0 France': 'https://creativecommons.org/licenses/by-sa/2.0/fr/',
  'Public domain (author release)':
    'https://creativecommons.org/publicdomain/mark/1.0/',
};
export function toSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
/** Nazwa z marki i modelu, bez powtarzania marki, gdy model już się od niej zaczyna. */
export function cameraName(brand: string, model: string) {
  const b = brand.trim();
  const m = model.trim();
  const repeated = (m + ' ').toLowerCase().startsWith(b.toLowerCase() + ' ');
  return (repeated ? m : b + ' ' + m).trim().slice(0, 120).trim();
}
/** Model do formularza. We wpisach bez modelu odczytuje go z dawnego tytułu. */
export function modelOf({ name, brand, model }: CameraDetail) {
  if (model) return model;
  const prefix = brand.toLowerCase() + ' ';
  return name.toLowerCase().startsWith(prefix)
    ? name.slice(prefix.length).trim()
    : name;
}
/** Adres nowego wpisu: z nazwy, z numerem na końcu, gdy jest już zajęty. */
export function uniqueSlug(name: string, taken: string[]) {
  const base = toSlug(name).slice(0, 130).replace(/-$/, '') || 'aparat';
  let slug = base;
  for (let n = 2; taken.includes(slug); n++) slug = base + '-' + n;
  return slug;
}
export function blankCamera(): CameraDetail {
  const id = crypto.randomUUID();
  return {
    id,
    slug: '',
    name: '',
    brand: '',
    model: '',
    country: '',
    year_introduced: null,
    year_discontinued: null,
    camera_type: 'other',
    film_format: 'other',
    summary: '',
    description_md: '',
    predecessor_id: null,
    successor_id: null,
    specs: {
      camera_id: id,
      frame_size: null,
      lens_mount: null,
      standard_lens: null,
      shutter_type: null,
      shutter_range: null,
      metering: null,
      exposure_modes: null,
      focus: null,
      weight_g: null,
      dimensions_mm: null,
    },
    sources: [],
    photos: [],
  };
}
export function yearRange(items: CameraDetail[]) {
  const years = items.flatMap((c) =>
    c.year_introduced ? [c.year_introduced] : [],
  );
  return years.length
    ? [...new Set([Math.min(...years), Math.max(...years)])].join(' — ')
    : '';
}
export function cameraCount(n: number) {
  return (
    n +
    ' ' +
    (n === 1
      ? 'aparat'
      : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)
        ? 'aparaty'
        : 'aparatów')
  );
}
