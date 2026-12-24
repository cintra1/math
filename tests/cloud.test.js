import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend, createStorage } from '../src/core/storage.js';
import { createCloud } from '../src/core/cloud.js';
import { createCloudLeaderboard } from '../src/core/cloud-leaderboard.js';
import { createLeaderboard } from '../src/core/leaderboard.js';
import { createSync, collectLocal, mergeData, applyData, isSyncedKey, rankByForBoard } from '../src/core/sync.js';

const CONFIG = { apiKey: 'KEY', projectId: 'demo' };
const fresh = () => createStorage(createMemoryBackend());
const ROOT = 'projects/demo/databases/(default)/documents';
const num = (f) => Number(f.integerValue ?? f.doubleValue);

// Firebase de mentira: auth anônima + o pedaço do Firestore REST que o app usa.
// (As regras de verdade são testadas no emulador oficial, fora desta suíte.)
function fakeFirebase({ failing = false } = {}) {
  const db = { docs: new Map(), calls: [], failing, refreshStatus: 200 };
  let users = 0;
  const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  const tokens = new Map();
  const entries = (board) => [...db.docs]
    .filter(([k]) => k.startsWith(`boards/${board}/entries/`))
    .map(([k, fields]) => ({ name: `${ROOT}/${k}`, fields }));

  async function fetchImpl(url, init = {}) {
    const u = new URL(url);
    const method = init.method ?? 'GET';
    const form = init.headers['Content-Type'] === 'application/x-www-form-urlencoded';
    const body = init.body && !form ? JSON.parse(init.body) : init.body;
    const path = decodeURIComponent(u.pathname);
    db.calls.push({ method, path, host: u.host, headers: init.headers, body });
    if (db.failing) throw new TypeError('offline');

    if (u.host === 'identitytoolkit.googleapis.com') {
      const id = `user-${++users}`;
      tokens.set(`tok-${id}`, id);
      return json({ idToken: `tok-${id}`, refreshToken: `ref-${id}`, localId: id, expiresIn: '3600' });
    }
    if (u.host === 'securetoken.googleapis.com') {
      if (db.refreshStatus !== 200) return json({}, db.refreshStatus);
      const id = new URLSearchParams(body).get('refresh_token').replace('ref-', '');
      tokens.set(`tok2-${id}`, id);
      return json({ id_token: `tok2-${id}`, refresh_token: `ref-${id}`, user_id: id, expires_in: '3600' });
    }

    const rel = path.slice(`/v1/${ROOT}`.length).replace(/^\//, '');
    const query = rel.match(/^boards\/(.+):(runQuery|runAggregationQuery)$/);
    if (query?.[1].includes(':')) return json({}, 400);
    if (query?.[2] === 'runQuery') {
      const { orderBy, limit } = body.structuredQuery;
      const dir = orderBy[0].direction === 'ASCENDING' ? 1 : -1;
      const rows = entries(query[1]).sort((a, b) => dir * (num(a.fields.value) - num(b.fields.value)));
      return json(rows.slice(0, limit).map((document) => ({ document })));
    }
    if (!tokens.has((init.headers.Authorization || '').replace('Bearer ', ''))) return json({}, 401);
    if (query) {
      const { op, value } = body.structuredAggregationQuery.structuredQuery.where.fieldFilter;
      const ahead = entries(query[1]).filter((e) => (op === 'LESS_THAN' ? num(e.fields.value) < num(value) : num(e.fields.value) > num(value)));
      return json([{ result: { aggregateFields: { ahead: { integerValue: String(ahead.length) } } } }]);
    }
    if (rel === ':commit') {
      for (const w of body.writes) {
        if (w.delete) db.docs.delete(w.delete.slice(ROOT.length + 1));
        else db.docs.set(w.update.name.slice(ROOT.length + 1), w.update.fields);
      }
      return json({});
    }
    if (method === 'PATCH') { db.docs.set(rel, body.fields); return json({}); }
    if (rel.endsWith('/boards')) {
      return json({ documents: [...db.docs.keys()].filter((k) => k.startsWith(`${rel}/`)).map((k) => ({ name: `${ROOT}/${k}` })) });
    }
    const fields = db.docs.get(rel);
    return fields ? json({ name: `${ROOT}/${rel}`, fields }) : json({}, 404);
  }
  const under = (prefix) => [...db.docs].filter(([k]) => k.startsWith(prefix)).map(([, v]) => v);
  db.players = () => [...db.docs].filter(([k]) => /^players\/[^/]+$/.test(k))
    .map(([, f]) => ({ name: f.name.stringValue, data: JSON.parse(f.data.stringValue) }));
  db.scores = () => under('boards/').map((f) => ({ value: num(f.value) }));
  return { db, fetchImpl };
}

const make = (opts) => {
  const fake = fakeFirebase(opts);
  const storage = fresh();
  const cloud = createCloud({ config: CONFIG, storage, fetchImpl: fake.fetchImpl, now: () => 1_000_000 });
  return { fake, storage, cloud };
};

test('sem config a nuvem fica desligada e não chama a rede', async () => {
  let called = 0;
  const cloud = createCloud({ config: { apiKey: '', projectId: '' }, storage: fresh(), fetchImpl: async () => { called++; } });
  assert.equal(cloud.enabled, false);
  await assert.rejects(() => cloud.pullPlayer());
  assert.equal(called, 0);
});

test('cria sessão anônima uma vez e reaproveita', async () => {
  const { fake, cloud, storage } = make();
  await cloud.pullPlayer();
  await cloud.pullPlayer();
  assert.equal(fake.db.calls.filter((c) => c.host === 'identitytoolkit.googleapis.com').length, 1);
  assert.equal(cloud.userId(), 'user-1');
  assert.equal(storage.get('cloud:session').user_id, 'user-1');
  const read = fake.db.calls.find((c) => c.path.includes('/players/'));
  assert.equal(read.headers.Authorization, 'Bearer tok-user-1');
});

const expiring = () => ({ access_token: 'x', refresh_token: 'ref-user-9', expires_at: 1_000_000 / 1000 + 10, user_id: 'user-9' });

test('renova a sessão perto de vencer', async () => {
  const { fake, storage } = make();
  storage.set('cloud:session', expiring());
  const cloud = createCloud({ config: CONFIG, storage, fetchImpl: fake.fetchImpl, now: () => 1_000_000 });
  await cloud.pullPlayer();
  assert.equal(storage.get('cloud:session').access_token, 'tok2-user-9');
});

test('falha passageira ao renovar não troca de conta; token recusado cria outra', async () => {
  const { fake, storage } = make();
  storage.set('cloud:session', expiring());
  const cloud = createCloud({ config: CONFIG, storage, fetchImpl: fake.fetchImpl, now: () => 1_000_000 });
  fake.db.refreshStatus = 503;
  await assert.rejects(() => cloud.pullPlayer());
  assert.equal(storage.get('cloud:session').user_id, 'user-9');
  fake.db.refreshStatus = 400;
  await cloud.pullPlayer();
  assert.equal(storage.get('cloud:session').user_id, 'user-1');
});

test('envia e baixa o progresso do jogador', async () => {
  const { fake, cloud } = make();
  assert.equal(await cloud.pullPlayer(), null);
  await cloud.pushPlayer({ name: 'Ana', data: { v: 1, stars: { a: 3 } } });
  const row = await cloud.pullPlayer();
  assert.deepEqual(row.data, { v: 1, stars: { a: 3 } });
  assert.equal(fake.db.players().length, 1);
});

test('ranking global: guarda o melhor e devolve a posição; top 10 marca o próprio jogador', async () => {
  const { cloud } = make();
  assert.equal(await cloud.submitScore({ board: 'sprint:add:easy', rankBy: 'score', name: 'Ana', value: 100, correct: 5 }), 1);
  assert.equal(await cloud.submitScore({ board: 'sprint:add:easy', rankBy: 'score', name: 'Ana', value: 50, correct: 2 }), 1);
  const top = await cloud.topScores('sprint:add:easy', 'score');
  assert.equal(top.length, 1);
  assert.equal(top[0].value, 100);
  assert.equal(top[0].mine, true);
});

test('leitura pública do ranking funciona sem sessão (usa só a chave de API)', async () => {
  const { fake, cloud } = make();
  assert.deepEqual(await cloud.topScores('x', 'time'), []);
  const call = fake.db.calls.at(-1);
  assert.equal(call.headers.Authorization, undefined);
  assert.equal(call.body.structuredQuery.orderBy[0].direction, 'ASCENDING');
  assert.equal(fake.db.calls.length, 1);
});

test('deleteMine apaga progresso e posições do jogador', async () => {
  const { fake, cloud } = make();
  await cloud.pushPlayer({ name: 'A', data: {} });
  await cloud.submitScore({ board: 'b', rankBy: 'score', name: 'A', value: 1, correct: 0 });
  await cloud.deleteMine();
  assert.equal(fake.db.docs.size, 0);
});

test('mergeData: recordes pessoais só melhoram; nuvem manda se não há edição local', () => {
  const local = { v: 1, player: 'L', settings: { sound: false }, lastSetup: null, stars: { a: 1 }, stats: { add: { answered: 1 } }, pb: { 'sprint:add:easy': 50, 'timeattack:add:easy': 9000 } };
  const remote = { v: 1, player: 'R', settings: { sound: true }, lastSetup: null, stars: { a: 3, b: 2 }, stats: { add: { answered: 40 } }, pb: { 'sprint:add:easy': 80, 'timeattack:add:easy': 7000 } };
  const m = mergeData(local, remote, { localDirty: false });
  assert.equal(m.player, 'R');
  assert.deepEqual(m.stars, { a: 3, b: 2 });
  assert.equal(m.pb['sprint:add:easy'], 80);
  assert.equal(m.pb['timeattack:add:easy'], 7000); // tempo: menor é melhor
  const d = mergeData(local, remote, { localDirty: true });
  assert.equal(d.player, 'L');
  assert.deepEqual(d.stats, local.stats);
  assert.deepEqual(d.stars, { a: 1 });
});

test('isSyncedKey e rankByForBoard', () => {
  assert.equal(isSyncedKey('stars'), true);
  assert.equal(isSyncedKey('pb:sprint:add:easy'), true);
  assert.equal(isSyncedKey('lb:sprint:add:easy'), false);
  assert.equal(isSyncedKey('cloud:session'), false);
  assert.equal(rankByForBoard('timeattack:add:easy'), 'time');
  assert.equal(rankByForBoard('daily:2026-01-01'), 'time');
  assert.equal(rankByForBoard('sprint:add:easy'), 'score');
});

test('primeira sincronização: sobe o que já existia só no aparelho (progresso e melhores resultados)', async () => {
  const { fake, cloud, storage } = make();
  storage.set('player', 'Ana');
  storage.set('stars', { s1: 2 });
  storage.set('pb:sprint:add:easy', 120);
  storage.set('lb:sprint:add:easy', [{ name: 'Ana', value: 120, correct: 6, date: 'd' }]);
  const sync = createSync({ storage, cloud });
  const res = await sync.start();
  assert.deepEqual(res, { synced: true, changed: false });
  const row = fake.db.players()[0];
  assert.equal(row.name, 'Ana');
  assert.deepEqual(row.data.stars, { s1: 2 });
  assert.equal(row.data.pb['sprint:add:easy'], 120);
  assert.equal(fake.db.scores()[0].value, 120);
  assert.equal(storage.get('cloud:migrated'), true);
  assert.equal(storage.get('cloud:dirty', false), false);
});

test('aparelho novo: baixa o progresso da nuvem para o local', async () => {
  const { fake, cloud, storage } = make();
  await cloud.pushPlayer({ name: 'Bia', data: { v: 1, player: 'Bia', stars: { s1: 3 }, stats: { add: { answered: 12, correct: 10, totalMs: 1 } }, settings: { sound: false, vibration: true, keypad: 'auto', appearance: 'dark' }, lastSetup: null, pb: { 'sprint:mul:hard': 300 } } });
  const sync = createSync({ storage, cloud });
  const res = await sync.start();
  assert.deepEqual(res, { synced: true, changed: true });
  assert.equal(storage.get('player'), 'Bia');
  assert.deepEqual(storage.get('stars'), { s1: 3 });
  assert.equal(storage.get('pb:sprint:mul:hard'), 300);
  assert.equal(storage.get('settings').appearance, 'dark');
  assert.equal(fake.db.players().length, 1);
});

test('mudanças locais marcam pendente e sobem com flush; chaves locais não sobem', async () => {
  const { fake, cloud, storage } = make();
  const timers = [];
  const sync = createSync({ storage, cloud, setTimer: (fn) => (timers.push(fn), timers.length), clearTimer: () => {} });
  await sync.start();
  const posts = () => fake.db.calls.filter((c) => c.method === 'PATCH').length;
  const before = posts();
  sync.storage.set('lb:x', [1]);
  assert.equal(storage.get('cloud:dirty', false), false);
  sync.storage.set('stars', { s1: 1 });
  assert.equal(storage.get('cloud:dirty'), true);
  assert.equal(await sync.flush(), true);
  assert.equal(posts(), before + 1);
  assert.equal(storage.get('cloud:dirty', false), false);
  assert.deepEqual(fake.db.players()[0].data.stars, { s1: 1 });
});

test('offline: sincronização falha em silêncio, dados locais intactos e pendência mantida', async () => {
  const { cloud, storage } = make({ failing: true });
  storage.set('stars', { s1: 1 });
  const sync = createSync({ storage, cloud, setTimer: () => 0, clearTimer: () => {} });
  sync.storage.set('stars', { s1: 2 });
  assert.deepEqual(await sync.start(), { synced: false, changed: false });
  assert.equal(sync.state(), 'offline');
  assert.deepEqual(storage.get('stars'), { s1: 2 });
  assert.equal(storage.get('cloud:dirty'), true);
});

test('ranking global com fila: sem internet enfileira e reenvia depois', async () => {
  const { fake, cloud, storage } = make();
  const lb = createCloudLeaderboard(createLeaderboard(storage), cloud, storage);
  fake.db.failing = true;
  assert.equal(await lb.submit('sprint:add:easy', { name: 'Ana', value: 90, correct: 4 }, 'score'), null);
  assert.equal(storage.get('cloud:outbox').length, 1);
  assert.equal((await lb.fetchTop('sprint:add:easy', 'score')).source, 'local');
  fake.db.failing = false;
  assert.equal(await lb.flushOutbox(), 1);
  assert.equal(storage.get('cloud:outbox').length, 0);
  const top = await lb.fetchTop('sprint:add:easy', 'score');
  assert.equal(top.source, 'cloud');
  assert.equal(top.entries[0].value, 90);
});

test('fila offline guarda o melhor resultado de cada placar', async () => {
  const { fake, cloud, storage } = make({ failing: true });
  const lb = createCloudLeaderboard(createLeaderboard(storage), cloud, storage);
  await lb.submit('sprint:add:easy', { name: 'Ana', value: 90 }, 'score');
  await lb.submit('sprint:add:easy', { name: 'Ana', value: 40 }, 'score');
  await lb.submit('timeattack:add:easy', { name: 'Ana', value: 9000 }, 'time');
  await lb.submit('timeattack:add:easy', { name: 'Ana', value: 12000 }, 'time');
  assert.deepEqual(storage.get('cloud:outbox').map((x) => x.value), [90, 9000]);
  fake.db.failing = false;
  assert.equal(await lb.flushOutbox(), 2);
});

test('sem nuvem o ranking cai no local e submit não faz nada', async () => {
  const storage = fresh();
  const cloud = createCloud({ config: { apiKey: '', projectId: '' }, storage });
  const lb = createCloudLeaderboard(createLeaderboard(storage), cloud, storage);
  lb.add('k', { name: 'A', value: 5 }, 'score');
  assert.equal(lb.cloud, false);
  assert.equal(await lb.submit('k', { name: 'A', value: 5 }, 'score'), null);
  assert.equal((await lb.fetchTop('k', 'score')).entries.length, 1);
});

test('collectLocal/applyData fazem ida e volta', () => {
  const a = fresh();
  a.set('player', 'Ana'); a.set('stars', { x: 1 }); a.set('pb:sprint:add:easy', 10); a.set('settings', { sound: false, vibration: true, keypad: 'auto', appearance: 'auto' });
  const data = collectLocal(a, a.keys());
  const b = fresh();
  applyData(b, data);
  assert.deepEqual(collectLocal(b, b.keys()), data);
});
