// npm test — API-ды уақытша қалтада тексереді (нағыз wishes.json өзгермейді).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, copyFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, validateWish } from './app.js';

const here = path.dirname(fileURLToPath(import.meta.url));

async function start() {
  const dir = await mkdtemp(path.join(tmpdir(), 'zhyrau-'));
  await copyFile(path.join(here, 'data', 'questions.json'), path.join(dir, 'questions.json'));
  await writeFile(path.join(dir, 'wishes.json'), '[]');
  const server = createApp({ dataDir: dir }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  return { base, close: () => server.close() };
}

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('validateWish', () => {
  assert.ok(validateWish('').error);
  assert.ok(validateWish('   ').error);
  assert.ok(validateWish('ә'.repeat(141)).error);
  assert.equal(validateWish('ә'.repeat(140)).text.length, 140);
  assert.ok(validateWish('<b>сәлем</b>').error);
  assert.ok(validateWish(42).error);
  assert.equal(validateWish('  Елім  аман болсын! ').text, 'Елім аман болсын!');
});

test('API', async () => {
  const { base, close } = await start();
  try {
    const qs = await (await fetch(`${base}/questions`)).json();
    assert.equal(qs.length, 8);
    assert.ok(qs.every((q) => !('answer' in q) && !('explanation' in q) && q.options.length === 4));

    const ok = await (await post(`${base}/check`, { id: 'q1', answer: 1 })).json();
    assert.equal(ok.correct, true);
    assert.ok(ok.explanation);
    const bad = await (await post(`${base}/check`, { id: 'q1', answer: 0 })).json();
    assert.equal(bad.correct, false);
    assert.equal((await post(`${base}/check`, { id: 'q1', answer: 9 })).status, 400);
    assert.equal((await post(`${base}/check`, { id: 'zzz', answer: 0 })).status, 404);

    assert.equal((await post(`${base}/wishes`, { text: '' })).status, 400);
    assert.equal((await post(`${base}/wishes`, { text: 'а'.repeat(141) })).status, 400);
    assert.equal((await post(`${base}/wishes`, { text: '<script>x</script>' })).status, 400);
    const r = await post(`${base}/wishes`, { text: 'Елім аман болсын!' });
    assert.equal(r.status, 201);
    const list = await (await fetch(`${base}/wishes`)).json();
    assert.equal(list.at(-1).text, 'Елім аман болсын!');

    // жиілік шектеуі: бір минутта 5-тен көп POST /wishes болмайды
    let limited = false;
    for (let i = 0; i < 6; i++) if ((await post(`${base}/wishes`, { text: 'тілек ' + i })).status === 429) limited = true;
    assert.ok(limited);

    const broken = await fetch(`${base}/wishes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
    assert.equal(broken.status, 400);
  } finally {
    close();
  }
});
