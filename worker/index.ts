import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { bodyLimit } from 'hono/body-limit';
import { licenses } from '../src/data/editor';
import type { CameraDetail } from '../src/data/types';
import { brandStory, facebookUrl, model, webp } from './validate';

type Env = {
  Bindings: { DB: D1Database; LOGIN_LIMIT: RateLimit };
  Variables: { session: string };
};
const licenseUrl = (name: keyof typeof licenses | '') =>
  name ? licenses[name] : null;
const app = new Hono<Env>();
const lifetime = 12 * 60 * 60;
const cookie = '__Host-atlas';
const bytes = new TextEncoder();
async function digest(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', bytes.encode(s));
  return Array.from(new Uint8Array(buf), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
}
app.onError((err, c) => {
  console.error(err.message.slice(0, 160));
  return c.json(
    { error: 'Nie udało się wykonać operacji. Spróbuj ponownie.' },
    500,
  );
});
app.use('/api/*', async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  if (
    c.req.method !== 'GET' &&
    (c.req.header('Origin') !== new URL(c.req.url).origin ||
      c.req.header('X-Atlas') !== '1')
  )
    return c.json({ error: 'Niedozwolone źródło żądania.' }, 403);
  await next();
});
app.get('/api/cameras', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT data,revision FROM cameras',
  ).all<{ data: string; revision: number }>();
  return c.json(
    results.map(({ data, revision }) => ({ ...JSON.parse(data), revision })),
  );
});
app.get('/api/brands', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT name,description FROM brands',
  ).all<{ name: string; description: string }>();
  return c.json(results);
});
app.get('/api/settings', async (c) => {
  const facebook_url = await c.env.DB.prepare(
    "SELECT value FROM settings WHERE key='facebook_url'",
  ).first<string>('value');
  return c.json({ facebook_url });
});
app.get('/media/:id/:file', async (c) => {
  const { id, file } = c.req.param();
  if (
    !/^[a-f0-9-]{36}$/.test(id) ||
    !['full.webp', 'thumb.webp'].includes(file)
  )
    return c.notFound();
  const name = file === 'full.webp' ? 'full' : 'thumb';
  const photo = await c.env.DB.prepare(
    'SELECT ' + name + ' FROM media WHERE id=?',
  )
    .bind(id)
    .first<number[]>(name);
  if (!photo) return c.notFound();
  return new Response(new Uint8Array(photo), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
});
app.post('/api/login', bodyLimit({ maxSize: 500 }), async (c) => {
  const { success } = await c.env.LOGIN_LIMIT.limit({
    key: c.req.header('CF-Connecting-IP') ?? 'local',
  });
  if (!success)
    return c.json({ error: 'Zbyt wiele prób. Odczekaj minutę.' }, 429);
  const key = (await c.req.text()).trim();
  const expected = await c.env.DB.prepare(
    'SELECT digest FROM admin_key WHERE id=1',
  ).first<string>('digest');
  if (
    !expected ||
    !crypto.subtle.timingSafeEqual(
      bytes.encode(await digest(key)),
      bytes.encode(expected),
    )
  )
    return c.json({ error: 'Nieprawidłowy klucz dostępu.' }, 401);
  const token = crypto.randomUUID() + crypto.randomUUID();
  const db = c.env.DB;
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires<=unixepoch()'),
    db
      .prepare('INSERT INTO sessions VALUES (?,unixepoch()+?)')
      .bind(await digest(token), lifetime),
  ]);
  setCookie(c, cookie, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/',
    maxAge: lifetime,
  });
  return c.json({ ok: true });
});
app.use('/api/admin/*', async (c, next) => {
  const value = getCookie(c, cookie);
  const session = value ? await digest(value) : null;
  if (
    !session ||
    !(await c.env.DB.prepare(
      'SELECT 1 FROM sessions WHERE digest=? AND expires>unixepoch()',
    )
      .bind(session)
      .first())
  )
    return c.json({ error: 'Zaloguj się do panelu.' }, 401);
  c.set('session', session);
  await next();
});
app.get('/api/admin/session', (c) => c.json({ ok: true }));
app.post('/api/admin/logout', async (c) => {
  await c.env.DB.prepare('DELETE FROM sessions WHERE digest=?')
    .bind(c.get('session'))
    .run();
  deleteCookie(c, cookie, { secure: true, path: '/' });
  return c.json({ ok: true });
});
app.post('/api/admin/brands', bodyLimit({ maxSize: 60000 }), async (c) => {
  const parsed = brandStory.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success)
    return c.json({ error: 'Opis marki może mieć do 10 000 znaków.' }, 400);
  const { name, description } = parsed.data;
  const db = c.env.DB;
  await (
    description
      ? db
          .prepare(
            'INSERT INTO brands VALUES (?,?) ON CONFLICT(name) DO UPDATE SET description=excluded.description',
          )
          .bind(name, description)
      : db.prepare('DELETE FROM brands WHERE name=?').bind(name)
  ).run();
  return c.json({ name, description });
});
app.post('/api/admin/settings', bodyLimit({ maxSize: 3000 }), async (c) => {
  const body = await c.req.json().catch(() => null);
  const facebook_url = facebookUrl(body?.facebook_url);
  if (facebook_url === undefined)
    return c.json(
      { error: 'Podaj link do Facebooka, np. https://www.facebook.com/nazwa.' },
      400,
    );
  const db = c.env.DB;
  await (
    facebook_url
      ? db
          .prepare(
            "INSERT INTO settings VALUES ('facebook_url',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
          )
          .bind(facebook_url)
      : db.prepare("DELETE FROM settings WHERE key='facebook_url'")
  ).run();
  return c.json({ facebook_url });
});
app.post(
  '/api/admin/cameras',
  bodyLimit({
    maxSize: 11000000,
    onError: (c) => c.json({ error: 'Pliki są za duże.' }, 413),
  }),
  async (c) => {
    const db = c.env.DB;
    const form = await c.req.formData().catch(() => null);
    if (!form) return c.json({ error: 'Oczekiwano formularza.' }, 400);
    const parsed = model.safeParse(
      await Promise.resolve()
        .then(() => JSON.parse(String(form.get('camera'))))
        .catch(() => null),
    );
    if (!parsed.success)
      return c.json(
        {
          error:
            'Sprawdź dane formularza i daty. Pole: ' +
            (parsed.error.issues[0]?.path.join('.') || 'aparat'),
        },
        400,
      );
    const camera = parsed.data;
    const original = await db
      .prepare('SELECT data,revision FROM cameras WHERE id=?')
      .bind(camera.id)
      .first<{ data: string; revision: number }>();
    const before: CameraDetail | null = original
      ? JSON.parse(original.data)
      : null;
    const revision = Number(form.get('revision'));
    if (
      !form.has('revision') ||
      revision !== (original?.revision ?? 0) ||
      (before && camera.slug !== before.slug)
    )
      return c.json(
        {
          error:
            'Ten wpis zmienił się w innej karcie. Odśwież panel przed edycją.',
        },
        409,
      );
    const writes: D1PreparedStatement[] = [];
    for (const [index, p] of camera.photos.entries()) {
      p.position = index + 1;
      const existing = before?.photos.find((old) => old.id === p.id);
      if (existing) {
        Object.assign(p, {
          url: existing.url,
          thumb_url: existing.thumb_url,
          width: existing.width,
          height: existing.height,
          dominant_color: existing.dominant_color,
          modification_note: existing.modification_note,
        });
        if (existing.credit_license === p.credit_license)
          p.license_url = existing.license_url;
        else p.license_url = licenseUrl(p.credit_license);
        continue;
      }
      const full = await webp(form.get(p.id), 2400, p.height);
      const thumb = await webp(
        form.get(p.id + '-thumb'),
        600,
        Math.round(p.height / 4),
      );
      if (!full || !thumb)
        return c.json(
          { error: 'Uszkodzone zdjęcie. Wybierz plik ponownie.' },
          400,
        );
      p.id = crypto.randomUUID();
      p.url = '/media/' + p.id + '/full.webp';
      p.thumb_url = '/media/' + p.id + '/thumb.webp';
      p.license_url = licenseUrl(p.credit_license);
      p.modification_note =
        'Zmiana rozmiaru, konwersja do WebP i usunięcie metadanych.';
      writes.push(
        db
          .prepare('INSERT INTO media VALUES (?,?,?,?)')
          .bind(p.id, camera.id, full, thumb),
      );
    }
    for (const old of before?.photos ?? []) {
      if (!camera.photos.some((p) => p.id === old.id))
        writes.push(
          db
            .prepare('DELETE FROM media WHERE camera_id=? AND id=?')
            .bind(camera.id, old.id),
        );
    }
    // A failed revision check deliberately violates NOT NULL to roll back the entire batch.
    const data = JSON.stringify(camera);
    const save = before
      ? db
          .prepare(
            'UPDATE cameras SET data=CASE WHEN revision=? THEN ? ELSE NULL END,revision=revision+1 WHERE id=?',
          )
          .bind(revision, data, camera.id)
      : db
          .prepare('INSERT INTO cameras(id,slug,data) VALUES(?,?,?)')
          .bind(camera.id, camera.slug, data);
    try {
      await db.batch([save, ...writes]);
    } catch (e) {
      if (/UNIQUE constraint/.test(String(e)))
        return c.json(
          { error: 'Taki adres już istnieje. Zmień tytuł wpisu.' },
          409,
        );
      if (/NOT NULL constraint/.test(String(e)))
        return c.json(
          { error: 'Wpis zmienił się w innej karcie. Odśwież panel.' },
          409,
        );
      throw e;
    }
    return c.json({ ...camera, revision: revision + 1 }, before ? 200 : 201);
  },
);
app.post(
  '/api/admin/cameras/delete',
  bodyLimit({ maxSize: 1000 }),
  async (c) => {
    const body = await c.req.json().catch(() => null);
    if (typeof body?.id !== 'string' || !Number.isInteger(body.revision))
      return c.json({ error: 'Nie wskazano aparatu do usunięcia.' }, 400);
    // Zdjęcia wpisu usuwa ON DELETE CASCADE w tabeli media.
    const removed = await c.env.DB.prepare(
      'DELETE FROM cameras WHERE id=? AND revision=? RETURNING id',
    )
      .bind(body.id, body.revision)
      .first();
    if (!removed)
      return c.json(
        { error: 'Ten wpis zmienił się lub już nie istnieje. Odśwież panel.' },
        409,
      );
    return c.json({ ok: true });
  },
);
export default app;
