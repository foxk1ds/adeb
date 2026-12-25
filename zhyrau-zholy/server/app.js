// Express-қосымша: API (тест, тілектер) және жиналған клиентті тарату.
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const MAX_WISH = 140;
const MAX_STORED = 300;

/** Тілек мәтінін тексереді. Қате болса — қазақша хабар, дұрыс болса — тазаланған мәтін. */
export function validateWish(raw) {
  if (typeof raw !== 'string') return { error: 'Тілек мәтін түрінде болуы керек.' };
  // басқару таңбаларын алып тастап, бос орындарды біріктіреміз
  const text = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return { error: 'Тілек бос болмауы керек.' };
  if ([...text].length > MAX_WISH) return { error: `Тілек ${MAX_WISH} таңбадан аспауы керек.` };
  if (/[<>]/.test(text)) return { error: 'HTML белгілеріне (< >) рұқсат жоқ.' };
  return { text };
}

export function createApp({ dataDir = path.join(here, 'data'), clientDir = null, wishesFile = path.join(dataDir, 'wishes.json') } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', false);

  const questionsFile = path.join(dataDir, 'questions.json');

  const loadJson = async (file, fallback) => {
    try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; }
  };

  // Жазуды кезекке қоямыз: бір уақытта екі сұрау файлды бүлдірмейді.
  let writeQueue = Promise.resolve();
  const saveWishes = (list) => {
    writeQueue = writeQueue.then(async () => {
      const tmp = wishesFile + '.tmp';
      await writeFile(tmp, JSON.stringify(list, null, 2));
      await rename(tmp, wishesFile);
    });
    return writeQueue;
  };

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });

  const api = express.Router();
  api.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Сұрау тым көп. Бір минуттан кейін қайталаңыз.' } }));
  api.use(express.json({ limit: '4kb' }));

  api.get('/questions', async (_req, res) => {
    const qs = await loadJson(questionsFile, []);
    // дұрыс жауап пен түсіндірме клиентке жіберілмейді
    res.json(qs.map(({ id, question, options }) => ({ id, question, options })));
  });

  api.post('/check', async (req, res) => {
    const { id, answer } = req.body ?? {};
    const qs = await loadJson(questionsFile, []);
    const q = qs.find((x) => x.id === id);
    if (!q) return res.status(404).json({ error: 'Мұндай сұрақ жоқ.' });
    if (!Number.isInteger(answer) || answer < 0 || answer >= q.options.length)
      return res.status(400).json({ error: 'Жауап нөмірі дұрыс емес.' });
    res.json({ correct: answer === q.answer, correctIndex: q.answer, explanation: q.explanation });
  });

  api.get('/wishes', async (_req, res) => {
    const list = await loadJson(wishesFile, []);
    res.json(list.slice(-60));
  });

  const wishLimiter = rateLimit({ windowMs: 60_000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Тым жиі жіберілді. Бір минут күте тұрыңыз.' } });

  api.post('/wishes', wishLimiter, async (req, res) => {
    const v = validateWish(req.body?.text);
    if (v.error) return res.status(400).json({ error: v.error });
    const list = await loadJson(wishesFile, []);
    const wish = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: v.text, createdAt: new Date().toISOString() };
    list.push(wish);
    try {
      await saveWishes(list.slice(-MAX_STORED));
    } catch {
      return res.status(500).json({ error: 'Тілекті сақтау мүмкін болмады.' });
    }
    res.status(201).json(wish);
  });

  api.use((_req, res) => res.status(404).json({ error: 'Мұндай API жоқ.' }));
  // JSON қате жазылса, т.б.
  api.use((err, _req, res, _next) => {
    res.status(err.status && err.status < 500 ? err.status : 500).json({ error: 'Сұрау дұрыс емес.' });
  });

  app.use('/api', api);

  if (clientDir && existsSync(clientDir)) {
    app.use(express.static(clientDir, { maxAge: '1h', index: 'index.html' }));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }
  return app;
}
