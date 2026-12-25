import { AnimatePresence, motion } from 'motion/react';
import { askar } from '../data/poems';
import { useUi } from '../lib/store';
import { SectionHead } from '../components/SectionHead';

export function AskarTau() {
  const stage = useUi((s) => s.askarStage);
  const part = askar[stage];
  const final = stage === askar.length - 1;
  return (
    <section id="askar-tau" data-station className="section tall" style={{ height: '480vh' }}>
      <div className="sticky">
        <div className="panel panel-left askar-panel">
          <SectionHead kicker="Бес бейне · 60-бет" title="«Асқар таудың өлгені»" />
          <ol className="images" aria-label="Бейнелер">
            {askar.map((a, i) => (
              <li key={a.image} className={i === stage ? 'on' : i < stage ? 'done' : ''}>
                {a.image}
              </li>
            ))}
          </ol>
          <AnimatePresence mode="wait">
            <motion.p
              key={stage}
              className={`verse askar-verse ${final ? 'is-final' : ''}`}
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: final ? 1.2 : 0.5, delay: final ? 0.4 : 0 }}
            >
              {part.lines.map((l, i) => (
                <span key={i}>{l}</span>
              ))}
            </motion.p>
          </AnimatePresence>
          {final && <p className="muted small">Тыныштық… және таң атады.</p>}
        </div>
      </div>
    </section>
  );
}
