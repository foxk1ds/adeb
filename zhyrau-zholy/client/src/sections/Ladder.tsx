import { AnimatePresence, motion } from 'motion/react';
import { abylai } from '../data/poems';
import { useUi } from '../lib/store';
import { SectionHead } from '../components/SectionHead';
import { PoemFull } from '../components/PoemFull';

export function Ladder() {
  const step = useUi((s) => s.ladderStep);
  const part = abylai[step];
  const reflective = part.age >= 60;
  return (
    <section id="ai-abylai" data-station className="section tall" style={{ height: '640vh' }}>
      <div className="sticky">
        <div className={`panel panel-left ladder-panel ${reflective ? 'cold' : ''}`}>
          <SectionHead kicker="Жарық баспалдақ · 57–59-беттер" title="«Ай, Абылай, Абылай»" />
          <div className="age-row" aria-hidden="true">
            {abylai.slice(1).map((a, i) => (
              <span key={a.age} className={`age ${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''} ${a.age >= 60 ? 'c' : ''}`}>
                {a.age}
              </span>
            ))}
          </div>
          <p className="phase">{step === 0 ? 'Толғаудың басы' : reflective ? 'Адам ғұмыры туралы толғаныс' : 'Абылайдың жолы'}</p>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4 }}
              className="verse-wrap"
            >
              {part.age > 0 && <p className="age-big">{part.age} жас</p>}
              <p className="verse">
                {part.lines.map((l, i) => (
                  <span key={i}>{l}</span>
                ))}
              </p>
            </motion.div>
          </AnimatePresence>
          <PoemFull title="«Ай, Абылай, Абылай» — толық мәтін" stanzas={abylai.map((a) => a.lines)} />
        </div>
      </div>
    </section>
  );
}
