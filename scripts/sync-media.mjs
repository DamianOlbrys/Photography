import {readFile, writeFile} from 'node:fs/promises';
const {images} = JSON.parse(await readFile('research/media-manifest.json','utf8'));
const slugs = ['leica-i','rolleiflex-original','nikon-f','zenit-e','polaroid-sx-70','canon-ae-1'];
const names = ['Leica I','Rolleiflex Original','Nikon F','Zenit-E','Polaroid SX-70','Canon AE-1'];
const photos = images.map(image => {
  const i=slugs.indexOf(image.slug); if(i<0) throw Error(`Nieznany slug ${image.slug}`);
  const position=Number(image.full.match(/camera-(\d+)/)[1]);
  const notes = [image.processing];
  if(image.source_width<2400) notes.push(`Źródło ${image.source_width} × ${image.source_height} px; powiększenie nie zwiększa szczegółowości.`);
  if(image.slug==='leica-i' && position===1) notes.push('Korekta barwy oryginału: Wikipeder.');
  return {id:`94e2e4dc-6a8a-44c6-9556-${String((i+1)*100+position).padStart(12,'0')}`,camera_id:`b722151a-b9b9-4da2-ae24-00000000000${i+1}`,kind:'camera',position,url:image.full,thumb_url:image.thumb,width:image.width,height:image.height,dominant_color:image.dominant_color,alt: `${names[i]} — ${i===2 && position===2?'dwa korpusy z wizjerami Photomic FTN':`ujęcie ${position}`}`,credit_author:i===2 && position===1?'Thomas Good / NLN':image.credit_author,credit_license:image.credit_license,credit_url:image.credit_url,license_url:image.license_url,modification_note:notes.join(' ')};
});
await writeFile('src/data/photos.ts', `// Wygenerowano z research/media-manifest.json przez scripts/sync-media.mjs.\nimport type { Photo } from './types';\nexport const photos: Photo[] = ${JSON.stringify(photos,null,2)};\n`);
console.log(`${photos.length} zdjęć zapisano w kanonicznym modelu.`);
