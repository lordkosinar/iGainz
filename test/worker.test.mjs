import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import worker from '../src/worker.js';
import { createDb } from './d1.mjs';

const script = name => fileURLToPath(new URL('../scripts/' + name, import.meta.url));
let env, admin;

const call = async (method, path, code, body) => {
  const res = await worker.fetch(new Request('https://igainz.test' + path, {
    method, headers: code ? { Authorization: 'Bearer ' + code } : {}, body: body && JSON.stringify(body)
  }), env);
  return { status: res.status, body: await res.json() };
};
const addUser = async name => (await call('POST', '/api/admin/users', admin, { name })).body.code;
const workout = (rev, weight = '40 kg') => ({
  rev, date: '2026-01-05', title: 'Celé telo', intensity: '',
  exercises: [{ name: 'Leg press', plan: '3×12', weight, reps: '12 / 12 / 12', note: '' }]
});

beforeEach(() => {
  env = { DB: createDb() };
  const out = spawnSync(process.execPath, [script('create-admin.mjs'), "Test O'Admin"], { encoding: 'utf8' });
  env.DB.exec(out.stdout);
  admin = out.stderr.trim().split(' ').pop();
});

test('bez platného kódu sa k denníku nedá dostať', async () => {
  assert.equal((await call('GET', '/api/workouts')).status, 401);
  assert.equal((await call('GET', '/api/workouts', 'ZLYK-ODXX')).status, 401);
});

test('kód zo skriptu prihlási správcu, aj malými písmenami a bez pomlčiek', async () => {
  const { status, body } = await call('GET', '/api/me', admin.toLowerCase().replaceAll('-', ''));
  assert.equal(status, 200);
  assert.equal(body.user.admin, true);
  assert.equal(body.user.name, "Test O'Admin");
});

test('každý vidí len svoj denník a účty spravuje len správca', async () => {
  const friend = await addUser('Kamarát');
  await call('PUT', '/api/workouts/w1', admin, workout('r1'));
  assert.equal((await call('GET', '/api/workouts', admin)).body.workouts.length, 1);
  assert.equal((await call('GET', '/api/workouts', friend)).body.workouts.length, 0);
  assert.equal((await call('GET', '/api/admin/users', friend)).status, 403);
});

test('opakované odoslanie tréning nezdvojí a úprava si nechá predošlú verziu', async () => {
  await call('PUT', '/api/workouts/w1', admin, workout('r1'));
  await call('PUT', '/api/workouts/w1', admin, workout('r1'));
  await call('PUT', '/api/workouts/w1', admin, workout('r2', '45 kg'));
  const { workouts } = (await call('GET', '/api/workouts', admin)).body;
  assert.equal(workouts.length, 1);
  assert.equal(workouts[0].exercises[0].weight, '45 kg');
  const { results } = await env.DB.prepare('SELECT rev FROM workout_versions').all();
  assert.deepEqual(results.map(r => r.rev), ['r1']);
});

test('neplatný dátum sa neuloží', async () => {
  assert.equal((await call('PUT', '/api/workouts/w1', admin, { ...workout('r1'), date: '2026-02-31' })).status, 400);
});

test('nový kód zruší starý', async () => {
  const friend = await addUser('Kamarát');
  const { users } = (await call('GET', '/api/admin/users', admin)).body;
  const id = users.find(u => u.name === 'Kamarát').id;
  const fresh = (await call('POST', `/api/admin/users/${id}/code`, admin)).body.code;
  assert.equal((await call('GET', '/api/me', friend)).status, 401);
  assert.equal((await call('GET', '/api/me', fresh)).status, 200);
});

test('zmazanie účtu odstráni aj jeho tréningy', async () => {
  const friend = await addUser('Kamarát');
  await call('PUT', '/api/workouts/w1', friend, workout('r1'));
  assert.equal((await call('DELETE', '/api/me', friend)).status, 200);
  assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM workouts').first()).n, 0);
  assert.equal((await call('DELETE', '/api/me', admin)).status, 400);
});

test('vypnutý AI Kouč sa nevolá', async () => {
  env.OPENAI_API_KEY = 'test';
  assert.equal((await call('POST', '/api/chat', admin, { message: 'ahoj' })).status, 403);
});

test('súbory z public/ sa cez databázu vrátia bez zmeny', async () => {
  env.DB.exec(execFileSync(process.execPath, [script('build-files.mjs')], { encoding: 'utf8', maxBuffer: 1e8 }));
  for (const [path, name] of [['/', 'index.html'], ['/sw.js', 'sw.js'], ['/icon-192.png', 'icon-192.png']]) {
    const res = await worker.fetch(new Request('https://igainz.test' + path), env);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), readFileSync(new URL('../public/' + name, import.meta.url)));
  }
});
