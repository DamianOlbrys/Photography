import { createHash, randomBytes } from 'node:crypto';
import { resolve, relative } from 'node:path';
import { writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const [target, filename] = process.argv.slice(2);
if (
  !['--remote', '--local'].includes(target) ||
  !filename ||
  !relative(process.cwd(), resolve(filename)).startsWith('..') ||
  existsSync(filename)
)
  throw new Error('Wskaż --local lub --remote i nowy plik poza repozytorium');
const key = randomBytes(24).toString('base64url');
const digest = createHash('sha256').update(key).digest('hex');
const sql =
  "INSERT INTO admin_key (id,digest) VALUES (1,'" +
  digest +
  "') ON CONFLICT(id) DO UPDATE SET digest=excluded.digest";
writeFileSync(filename, key, { mode: 0o600, flag: 'wx' });
const r = spawnSync(
  process.execPath,
  [
    'node_modules/wrangler/bin/wrangler.js',
    'd1',
    'execute',
    'DB',
    target,
    '--command',
    sql,
  ],
  { stdio: 'inherit' },
);
if (r.status !== 0) throw new Error('Nie potwierdzono ustawienia klucza.');
console.log('Klucz do panelu zapisano w ' + resolve(filename));
