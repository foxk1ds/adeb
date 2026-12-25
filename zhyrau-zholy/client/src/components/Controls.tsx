// Бүйірдегі нүкте-мәзір, «Дыбыс қосу / өшіру», «Қорғау режимі».
import { motion } from 'motion/react';
import { sections } from '../data/content';
import { ui, useUi } from '../lib/store';
import { sound } from '../lib/audio';
import { goTo } from '../lib/scroll';

export function DotNav() {
  const active = useUi((s) => s.active);
  return (
    <nav className="dots" aria-label="Бөлімдер">
      <ol>
        {sections.map((s, i) => (
          <li key={s.id}>
            <button className={i === active ? 'on' : ''} onClick={() => goTo(i)} aria-current={i === active ? 'true' : undefined}>
              <span className="dot" aria-hidden="true" />
              <span className="dot-label">{s.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function TopControls() {
  const on = useUi((s) => s.sound);
  const defense = useUi((s) => s.defense);
  const toggleSound = async () => {
    if (on) {
      sound.stop();
      ui.set({ sound: false });
    } else {
      try {
        await sound.start();
        ui.set({ sound: true });
      } catch {
        ui.set({ sound: false });
      }
    }
  };
  return (
    <div className="top-controls">
      <motion.button whileTap={{ scale: 0.95 }} className="chip" onClick={toggleSound} aria-pressed={on} title="Домбыра үніне ұқсатылған синтез, нақты жазба емес">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {on ? <path d="M16 8c2 2 2 6 0 8M18.5 5.5c3.5 3.5 3.5 9.5 0 13" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" /> : <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
        {on ? 'Дыбыс өшіру' : 'Дыбыс қосу'}
      </motion.button>
      <motion.button whileTap={{ scale: 0.95 }} className="chip" onClick={() => ui.set({ defense: !defense })} aria-pressed={defense}>
        Қорғау режимі{defense ? ': қосулы' : ''}
      </motion.button>
      {defense && <span className="chip hint" role="status">← → бөлімдер арасында</span>}
    </div>
  );
}
