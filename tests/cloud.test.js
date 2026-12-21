import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend, createStorage } from '../src/core/storage.js';
import { createCloud } from '../src/core/cloud.js';
import { createCloudLeaderboard } from '../src/core/cloud-leaderboard.js';
import { createLeaderboard } from '../src/core/leaderboard.js';
import { createSync, collectLocal, mergeData, applyData, isSyncedKey, rankByForBoard } from '../src/core/sync.js';

const CONFIG = { url: 'https://x.supabase.co/', anonKey: 'ANON' };
const fresh = () => createStorage(createMemoryBackend());

// Supabase de mentira: auth anônima, tabelas players/scores e a função submit_score.
function fakeSupabase({ failing = false } = {}) {
  const db = { players: new Map(), scores: [], calls: [], users: 0, failing };
  let userCounter = 0;
  const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  const bearerUser = new Map();

  async function fetchImpl(url, init = {}) {
    const u = new URL(url);
    const path = u.pathname + u.search;
    db.calls.push({ method: init.method ?? 'GET', path, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined });
    if (db.failing) throw new TypeError('offline');
    const body = init.body ? JSON.parse(init.body) : undefined;
    const token = (init.headers.Authorization || '').replace('Bearer ', '');

    if (u.pathname === '/auth/v1/signup') {
      const id = `user-${++userCounter}`;
      const t = `tok-${id}`;
      bearerUser.set(t, id);
      return json({ access_token: t, refresh_token: `ref-${id}`, expires_in: 3600, user: { id } });
    }
    if (u.pathname === '/auth/v1/token') {
      const id = body.refresh_token.replace('ref-', '');
      const t = `tok2-${id}-${userCounter++}`;
      bearerUser.set(t, id);
      return json({ access_token: t, refresh_token: body.refresh_token, expires_in: 3600, user: { id } });
    }
    const me = bearerUser.get(token);
    if (u.pathname === '/rest/v1/players') {
      if (!me) return json({}, 401);
      if (init.method === 'POST') { db.players.set(body.id, body); return json(null, 201); }
      if (init.method === 'DELETE') { db.players.delete(u.searchParams.get('id').replace('eq.', '')); return json(null, 204); }
      const row = db.players.get(me);
      return json(row ? [{ name: row.name, data: row.data, updated_at: row.updated_at }] : []);
    }
    if (u.pathname === '/rest/v1/rpc/submit_score') {
      if (!me) return json({}, 401);
      const { p_board, p_rank_by, p_name, p_value, p_correct } = body;
      let row = db.scores.find((r) => r.player_id === me && r.board === p_board);
      const better = (a, b) => (p_rank_by === 'time' ? a < b : a > b);
      if (!row) { row = { player_id: me, board: p_board, rank_by: p_rank_by, name: p_name, value: p_value, correct: p_correct, updated_at: 'now' }; db.scores.push(row); }
      else { row.name = p_name; if (better(p_value, row.value)) { row.value = p_value; row.correct = p_correct; } }
      return json(1 + db.scores.filter((r) => r.board === p_board && better(r.value, row.value)).length);
    }
    if (u.pathname === '/rest/v1/scores') {
      if (init.method === 'DELETE') { const id = u.searchParams.get('player_id').replace('eq.', ''); db.scores = db.scores.filter((r) => r.player_id !== id); return json(null, 204); }
      const board = u.searchParams.get('board').replace('eq.', '');
      const rows = db.scores.filter((r) => r.board === board).sort((a, b) => (a.rank_by === 'time' ? a.value - b.value : b.value - a.value));
      return json(rows.slice(0, 10).map((r) => ({ player_id: r.player_id, name: r.name, value: r.value, correct: r.correct, updated_at: r.updated_at })));
    }
    return json({}, 404);
  }
  return { db, fetchImpl };
}

const make = (opts) => {
  const fake = fakeSupabase(opts);
  const storage = fresh();
  const cloud = createCloud({ config: CONFIG, storage, fetchImpl: fake.fetchImpl, now: () => 1_000_000 });
  return { fake, storage, cloud };
};

test('sem config a nuvem fica desligada e não chama a rede', async () => {
  let called = 0;
  const cloud = createCloud({ config: { url: '', anonKey: '' }, storage: fresh(), fetchImpl: async () => { called++; } });
  assert.equal(cloud.enabled, false);
  await assert.rejects(() => cloud.pullPlayer());
  assert.equal(called, 0);
});

