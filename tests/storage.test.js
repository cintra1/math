import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend, createStorage, storage } from '../src/core/storage.js';

test('createMemoryBackend implementa getItem/setItem/removeItem/clear', () => {
  const b = createMemoryBackend();
  assert.equal(b.getItem('k'), null);
  b.setItem('k', 'v');
  assert.equal(b.getItem('k'), 'v');
  b.removeItem('k');
  assert.equal(b.getItem('k'), null);
  b.setItem('x', '1');
  b.setItem('y', '2');
  b.clear();
  assert.equal(b.getItem('x'), null);
  assert.equal(b.getItem('y'), null);
});

test('createStorage com backend em memória fica disponível e persiste na instância', () => {
  const s = createStorage(createMemoryBackend());
  assert.equal(s.available, true);
  assert.equal(s.set('score', 10), true);
  assert.equal(s.get('score', 0), 10);
});

test('chaves recebem prefixo mathsprint: e valores são JSON', () => {
  const backend = createMemoryBackend();
  const s = createStorage(backend);
  s.set('player', { name: 'Ana', stars: 3 });
  assert.equal(backend.getItem('mathsprint:player'), '{"name":"Ana","stars":3}');
  assert.equal(backend.getItem('player'), null);
  assert.deepEqual(s.get('player', null), { name: 'Ana', stars: 3 });
});

test('get com chave ausente retorna fallback', () => {
  const s = createStorage(createMemoryBackend());
  assert.equal(s.get('nope', 'padrão'), 'padrão');
  assert.equal(s.get('nope', 0), 0);
});

test('get com JSON inválido retorna fallback sem lançar', () => {
  const backend = createMemoryBackend();
  backend.setItem('mathsprint:bad', '{nao-e-json');
  const s = createStorage(backend);
  assert.equal(s.get('bad', 'fb'), 'fb');
});

test('set aceita null, booleanos e arrays; get os devolve', () => {
  const s = createStorage(createMemoryBackend());
  s.set('n', null);
  s.set('b', false);
  s.set('a', [1, 2, 3]);
  assert.equal(s.get('n', 'x'), null);
  assert.equal(s.get('b', true), false);
  assert.deepEqual(s.get('a', []), [1, 2, 3]);
});

test('set de valor não serializável (undefined) retorna false sem lançar', () => {
  const s = createStorage(createMemoryBackend());
  assert.equal(s.set('u', undefined), false);
});

test('remove apaga a chave', () => {
  const s = createStorage(createMemoryBackend());
  s.set('k', 'v');
  s.remove('k');
  assert.equal(s.get('k', 'gone'), 'gone');
});

test('createStorage sem backend (undefined) usa memória e available=false', () => {
  const s = createStorage(undefined);
  assert.equal(s.available, false);
  assert.equal(s.set('a', 1), true);
  assert.equal(s.get('a', 0), 1);
});

test('createStorage com null usa memória e available=false', () => {
  const s = createStorage(null);
  assert.equal(s.available, false);
  s.set('a', 'x');
  assert.equal(s.get('a', ''), 'x');
});

test('backend que lança ao testar escrita cai para memória com available=false', () => {
  const broken = {
    getItem() { throw new Error('boom'); },
    setItem() { throw new Error('QuotaExceeded'); },
    removeItem() { throw new Error('boom'); },
    clear() { throw new Error('boom'); },
  };
  const s = createStorage(broken);
  assert.equal(s.available, false);
  assert.equal(s.set('k', 5), true);
  assert.equal(s.get('k', 0), 5);
  s.remove('k');
  assert.equal(s.get('k', 'vazio'), 'vazio');
});

test('falha de escrita após inicialização retorna false sem lançar', () => {
  let failing = false;
  const inner = createMemoryBackend();
  const backend = {
    getItem: (k) => inner.getItem(k),
    setItem: (k, v) => {
      if (failing) throw new Error('QuotaExceeded');
      inner.setItem(k, v);
    },
    removeItem: (k) => inner.removeItem(k),
    clear: () => inner.clear(),
  };
  const s = createStorage(backend);
  assert.equal(s.available, true);
  failing = true;
  assert.doesNotThrow(() => s.set('k', 1));
  assert.equal(s.set('k', 1), false);
});

test('get e remove não lançam mesmo com backend quebrado após inicialização', () => {
  let broken = false;
  const inner = createMemoryBackend();
  const backend = {
    getItem: (k) => { if (broken) throw new Error('boom'); return inner.getItem(k); },
    setItem: (k, v) => inner.setItem(k, v),
    removeItem: (k) => { if (broken) throw new Error('boom'); inner.removeItem(k); },
    clear: () => inner.clear(),
  };
  const s = createStorage(backend);
  broken = true;
  assert.equal(s.get('x', 'fb'), 'fb');
  assert.doesNotThrow(() => s.remove('x'));
});

test('instância padrão exportada não lança no Node e tem a interface completa', () => {
  assert.equal(typeof storage.available, 'boolean');
  assert.equal(typeof storage.get, 'function');
  assert.equal(typeof storage.set, 'function');
  assert.equal(typeof storage.remove, 'function');
  assert.equal(storage.get('inexistente', 'ok'), 'ok');
});
