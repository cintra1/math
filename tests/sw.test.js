// Verifica o service worker (PRECACHE), o manifest e os ícones do PWA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const toRel = (full) => relative(ROOT, full).split(sep).join('/');

function precacheList() {
  const src = read('sw.js');
  const m = src.match(/const PRECACHE = \[([\s\S]*?)\];/);
  assert.ok(m, 'sw.js deve declarar const PRECACHE = [ ... ];');
  return [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]);
}

function expectedPrecache() {
  const jsUnderSrc = walk(join(ROOT, 'src'))
    .map(toRel)
    .filter((p) => p.endsWith('.js'));
  const icons = walk(join(ROOT, 'icons')).map(toRel);
  const images = walk(join(ROOT, 'img')).map(toRel);
  const fonts = fontFiles();
  return ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', ...fonts, ...jsUnderSrc, ...icons, ...images];
}

// Fontes embarcadas (fonts/*.woff2): todas precisam estar no PRECACHE para funcionar offline.
function fontFiles() {
  return readdirSync(join(ROOT, 'fonts'))
    .filter((name) => name.endsWith('.woff2'))
    .map((name) => `fonts/${name}`)
    .sort();
}

function pngSize(path) {
  const buf = readFileSync(path);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  assert.deepEqual([...buf.subarray(0, 8)], sig, `${path} não é PNG`);
  assert.equal(buf.toString('ascii', 12, 16), 'IHDR', `${path} sem chunk IHDR`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('PRECACHE contém exatamente os arquivos do site', () => {
  const list = precacheList();
  const expected = expectedPrecache();
  assert.equal(new Set(list).size, list.length, 'PRECACHE sem duplicatas');
  assert.deepEqual([...list].sort(), list, 'PRECACHE em ordem alfabética');
  const missingInList = expected.filter((p) => !list.includes(p));
  const extraInList = list.filter((p) => !expected.includes(p));
  assert.deepEqual(missingInList, [], 'arquivos em disco ausentes do PRECACHE');
  assert.deepEqual(extraInList, [], 'entradas do PRECACHE que não existem em disco');
});

test('todas as fontes fonts/*.woff2 estão no PRECACHE', () => {
  const list = precacheList();
  const fonts = fontFiles();
  assert.ok(fonts.length >= 2, 'fontes Geist embarcadas');
  for (const font of fonts) assert.ok(list.includes(font), `fonte fora do PRECACHE: ${font}`);
});

test('todas as entradas do PRECACHE existem como arquivo', () => {
  for (const p of precacheList()) {
    if (p === './') continue;
    assert.ok(existsSync(join(ROOT, p)), `PRECACHE aponta para arquivo inexistente: ${p}`);
  }
});

test('manifest.webmanifest é JSON válido com os campos do PWA', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.name, 'Fibo — Cálculo Mental Rápido');
  assert.equal(manifest.short_name, 'Fibo');
  assert.equal(manifest.lang, 'pt-BR');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#120d0a');
  assert.equal(manifest.theme_color, '#120d0a');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'ícones 192, 512 e maskable');
});

test('ícones do manifest existem e têm o tamanho declarado', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const purposes = new Set();
  for (const icon of manifest.icons) {
    assert.ok(!icon.src.startsWith('/') && !icon.src.startsWith('http'), `caminho relativo: ${icon.src}`);
    const path = join(ROOT, icon.src);
    assert.ok(existsSync(path), `ícone inexistente: ${icon.src}`);
    const [w, h] = icon.sizes.split('x').map(Number);
    const size = pngSize(path);
    assert.equal(size.width, w, `${icon.src} largura`);
    assert.equal(size.height, h, `${icon.src} altura`);
    purposes.add(icon.purpose);
  }
  assert.ok(purposes.has('any'), 'ícone purpose any');
  assert.ok(purposes.has('maskable'), 'ícone purpose maskable');
  const sizes = manifest.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'), 'ícones 192 e 512');
});

test('apple-touch-icon é PNG 180x180', () => {
  assert.deepEqual(pngSize(join(ROOT, 'icons/apple-touch-icon.png')), { width: 180, height: 180 });
});

test('index.html referencia manifest, ícones e script do PWA', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest"/);
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png"/);
  assert.match(html, /<script type="module" src="src\/ui\/pwa\.js"><\/script>/);
  assert.match(html, /name="claude:search"/);
});
