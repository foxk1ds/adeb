import { motion } from 'motion/react';
import { useUi } from '../lib/store';
import { Ornament } from '../components/Ornament';

const title = 'Бұқар жырау Қалқаманұлы';

export function Hero() {
  const started = useUi((s) => s.started);
  return (
    <section id="basty" data-station className="section hero">
      <div className="hero-inner">
        <motion.p className="eyebrow" initial={{ opacity: 0 }} animate={started ? { opacity: 1 } : {}} transition={{ delay: 0.2 }}>
          Қазақ әдебиеті · 9-сынып
        </motion.p>
        <h1 className="hero-title" aria-label={title}>
          {title.split(' ').map((word, w, arr) => (
            <span className="word" key={w} aria-hidden="true">
              {[...word].map((ch, c) => {
                const idx = arr.slice(0, w).join(' ').length + c;
                return (
                  <motion.span
                    key={c}
                    className="ch"
                    initial={{ opacity: 0, y: '0.4em', filter: 'blur(6px)' }}
                    animate={started ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
                    transition={{ delay: 0.35 + idx * 0.045, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    {ch}
                  </motion.span>
                );
              })}
            </span>
          ))}
        </h1>
        <motion.div initial={{ opacity: 0 }} animate={started ? { opacity: 1 } : {}} transition={{ delay: 1.6, duration: 0.8 }}>
          <p className="hero-years">1693–1787</p>
          <p className="hero-sub">XVIII ғасырдың ұлы жырауы</p>
          {started && <Ornament className="hero-orn" delay={1.4} />}
        </motion.div>
      </div>
      <motion.div className="scroll-hint" initial={{ opacity: 0 }} animate={started ? { opacity: 1 } : {}} transition={{ delay: 2.4 }}>
        <span>Төмен айналдырыңыз</span>
        <span className="mouse" aria-hidden="true" />
      </motion.div>
    </section>
  );
}
