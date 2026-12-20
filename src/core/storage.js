// Camada de persistência sobre localStorage com fallback em memória. Módulo puro, sem DOM.

const PREFIX = 'mathsprint:';
const PROBE_KEY = '__mathsprint_probe__';

export function createMemoryBackend() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    clear: () => { map.clear(); },
  };
}

// Em Node, globalThis.localStorage pode não existir ou lançar ao ser acessado.
function readGlobalLocalStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function createStorage(backend = readGlobalLocalStorage()) {
  let store = null;
  let available = false;

  try {
    if (backend) {
      backend.setItem(PROBE_KEY, '1');
      backend.removeItem(PROBE_KEY);
      store = backend;
      available = true;
    }
  } catch {
    store = null;
    available = false;
  }

  if (!store) store = createMemoryBackend();

  function get(key, fallback) {
    try {
      const raw = store.getItem(PREFIX + key);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function set(key, value) {
    try {
      const json = JSON.stringify(value);
      if (json === undefined) return false;
      store.setItem(PREFIX + key, json);
      return true;
    } catch {
      return false;
    }
  }

  function remove(key) {
    try {
      store.removeItem(PREFIX + key);
    } catch {
      // ignora: remoção é best-effort
    }
  }

  return { available, get, set, remove };
}

export const storage = createStorage();
