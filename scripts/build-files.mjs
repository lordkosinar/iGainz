// Vyrobí SQL, ktoré nahrá súbory z public/ do tabuľky app_files: node scripts/build-files.mjs > files.sql
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../public/', import.meta.url);
const TYPES = { html: 'text/html;charset=utf-8', js: 'text/javascript;charset=utf-8', png: 'image/png' };
const CHUNK = 40000; // jeden príkaz SQL v D1 môže mať najviac 100 KB
for (const name of readdirSync(dir)) {
  const body = readFileSync(new URL(name, dir));
  console.log(`DELETE FROM app_files WHERE path = '/${name}';`);
  for (let i = 0; i * CHUNK < body.length; i++) {
    const hex = body.subarray(i * CHUNK, (i + 1) * CHUNK).toString('hex');
    console.log(`INSERT INTO app_files VALUES ('/${name}', ${i}, '${TYPES[name.split('.').pop()]}', X'${hex}');`);
  }
}