test('cria sessão anônima uma vez e reaproveita', async () => {
  const { fake, cloud, storage } = make();
  await cloud.pullPlayer();
  await cloud.pullPlayer();
  assert.equal(fake.db.calls.filter((c) => c.path === '/auth/v1/signup').length, 1);
  assert.equal(cloud.userId(), 'user-1');
  assert.equal(storage.get('cloud:session').user_id, 'user-1');
  const read = fake.db.calls.find((c) => c.path.startsWith('/rest/v1/players'));
  assert.equal(read.headers.apikey, 'ANON');
  assert.match(read.headers.Authorization, /^Bearer tok-user-1$/);
});

test('renova a sessão perto de vencer', async () => {
  const { fake, storage } = make();
  storage.set('cloud:session', { access_token: 'tok-user-9', refresh_token: 'ref-user-9', expires_at: 1_000_000 / 1000 + 10, user_id: 'user-9' });
  const cloud = createCloud({ config: CONFIG, storage, fetchImpl: fake.fetchImpl, now: () => 1_000_000 });
  await cloud.pullPlayer().catch(() => {});
  assert.ok(fake.db.calls.some((c) => c.path.startsWith('/auth/v1/token?grant_type=refresh_token')));
});

test('envia e baixa o progresso do jogador', async () => {
  const { fake, cloud } = make();
  assert.equal(await cloud.pullPlayer(), null);
  await cloud.pushPlayer({ name: 'Ana', data: { v: 1, stars: { a: 3 } } });
  const row = await cloud.pullPlayer();
  assert.deepEqual(row.data, { v: 1, stars: { a: 3 } });
  const post = fake.db.calls.find((c) => c.method === 'POST' && c.path === '/rest/v1/players');
  assert.equal(post.headers.Prefer, 'resolution=merge-duplicates,return=minimal');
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

test('leitura pública do ranking funciona sem sessão (usa a chave anon)', async () => {
  const { fake, cloud } = make();
  await cloud.topScores('x', 'time');
  const call = fake.db.calls.at(-1);
  assert.equal(call.headers.Authorization, 'Bearer ANON');
  assert.match(call.path, /order=value\.asc/);
  assert.equal(fake.db.calls.some((c) => c.path === '/auth/v1/signup'), false);
});

test('deleteMine apaga progresso e posições do jogador', async () => {
  const { fake, cloud } = make();
  await cloud.pushPlayer({ name: 'A', data: {} });
  await cloud.submitScore({ board: 'b', rankBy: 'score', name: 'A', value: 1, correct: 0 });
  await cloud.deleteMine();
  assert.equal(fake.db.players.size, 0);
  assert.equal(fake.db.scores.length, 0);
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
  const row = [...fake.db.players.values()][0];
  assert.equal(row.name, 'Ana');
  assert.deepEqual(row.data.stars, { s1: 2 });
  assert.equal(row.data.pb['sprint:add:easy'], 120);
  assert.equal(fake.db.scores[0].value, 120);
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
  assert.ok(fake.db.players.size === 1);
});

test('mudanças locais marcam pendente e sobem com flush; chaves locais não sobem', async () => {
  const { fake, cloud, storage } = make();
  const timers = [];
  const sync = createSync({ storage, cloud, setTimer: (fn) => (timers.push(fn), timers.length), clearTimer: () => {} });
  await sync.start();
  const posts = () => fake.db.calls.filter((c) => c.method === 'POST' && c.path === '/rest/v1/players').length;
  const before = posts();
  sync.storage.set('lb:x', [1]);
  assert.equal(storage.get('cloud:dirty', false), false);
  sync.storage.set('stars', { s1: 1 });
  assert.equal(storage.get('cloud:dirty'), true);
  assert.equal(await sync.flush(), true);
  assert.equal(posts(), before + 1);
  assert.equal(storage.get('cloud:dirty', false), false);
  assert.deepEqual([...fake.db.players.values()][0].data.stars, { s1: 1 });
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

test('sem nuvem o ranking cai no local e submit não faz nada', async () => {
  const storage = fresh();
  const cloud = createCloud({ config: { url: '', anonKey: '' }, storage });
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
