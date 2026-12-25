import type { CameraDetail, CameraFilters } from './types';
import { cameraCount } from './editor';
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
export async function adminSession() {
  const response = await fetch('/api/admin/session', { cache: 'no-store' });
  if (response.status === 401) return false;
  if (!response.ok) throw new Error('Błąd serwera');
  return (await response.json()).ok === true;
}
export const login = (key: string) => request('/api/login', key);
export const logout = () => request('/api/admin/logout', '');
export const getAdminCatalog = fetchCatalog;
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
const normalize = (value: string) =>
  value
    .toLocaleLowerCase('pl')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l');
export async function listCameras(
  filters: CameraFilters = {},
): Promise<CameraDetail[]> {
  const cameras = await fetchCatalog();
  const search = normalize(filters.search?.trim() ?? '');
  const result = cameras.filter(
    (camera) =>
      (!search ||
        normalize(
          `${camera.name} ${camera.brand} ${camera.summary} ${camera.country}`,
        ).includes(search)) &&
      (!filters.brand || camera.brand === filters.brand) &&
      (!filters.camera_type || camera.camera_type === filters.camera_type) &&
      (!filters.decade ||
        (camera.year_introduced !== null &&
          Math.floor(camera.year_introduced / 10) * 10 ===
            Number(filters.decade))),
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
  const current = all[index];
  return {
    index: index + 1,
    total: all.length,
    previous: index > 0 ? all[index - 1] : null,
    next: index >= 0 ? (all[index + 1] ?? null) : null,
    predecessor:
      all.find((item) => item.id === current?.predecessor_id) ?? null,
    successor: all.find((item) => item.id === current?.successor_id) ?? null,
  };
}
export async function getFilterOptions() {
  const cameras = await fetchCatalog();
  return {
    count: cameraCount(cameras.length),
    brands: [...new Set(cameras.map((item) => item.brand))].sort(),
    decades: [
      ...new Set(
        cameras.flatMap((item) =>
          item.year_introduced === null
            ? []
            : [Math.floor(item.year_introduced / 10) * 10],
        ),
      ),
    ].sort(),
  };
}
