import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import sharp from 'sharp';

const base = 'http://127.0.0.1:8787';
const key = readFileSync(process.argv[2], 'utf8').trim();
const auth = { Origin: base, 'X-Atlas': '1' };
const post = (path, body, headers = auth) =>
  fetch(base + '/api/' + path, { method: 'POST', body, headers });
const list = async () => await (await fetch(base + '/api/cameras')).json();
const catalog = await list();
assert(catalog.length >= 6);
assert.equal((await post('admin/cameras', '')).status, 401);
assert.equal((await post('login', 'invalid')).status, 401);
assert.equal((await post('login', key, {})).status, 403);
const login = await post('login', key);
assert.equal(login.status, 200);
const headers = {
  ...auth,
  Cookie: login.headers.get('set-cookie').split(';')[0],
};
assert.equal(
  (await fetch(base + '/api/admin/session', { headers })).status,
  200,
);
const camera = structuredClone(catalog.find((c) => c.slug === 'nikon-f'));
const capture = camera.photos[0];
const input = readFileSync('public' + capture.url);
const thumb = await sharp(input)
  .resize(600, Math.round(capture.height / 4))
  .webp()
  .toBuffer();
camera.id = crypto.randomUUID();
camera.specs.camera_id = camera.id;
camera.slug = 'test-' + camera.id;
camera.name = 'Test lokalny';
camera.sources = [];
camera.photos = [
  {
    ...capture,
    id: crypto.randomUUID(),
    camera_id: camera.id,
    url: '',
    thumb_url: '',
  },
];
camera.revision = 0;
async function save(data, files = false) {
  const form = new FormData();
  form.set('camera', JSON.stringify(data));
  form.set('revision', String(data.revision));
  if (files) {
    form.set(
      data.photos[0].id,
      new Blob([input], { type: 'image/webp' }),
      'full.webp',
    );
    form.set(
      data.photos[0].id + '-thumb',
      new Blob([thumb], { type: 'image/webp' }),
      'thumb.webp',
    );
  }
  return post('admin/cameras', form, headers);
}
assert.equal((await save(camera)).status, 400);
assert.equal((await list()).length, catalog.length);
const created = await save(camera, true);
if (!created.ok)
  throw Error(created.status + ' ' + (await created.text()).slice(0, 200));
const row = await created.json();
const picture = await fetch(base + row.photos[0].url);
assert.equal(picture.headers.get('content-type'), 'image/webp');
assert(input.equals(Buffer.from(await picture.arrayBuffer())));
assert.equal((await list()).length, catalog.length + 1);
const edit = await save({ ...row, name: 'Poprawiony tytuł' });
assert.equal(edit.status, 200);
assert.equal((await save(row)).status, 409);
assert.equal(
  (await list()).find((c) => c.id === camera.id).name,
  'Poprawiony tytuł',
);
assert.equal((await save({ ...(await edit.json()), photos: [] })).status, 200);
assert.equal((await fetch(base + row.photos[0].url)).status, 404);
assert.equal((await post('admin/logout', '', headers)).status, 200);
assert.equal((await save(row)).status, 401);
console.log(
  'OK: sesja, walidacja, publikacja zdjęcia, edycja, konflikt, usunięcie zdjęcia, wylogowanie',
);
