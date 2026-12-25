import type { CameraDetail, CameraSpecs } from './types';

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
export const specLabels: Record<
  Exclude<keyof CameraSpecs, 'camera_id'>,
  string
> = {
  frame_size: 'Rozmiar kadru',
  lens_mount: 'Mocowanie',
  standard_lens: 'Obiektyw',
  shutter_type: 'Migawka',
  shutter_range: 'Zakres czasów',
  metering: 'Pomiar światła',
  exposure_modes: 'Tryby ekspozycji',
  focus: 'Ustawianie ostrości',
  weight_g: 'Masa korpusu (g)',
  dimensions_mm: 'Wymiary (mm)',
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
export function blankCamera(): CameraDetail {
  const id = crypto.randomUUID();
  return {
    id,
    slug: '',
    name: '',
    brand: '',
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
