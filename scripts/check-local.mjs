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
const own = structuredClone(camera);
own.id = own.specs.camera_id = own.photos[0].camera_id = crypto.randomUUID();
own.slug = 'test-' + own.id;
Object.assign(own.photos[0], {
  id: crypto.randomUUID(),
  credit_author: '',
  credit_license: '',
  credit_url: null,
  license_url: null,
});
const unsigned = await save(own, true);
assert.equal(unsigned.status, 201);
const [ownPhoto] = (await unsigned.json()).photos;
assert.equal(ownPhoto.credit_author, '');
assert.equal(ownPhoto.license_url, null);
const nikon = catalog.find((c) => c.slug === 'nikon-f');
const resaved = await save(nikon);
assert.equal(resaved.status, 200);
assert.deepEqual((await resaved.json()).photos, nikon.photos);
const settings = async () => await (await fetch(base + '/api/settings')).json();
const link = (value, h = headers) =>
  post('admin/settings', JSON.stringify({ facebook_url: value }), h);
const before = (await settings()).facebook_url;
assert.equal((await link('https://facebook.com/atlas', auth)).status, 401);
for (const bad of [
  'https://example.com/facebook.com',
  'https://facebook.com.example.com/',
  'https://notfacebook.com/',
  'https://facebook.com@example.com/',
  'javascript:alert(1)//facebook.com',
  7,
])
  assert.equal((await link(bad)).status, 400, String(bad));
assert.equal((await settings()).facebook_url, before);
assert.equal((await link('facebook.com/atlas')).status, 200);
assert.equal((await settings()).facebook_url, 'https://facebook.com/atlas');
assert.equal((await link('')).status, 200);
assert.equal((await settings()).facebook_url, null);
if (before) assert.equal((await link(before)).status, 200);
assert.equal((await post('admin/logout', '', headers)).status, 200);
assert.equal((await save(row)).status, 401);
console.log(
  'OK: sesja, walidacja, publikacja zdjęcia, edycja, konflikt, usunięcie zdjęcia, zdjęcie bez podpisu, zachowanie podpisów, link do Facebooka, wylogowanie',
);
