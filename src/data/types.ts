/** Kanoniczny model v1. Pola płaskie odpowiadają przyszłym kolumnom D1. */
export type CameraType =
  | 'viewfinder'
  | 'tlr'
  | 'slr'
  | 'instant_slr'
  | 'rangefinder'
  | 'mirrorless'
  | 'compact'
  | 'other';
export type FilmFormat = '135' | '117' | 'sx70' | '120' | 'digital' | 'other';
export type PhotoKind = 'camera' | 'sample';
export interface Camera {
  id: string;
  slug: string;
  /** Nazwa na stronie: marka i model. */
  name: string;
  brand: string;
  /** Wpisy sprzed dodania pola nie mają modelu. */
  model?: string;
  country: string;
  year_introduced: number | null;
  year_discontinued: number | null;
  camera_type: CameraType;
  film_format: FilmFormat;
  /** Dawny krótki opis. Strona i panel już go nie używają. */
  summary: string;
  description_md: string;
  predecessor_id: string | null;
  successor_id: string | null;
}
export interface CameraSpecs {
  camera_id: string;
  frame_size: string | null;
  lens_mount: string | null;
  standard_lens: string | null;
  shutter_type: string | null;
  shutter_range: string | null;
  metering: string | null;
  exposure_modes: string | null;
  focus: string | null;
  weight_g: number | null;
  dimensions_mm: string | null;
}
export interface Photo {
  id: string;
  camera_id: string;
  kind: PhotoKind;
  position: number;
  url: string;
  thumb_url: string;
  width: number;
  height: number;
  dominant_color: string;
  alt: string;
  credit_author: string;
  credit_license: string;
  credit_url: string | null;
  license_url: string | null;
  modification_note: string;
}
export interface CameraSource {
  id: string;
  camera_id: string;
  title: string;
  url: string;
}
/** Obiekt odczytu repozytorium: przyszłe API zwraca ten sam kontrakt. */
export interface CameraDetail extends Camera {
  specs: CameraSpecs;
  photos: Photo[];
  sources: CameraSource[];
}
export interface CameraFilters {
  search?: string;
  brand?: string;
  country?: string;
  sort?: 'oldest' | 'newest' | 'name';
}
export interface SiteSettings {
  facebook_url: string | null;
}
export const cameraTypeLabels: Record<CameraType, string> = {
  viewfinder: 'Wizjerowy',
  tlr: 'Dwuobiektywowy',
  slr: 'Lustrzanka',
  instant_slr: 'Natychmiastowy',
  rangefinder: 'Dalmierzowy',
  mirrorless: 'Bezlusterkowiec',
  compact: 'Kompaktowy',
  other: 'Inny typ',
};
export const filmFormatLabels: Record<FilmFormat, string> = {
  '135': 'Film 35 mm',
  '117': 'Film 117 · 6 × 6',
  sx70: 'Film SX-70',
  '120': 'Film 120',
  digital: 'Cyfrowy',
  other: 'Inny format',
};
