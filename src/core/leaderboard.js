// Rankings locais (top 10 por chave) e recordes pessoais. Módulo puro, sem DOM.

export const MAX_ENTRIES = 10;
const MAX_NAME = 16;
const DEFAULT_NAME = 'Jogador';

export function leaderboardKey(modeId, operation, difficulty, dateKey) {
  if (modeId === 'daily') return `daily:${dateKey}`;
  return `${modeId}:${operation}:${difficulty}`;
}

// true se `a` é estritamente melhor que `b` segundo rankBy.
function isBetter(a, b, rankBy) {
  return rankBy === 'time' ? a < b : a > b;
}

function normalizeName(name) {
  const trimmed = String(name ?? '').trim().slice(0, MAX_NAME);
  return trimmed === '' ? DEFAULT_NAME : trimmed;
}

export function createLeaderboard(storage) {
  const lbKey = (key) => 'lb:' + key;
  const pbKey = (key) => 'pb:' + key;

  function list(key) {
    const value = storage.get(lbKey(key), []);
    return Array.isArray(value) ? value : [];
  }

  function qualifies(key, value, rankBy) {
    const entries = list(key);
    if (entries.length < MAX_ENTRIES) return true;
    return isBetter(value, entries[entries.length - 1].value, rankBy);
  }

  function add(key, entry, rankBy) {
    const entries = list(key);
    // Insere após todas as entradas de valor igual ou melhor (empate: a mais antiga fica na frente).
    let index = entries.findIndex((e) => isBetter(entry.value, e.value, rankBy));
    if (index === -1) index = entries.length;
    if (index >= MAX_ENTRIES) return 0;

    const record = {
      name: normalizeName(entry.name),
      value: entry.value,
      correct: entry.correct ?? 0,
      date: entry.date ?? new Date().toISOString(),
    };
    const next = [...entries.slice(0, index), record, ...entries.slice(index)].slice(0, MAX_ENTRIES);
    storage.set(lbKey(key), next);
    return index + 1;
  }

  function personalBest(key) {
    const value = storage.get(pbKey(key), null);
    return typeof value === 'number' ? value : null;
  }

  function updatePersonalBest(key, value, rankBy) {
    const previous = personalBest(key);
    const isNew = previous === null || isBetter(value, previous, rankBy);
    if (isNew) storage.set(pbKey(key), value);
    return { isNew, previous };
  }

  return { list, qualifies, add, personalBest, updatePersonalBest };
}
