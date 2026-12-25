// Кіріспе экран: өрнек сызылады, «Сапарды бастау». Дыбыс әдепкіде өшірулі.
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ornament } from './Ornament';
import { ui, useUi } from '../lib/store';
import { sound } from '../lib/audio';

export function Loader({ ready }: { ready: boolean }) {
  const started = useUi((s) => s.started);
  const [withSound, setWithSound] = useState(false);

  const start = async () => {
    ui.set({ started: true, sound: withSound });
    if (withSound) await sound.start().catch(() => ui.set({ sound: false }));
  };

  return (
    <AnimatePresence>
      {!started && (
        <motion.div className="loader" exit={{ opacity: 0, transition: { duration: 0.9 } }} role="dialog" aria-label="Жырау жолы">
          <Ornament className="loader-orn" />
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }}>
            Жырау жолы
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
            Бұқар жырау Қалқаманұлы туралы түнгі даладан таңға дейінгі сапар
          </motion.p>
          <motion.div className="loader-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
            <label className="check">
              <input type="checkbox" checked={withSound} onChange={(e) => setWithSound(e.target.checked)} />
              <span>Дыбысты қосу</span>
            </label>
            <button className="btn btn-gold" onClick={start} disabled={!ready} autoFocus>
              {ready ? 'Сапарды бастау' : 'Жүктелуде…'}
            </button>
            <small>Дыбыс — домбыра үніне ұқсатылған Web Audio синтезі, нақты жазба емес.</small>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
