// Vyrobí prvý účet správcu: node scripts/create-admin.mjs "Meno" > admin.sql
// Kód vypíše len raz do terminálu (stderr), v SQL je iba jeho odtlačok. Ďalšie účty sa vytvárajú v Nastaveniach appky.
import { createHash, randomBytes, randomUUID } from 'node:crypto';

const name = (process.argv[2] || '').trim();
if (!name) {
  console.error('Použitie: node scripts/create-admin.mjs "Meno" > admin.sql');
  process.exit(1);
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = [...randomBytes(16)].map(b => ALPHABET[b % 32]).join('');
const hash = createHash('sha256').update(code).digest('hex');
console.log(
  'INSERT INTO users (id, name, code_hash, is_admin, created_at) VALUES ' +
  `('${randomUUID()}', '${name.replaceAll("'", "''")}', '${hash}', 1, '${new Date().toISOString()}');`
);
console.error('Prihlasovací kód: ' + code.match(/.{4}/g).join('-'));
