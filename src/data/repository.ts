import type { CameraDetail, CameraFilters, SiteSettings } from './types';
type RecordWithRevision = CameraDetail & { revision: number };
let pending: Promise<RecordWithRevision[]> | null = null;
export async function request<T>(url: string, body?: BodyInit): Promise<T> {
  const response = await fetch(
    url,
    body === undefined
      ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'X-Atlas': '1' }, body },
  );
  const result = await response
    .json()
    .catch(() => ({ error: 'Nie udało się połączyć z serwerem.' }));
  if (!response.ok || result.error)
    throw new Error(result.error || 'Błąd serwera.');
  return result;
}
function fetchCatalog() {
  return (pending ??= request<RecordWithRevision[]>('/api/cameras').finally(
    () => {
      pending = null;
    },
  ));
}
// Znacznik oszczędza zwykłym gościom zapytania o sesję. Uprawnienia sprawdza serwer.
const adminMark = 'atlas-admin';
function markAdmin(on: boolean) {
  try {
    if (on) localStorage.setItem(adminMark, '1');
    else localStorage.removeItem(adminMark);
  } catch {}
}
export async function adminSession() {
  const response = await fetch('/api/admin/session', { cache: 'no-store' });
  if (response.status === 401) {
    markAdmin(false);
    return false;
  }
  if (!response.ok) throw new Error('Błąd serwera');
  const ok = (await response.json()).ok === true;
  markAdmin(ok);
  return ok;
}
export async function isAdmin() {
  try {
    return !!localStorage.getItem(adminMark) && (await adminSession());
  } catch {
    return false;
  }
}
export async function login(key: string) {
  await request('/api/login', key);
  markAdmin(true);
}
export async function logout() {
  await request('/api/admin/logout', '');
  markAdmin(false);
}
/** Opisy marek według nazwy. Null, gdy nie udało się ich wczytać. */
export const getBrandStories = () =>
  request<{ name: string; description: string }[]>('/api/brands')
    .then((all) => new Map(all.map((b) => [b.name, b.description])))
    .catch(() => null);
export const saveBrandStory = (name: string, description: string) =>
  request<{ name: string; description: string }>(
    '/api/admin/brands',
    JSON.stringify({ name, description }),
  );
export const getAdminCatalog = fetchCatalog;
export const getSettings = () => request<SiteSettings>('/api/settings');
export const saveSettings = (settings: SiteSettings) =>
  request<SiteSettings>('/api/admin/settings', JSON.stringify(settings));
export function publish(
  camera: CameraDetail,
  revision: number,
  files: Map<string, { full: Blob; thumb: Blob }>,
) {
  const body = new FormData();
  body.append('camera', JSON.stringify(camera));
  body.append('revision', String(revision));
  for (const [id, pair] of files) {
    body.append(id, pair.full, 'full.webp');
    body.append(id + '-thumb', pair.thumb, 'thumb.webp');
  }
  return request<RecordWithRevision>('/api/admin/cameras', body);
}
export const removeCamera = (id: string, revision: number) =>
  request('/api/admin/cameras/delete', JSON.stringify({ id, revision }));
const normalize = (value: string) =>
  value
    .toLocaleLowerCase('pl')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l');
export function filterCameras(
  cameras: CameraDetail[],
  filters: CameraFilters = {},
): CameraDetail[] {
  const search = normalize(filters.search?.trim() ?? '');
  const result = cameras.filter(
    (camera) =>
      (!search ||
        normalize(
          `${camera.name} ${camera.brand} ${camera.model ?? ''} ${camera.description_md} ${camera.country}`,
        ).includes(search)) &&
      (!filters.brand || camera.brand === filters.brand) &&
      (!filters.country || camera.country === filters.country),
  );
  result.sort((a, b) =>
    filters.sort === 'name'
      ? a.name.localeCompare(b.name, 'pl')
      : filters.sort === 'newest'
        ? (b.year_introduced ?? -Infinity) - (a.year_introduced ?? -Infinity)
        : (a.year_introduced ?? Infinity) - (b.year_introduced ?? Infinity),
  );
  return result;
}
export async function listCameras(
  filters: CameraFilters = {},
): Promise<CameraDetail[]> {
  return filterCameras(await fetchCatalog(), filters);
}
export async function getCameraBySlug(
  slug: string,
): Promise<CameraDetail | null> {
  const item = (await fetchCatalog()).find((camera) => camera.slug === slug);
  return item ?? null;
}
export async function getTimeline(): Promise<CameraDetail[]> {
  return listCameras({ sort: 'oldest' });
}
export async function getRandomCamera(
  excludeSlug?: string,
): Promise<CameraDetail | null> {
  const pool = (await fetchCatalog()).filter(
    (item) => item.slug !== excludeSlug,
  );
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
export async function getCameraOfDay(
  date = new Date(),
): Promise<CameraDetail | null> {
  const cameras = await getTimeline();
  if (!cameras.length) return null;
  const day = Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      86400000,
  );
  return cameras[((day % cameras.length) + cameras.length) % cameras.length];
}
export async function getCameraContext(slug: string) {
  const all = await getTimeline();
  const index = all.findIndex((item) => item.slug === slug);
  return {
    index: index + 1,
    total: all.length,
    previous: index > 0 ? all[index - 1] : null,
    next: index >= 0 ? (all[index + 1] ?? null) : null,
  };
}
export const uniqueSorted = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'pl'));
