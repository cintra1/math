// Configurações do usuário (som, vibração, teclado na tela, aparência). Módulo puro: recebe um storage.

export const DEFAULT_SETTINGS = Object.freeze({ sound: true, vibration: true, keypad: 'auto', appearance: 'auto' });

const KEYPAD_MODES = ['auto', 'always', 'never'];
const APPEARANCES = ['auto', 'light', 'dark'];
const STORAGE_KEY = 'settings';

function isValid(key, value) {
  if (key === 'sound' || key === 'vibration') return typeof value === 'boolean';
  if (key === 'keypad') return KEYPAD_MODES.includes(value);
  if (key === 'appearance') return APPEARANCES.includes(value);
  return false;
}

// Valores inválidos ou ausentes caem no default de cada chave.
function sanitize(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (isValid(key, src[key])) out[key] = src[key];
  }
  return out;
}

export function createSettings(storage) {
  const read = () => sanitize(storage.get(STORAGE_KEY, null));

  return {
    get() {
      return read();
    },
    // Mescla o patch no estado atual; chaves inválidas são ignoradas (mantêm o valor atual).
    set(patch) {
      const current = read();
      const next = { ...current };
      if (patch && typeof patch === 'object') {
        for (const key of Object.keys(DEFAULT_SETTINGS)) {
          if (isValid(key, patch[key])) next[key] = patch[key];
        }
      }
      storage.set(STORAGE_KEY, next);
      return { ...next };
    },
    reset() {
      storage.remove(STORAGE_KEY);
      return { ...DEFAULT_SETTINGS };
    },
  };
}

// 'always' → sempre; 'never' → nunca; 'auto' → só em telas de toque.
export function shouldShowKeypad(settings, isTouch) {
  const mode = settings?.keypad;
  if (mode === 'always') return true;
  if (mode === 'never') return false;
  return Boolean(isTouch);
}
