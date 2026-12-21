// Sincroniza o que era só local (progresso, recordes pessoais, configurações) com a nuvem.
// O armazenamento local continua sendo a fonte rápida e offline; a nuvem é cópia e recuperação.
// Módulo puro, sem DOM (recebe timers e eventos por injeção).

import { getMode } from './modes.js';

const DATA_VERSION = 1;
const PB_PREFIX = 'pb:';
const LB_PREFIX = 'lb:';
const FLAG_DIRTY = 'cloud:dirty';
const FLAG_MIGRATED = 'cloud:migrated';

const SYNCED_KEYS = new Set(['player', 'stars', 'stats', 'settings', 'lastSetup']);

export function isSyncedKey(key) {
  return SYNCED_KEYS.has(key) || key.startsWith(PB_PREFIX);
}

// Placar → critério (menor tempo ou mais pontos), pelo id do modo no início da chave.
export function rankByForBoard(board) {
  return getMode(String(board).split(':')[0])?.rankBy ?? 'score';
}

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Tudo que vai para a nuvem, num único objeto.
export function collectLocal(storage, keys) {
  const pb = {};
  for (const key of keys) {
    if (key.startsWith(PB_PREFIX)) {
      const v = storage.get(key, null);
      if (typeof v === 'number') pb[key.slice(PB_PREFIX.length)] = v;
    }
  }
  return {
    v: DATA_VERSION,
    player: storage.get('player', ''),
    settings: storage.get('settings', null),
    lastSetup: storage.get('lastSetup', null),
    stars: isObject(storage.get('stars', {})) ? storage.get('stars', {}) : {},
    stats: isObject(storage.get('stats', {})) ? storage.get('stats', {}) : {},
    pb,
  };
}

// Mescla local e nuvem. Recordes pessoais só melhoram (vale o melhor dos dois). Todo o resto (nome,
// configurações, estatísticas, estrelas) fica com o lado que mudou por último: o local, se há edição
// não enviada (ex.: o jogador zerou as estatísticas); senão a nuvem, somando estrelas de ambos.
export function mergeData(local, remote, { localDirty }) {
  if (!remote || !isObject(remote)) return local;
  const pick = (key) => (localDirty ? local[key] : (remote[key] ?? local[key]));

  const stars = localDirty ? { ...(local.stars ?? {}) } : { ...(isObject(remote.stars) ? remote.stars : {}) };
  if (!localDirty) for (const [id, n] of Object.entries(local.stars ?? {})) stars[id] = Math.max(stars[id] ?? 0, n);

  const pb = { ...(isObject(remote.pb) ? remote.pb : {}) };
  for (const [key, value] of Object.entries(local.pb ?? {})) {
    const other = pb[key];
    const better = rankByForBoard(key) === 'time' ? value < other : value > other;
    if (typeof other !== 'number' || better) pb[key] = value;
  }

  return {
    v: DATA_VERSION,
    player: pick('player'),
    settings: pick('settings'),
    lastSetup: pick('lastSetup'),
    stats: pick('stats'),
    stars,
    pb,
  };
}

// Grava no armazenamento local (sem marcar como edição pendente).
export function applyData(storage, data) {
  const put = (key, value) => (value === null || value === undefined || value === '' ? storage.remove(key) : storage.set(key, value));
  put('player', data.player);
  put('settings', data.settings);
  put('lastSetup', data.lastSetup);
  storage.set('stars', isObject(data.stars) ? data.stars : {});
  storage.set('stats', isObject(data.stats) ? data.stats : {});
  for (const [key, value] of Object.entries(data.pb ?? {})) {
    if (typeof value === 'number') storage.set(PB_PREFIX + key, value);
  }
}

export function createSync({ storage, cloud, listKeys = () => storage.keys(), setTimer = setTimeout, clearTimer = clearTimeout, debounceMs = 1500 }) {
  let timer = null;
  let running = null;
  let state = cloud.enabled ? 'idle' : 'off'; // off | idle | syncing | synced | offline

  const isDirty = () => storage.get(FLAG_DIRTY, false) === true;
  const setDirty = (v) => (v ? storage.set(FLAG_DIRTY, true) : storage.remove(FLAG_DIRTY));
  const snapshot = () => collectLocal(storage, listKeys());

  async function push({ keepalive = false } = {}) {
    const data = snapshot();
    await cloud.pushPlayer({ name: data.player, data }, { keepalive });
    setDirty(false);
  }

  // Envia à nuvem os melhores resultados que já existiam só neste aparelho (uma vez).
  async function migrateLocalScores() {
    if (storage.get(FLAG_MIGRATED, false)) return;
    const name = String(storage.get('player', '') || 'Jogador');
    for (const key of listKeys()) {
      if (!key.startsWith(LB_PREFIX)) continue;
      const board = key.slice(LB_PREFIX.length);
      const best = (storage.get(key, []) ?? [])[0];
      if (!best || typeof best.value !== 'number') continue;
      await cloud.submitScore({ board, rankBy: rankByForBoard(board), name: best.name || name, value: best.value, correct: best.correct ?? 0 });
    }
    storage.set(FLAG_MIGRATED, true);
  }

  async function run() {
    state = 'syncing';
    let changed = false;
    try {
      const remote = await cloud.pullPlayer();
      const local = snapshot();
      if (!remote) {
        await push();
      } else {
        const merged = mergeData(local, remote.data, { localDirty: isDirty() });
        applyData(storage, merged);
        changed = JSON.stringify(snapshot()) !== JSON.stringify(local);
        if (isDirty() || JSON.stringify(merged) !== JSON.stringify(remote.data)) await push();
        else setDirty(false);
      }
      await migrateLocalScores();
      state = 'synced';
      return { synced: true, changed };
    } catch {
      state = 'offline';
      return { synced: false, changed: false };
    } finally {
      running = null;
    }
  }

  // Baixa/mescla na abertura do app. Devolve { synced, changed } (changed: o local mudou com o que veio da nuvem).
  function start() {
    if (!cloud.enabled) return Promise.resolve({ synced: false, changed: false });
    running ??= run();
    return running;
  }

  function schedulePush() {
    if (!cloud.enabled) return;
    setDirty(true);
    clearTimer(timer);
    timer = setTimer(() => {
      timer = null;
      push().then(() => { state = 'synced'; }, () => { state = 'offline'; });
    }, debounceMs);
  }

  // Envio imediato (ao sair da página ou quando a internet volta).
  function flush({ keepalive = false } = {}) {
    if (!cloud.enabled || !isDirty()) return Promise.resolve(false);
    clearTimer(timer);
    timer = null;
    return push({ keepalive }).then(() => { state = 'synced'; return true; }, () => { state = 'offline'; return false; });
  }

  // Armazenamento que avisa a sincronização quando uma chave sincronizável muda.
  const synced = {
    available: storage.available,
    get: (key, fallback) => storage.get(key, fallback),
    set(key, value) {
      const ok = storage.set(key, value);
      if (isSyncedKey(key)) schedulePush();
      return ok;
    },
    remove(key) {
      storage.remove(key);
      if (isSyncedKey(key)) schedulePush();
    },
  };

  return { storage: synced, start, flush, state: () => state };
}
