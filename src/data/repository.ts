import { cameras, specifications, sources } from './cameras';
import { photos } from './photos';
import type { CameraDetail, CameraFilters } from './types';
const normalize = (value: string) => value.toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const hydrate = (id: string): CameraDetail => {
  const camera = cameras.find(item => item.id === id)!;
  return structuredClone({ ...camera, specs: specifications.find(item => item.camera_id === id)!, photos: photos.filter(item => item.camera_id === id).sort((a,b) => a.position-b.position), sources: sources.filter(item => item.camera_id === id) });
};
/** Zachowaj sygnatury Promise przy zmianie implementacji na fetch API. */
export async function listCameras(filters: CameraFilters = {}): Promise<CameraDetail[]> {
  const search = normalize(filters.search?.trim() ?? '');
  const result = cameras.filter(camera =>
    (!search || normalize(`${camera.name} ${camera.brand} ${camera.summary} ${camera.country}`).includes(search)) &&
    (!filters.brand || camera.brand === filters.brand) &&
    (!filters.camera_type || camera.camera_type === filters.camera_type) &&
    (!filters.decade || (camera.year_introduced !== null && Math.floor(camera.year_introduced / 10) * 10 === Number(filters.decade)))
  );
  result.sort((a,b) => filters.sort === 'name' ? a.name.localeCompare(b.name, 'pl') : filters.sort === 'newest' ? (b.year_introduced ?? -Infinity) - (a.year_introduced ?? -Infinity) : (a.year_introduced ?? Infinity) - (b.year_introduced ?? Infinity));
  return result.map(camera => hydrate(camera.id));
}
export async function getCameraBySlug(slug: string): Promise<CameraDetail | null> { const item = cameras.find(camera => camera.slug === slug); return item ? hydrate(item.id) : null; }
export async function getTimeline(): Promise<CameraDetail[]> { return listCameras({ sort: 'oldest' }); }
export async function getRandomCamera(excludeSlug?: string): Promise<CameraDetail | null> { const pool = cameras.filter(item => item.slug !== excludeSlug); return pool.length ? hydrate(pool[Math.floor(Math.random() * pool.length)].id) : null; }
export async function getCameraOfDay(date = new Date()): Promise<CameraDetail | null> { if (!cameras.length) return null; const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000); return hydrate(cameras[((day % cameras.length) + cameras.length) % cameras.length].id); }
export async function getCameraContext(slug: string) { const all = await getTimeline(); const index = all.findIndex(item => item.slug === slug); const current = all[index]; return { previous: index > 0 ? all[index-1] : null, next: index >= 0 ? all[index+1] ?? null : null, predecessor: all.find(item => item.id === current?.predecessor_id) ?? null, successor: all.find(item => item.id === current?.successor_id) ?? null }; }
export async function getFilterOptions() { return { brands: [...new Set(cameras.map(item => item.brand))].sort(), decades: [...new Set(cameras.flatMap(item => item.year_introduced === null ? [] : [Math.floor(item.year_introduced / 10) * 10]))].sort() }; }
