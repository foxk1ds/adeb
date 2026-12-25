// Тест: сұрақтар серверден келеді, жауапты сервер тексереді.
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { api, type CheckResult, type Question } from '../lib/api';
import { world } from '../lib/store';
import { sound } from '../lib/audio';

export function Quiz() {
  const [qs, setQs] = useState<Question[] | null>(null);
  const [error, setError] = useState('');
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [res, setRes] = useState<CheckResult | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError('');
    api.questions().then(setQs).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const restart = () => {
    setIdx(0);
    setPicked(null);
    setRes(null);
    setScore(0);
    setDone(false);
  };

  const choose = async (i: number) => {
    if (!qs || res || busy) return;
    setPicked(i);
    setBusy(true);
    try {
      const r = await api.check(qs[idx].id, i);
      setRes(r);
      if (r.correct) setScore((s) => s + 1);
    } catch (e) {
      setError((e as Error).message);
      setPicked(null);
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (!qs) return;
    if (idx + 1 >= qs.length) {
      setDone(true);
      if (score >= 7) {
        world.fireworksAt = performance.now();
        sound.chime(true);
      }
    } else {
      setIdx(idx + 1);
      setPicked(null);
      setRes(null);
    }
  };

  if (error && !qs)
    return (
      <div className="quiz-error" role="alert">
        <p>Тест жүктелмеді. {error}</p>
        <button className="btn" onClick={load}>
          Қайталау
        </button>
      </div>
    );
  if (!qs) return <p className="muted">Сұрақтар жүктелуде…</p>;

  if (done) {
    const msg = score === qs.length ? 'Керемет! Бұқар жырау мұрасын жақсы білесің.' : score >= 6 ? 'Жақсы нәтиже!' : 'Оқулықтың 52–61-беттерін қайта оқып шық.';
    return (
      <motion.div className="quiz-result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <p className="eyebrow">Нәтиже</p>
        <p className="score">
          {score} / {qs.length}
        </p>
        <p>{msg}</p>
        <button className="btn btn-gold" onClick={restart}>
          Қайта бастау
        </button>
      </motion.div>
    );
  }

  const q = qs[idx];
  return (
    <div className="quiz">
      <div className="quiz-top">
        <span>
          Сұрақ {idx + 1} / {qs.length}
        </span>
        <span>Ұпай: {score}</span>
      </div>
      <div className="quiz-bar" aria-hidden="true">
        <span style={{ width: `${((idx + (res ? 1 : 0)) / qs.length) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.35 }}>
          <h3 className="q">{q.question}</h3>
          <div className="options" role="group" aria-label="Жауап нұсқалары">
            {q.options.map((o, i) => {
              const state = res ? (i === res.correctIndex ? 'right' : i === picked ? 'wrong' : 'dim') : i === picked ? 'picked' : '';
              return (
                <motion.button key={i} className={`option ${state}`} onClick={() => choose(i)} disabled={!!res || busy} whileTap={{ scale: 0.98 }}>
                  <span className="opt-letter">{'АӘБВ'[i]}</span>
                  {o}
                </motion.button>
              );
            })}
          </div>
          {error && <p className="form-msg bad">{error}</p>}
          <AnimatePresence>
            {res && (
              <motion.div className={`explain ${res.correct ? 'ok' : 'bad'}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} role="status">
                <strong>{res.correct ? 'Дұрыс!' : 'Қате.'}</strong> {res.explanation}
                <div>
                  <button className="btn btn-gold" onClick={next} autoFocus>
                    {idx + 1 >= qs.length ? 'Нәтижені көру' : 'Келесі сұрақ'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
