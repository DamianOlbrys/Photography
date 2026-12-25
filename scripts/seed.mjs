import { cameras, specifications, sources } from '../src/data/cameras.ts';
import { photos } from '../src/data/photos.ts';
import { writeFileSync } from 'node:fs';

const quote = (v) => "'" + v.replaceAll("'", "''") + "'";
const rows = cameras.map((c) => {
  const data = {
    ...c,
    specs: specifications.find((s) => s.camera_id === c.id),
    photos: photos.filter((p) => p.camera_id === c.id),
    sources: sources.filter((s) => s.camera_id === c.id),
  };
  return (
    'INSERT INTO cameras (id,slug,data) VALUES (' +
    [c.id, c.slug, JSON.stringify(data)].map(quote).join(',') +
    ');'
  );
});
writeFileSync('migrations/0002_initial_data.sql', rows.join('\n') + '\n', {
  flag: 'wx',
});
