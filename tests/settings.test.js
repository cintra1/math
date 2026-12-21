import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend, createStorage } from '../src/core/storage.js';
import { DEFAULT_SETTINGS, createSettings, shouldShowKeypad } from '../src/core/settings.js';

const fresh = () => {
  const backend = createMemoryBackend();
  const storage = createStorage(backend);
  return { backend, storage, settings: createSettings(storage) };
};

test('defaults: som e vibração ligados, teclado automático, aparência automática', () => {
  const { settings } = fresh();
  assert.deepEqual(settings.get(), { sound: true, vibration: true, keypad: 'auto', appearance: 'auto' });
  assert.deepEqual(DEFAULT_SETTINGS, { sound: true, vibration: true, keypad: 'auto', appearance: 'auto' });
});

test('appearance aceita auto, light e dark; outros valores caem no default', () => {
  const { settings, storage } = fresh();
  assert.equal(settings.set({ appearance: 'dark' }).appearance, 'dark');
  assert.equal(settings.set({ appearance: 'light' }).appearance, 'light');
  assert.equal(settings.set({ appearance: 'auto' }).appearance, 'auto');
  assert.equal(settings.set({ appearance: 'escuro' }).appearance, 'auto');
  storage.set('settings', { appearance: 'neon' });
  assert.equal(settings.get().appearance, 'auto');
});

test('get devolve cópia: mutar o retorno não altera o estado', () => {
  const { settings } = fresh();
  const s = settings.get();
  s.sound = false;
  assert.equal(settings.get().sound, true);
});

test('set persiste e mescla o patch sem perder as outras chaves', () => {
  const { settings, storage } = fresh();
  const next = settings.set({ keypad: 'never' });
  assert.deepEqual(next, { sound: true, vibration: true, keypad: 'never', appearance: 'auto' });
  assert.equal(storage.get('settings', null).keypad, 'never');
  settings.set({ sound: false });
  assert.deepEqual(settings.get(), { sound: false, vibration: true, keypad: 'never', appearance: 'auto' });
});

test('persistência: nova instância no mesmo storage lê as preferências', () => {
  const { backend, settings } = fresh();
  settings.set({ vibration: false, keypad: 'always', appearance: 'dark' });
  const again = createSettings(createStorage(backend));
  assert.deepEqual(again.get(), { sound: true, vibration: false, keypad: 'always', appearance: 'dark' });
});

test('valores inválidos caem no default', () => {
  const { backend, storage } = fresh();
  storage.set('settings', { sound: 'sim', vibration: 0, keypad: 'sempre', appearance: 'roxo' });
  assert.deepEqual(createSettings(storage).get(), DEFAULT_SETTINGS);

  backend.setItem('mathsprint:settings', 'não é json');
  assert.deepEqual(createSettings(storage).get(), DEFAULT_SETTINGS);

  storage.set('settings', ['lista', 'não', 'objeto']);
  assert.deepEqual(createSettings(storage).get(), DEFAULT_SETTINGS);
});

test('valores inválidos num set são ignorados (mantêm o valor atual)', () => {
  const { settings } = fresh();
  settings.set({ sound: false, keypad: 'never' });
  const next = settings.set({ sound: 'talvez', keypad: 'nunca', vibration: false, appearance: 'sepia' });
  assert.deepEqual(next, { sound: false, vibration: false, keypad: 'never', appearance: 'auto' });
});

test('reset volta aos defaults e remove a chave', () => {
  const { settings, storage } = fresh();
  settings.set({ sound: false });
  assert.deepEqual(settings.reset(), DEFAULT_SETTINGS);
  assert.equal(storage.get('settings', null), null);
  assert.deepEqual(settings.get(), DEFAULT_SETTINGS);
});

test('shouldShowKeypad: tabela de decisão', () => {
  const cases = [
    ['always', false, true],
    ['always', true, true],
    ['never', false, false],
    ['never', true, false],
    ['auto', false, false],
    ['auto', true, true],
  ];
  for (const [keypad, isTouch, expected] of cases) {
    assert.equal(shouldShowKeypad({ keypad }, isTouch), expected, `${keypad} / touch=${isTouch}`);
  }
});
