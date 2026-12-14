// Controlla che APP_FILES in sw.js elenchi tutti i file dell'app (offline completo)
// e nessun file inesistente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const CACHED_DIRS = ['js', 'css', 'fonts', 'icons', 'lib'];
const CACHED_EXT = /\.(js|css|woff2?|ttf|png|svg|webp|json)$/;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path.split('\\').join('/')];
  });
}

function appFiles() {
  const sw = readFileSync('sw.js', 'utf8');
  const block = sw.match(/const APP_FILES = \[([\s\S]*?)\];/);
  assert.ok(block, 'APP_FILES non trovato in sw.js');
  return [...block[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((m) => m[1]);
}

test('APP_FILES contiene tutti i file dell\'app', () => {
  const listed = new Set(appFiles());
  const missing = CACHED_DIRS.flatMap(walk)
    .filter((f) => CACHED_EXT.test(f))
    .filter((f) => !listed.has(f));
  assert.deepEqual(missing, [], 'aggiungere in APP_FILES (e aumentare CACHE_VERSION)');
});

test('APP_FILES non elenca file inesistenti', () => {
  const ghosts = appFiles().filter((f) => f !== './' && !existsSync(f));
  assert.deepEqual(ghosts, []);
});
