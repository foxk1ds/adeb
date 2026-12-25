import { AnimatePresence, motion } from 'motion/react';
import { life } from '../data/content';
import { useUi } from '../lib/store';
import { SectionHead } from '../components/SectionHead';

export function Life() {
  const step = useUi((s) => s.lifeStep);
  const item = life[step];
  return (
    <section id="omiri" data-station className="section tall" style={{ height: '520vh' }}>
      <div className="sticky">
        <div className="panel panel-left">
          <SectionHead kicker="Жол бойындағы балбалдар" title="Өмірі" />
          <ol className="steps" aria-label="Өмір жолы">
            {life.map((l, i) => (
              <li key={l.title} className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>
                <span aria-hidden="true">{i + 1}</span>
                <span className="sr-only">{l.title}</span>
              </li>
            ))}
          </ol>
          <AnimatePresence mode="wait">
            <motion.article
              key={step}
              className="card"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45 }}
            >
              <p className="card-note">{item.note}</p>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </motion.article>
          </AnimatePresence>
          <p className="muted small">Оқулық, 52–53-беттер</p>
        </div>
      </div>
      {/* JS-сіз немесе экран оқу құралы үшін барлық деректер */}
      <div className="sr-only">
        {life.map((l) => (
          <p key={l.title}>
            {l.title}: {l.text}
          </p>
        ))}
      </div>
    </section>
  );
}
