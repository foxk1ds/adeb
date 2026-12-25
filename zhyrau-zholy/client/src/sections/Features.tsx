import { motion } from 'motion/react';
import { features } from '../data/content';
import { SectionHead } from '../components/SectionHead';

export function Features() {
  return (
    <section id="erekshelik" data-station className="section features">
      <div className="panel feature-sheet">
        <SectionHead kicker="Оқулық, 53-бет" title="Толғаудың ерекшелігі" />
        <div className="feature-grid">
        {features.map((f, i) => (
          <motion.article
            key={f.title}
            className="feature"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: i * 0.12, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <h3>{f.title}</h3>
            <p>{f.text}</p>
            <dl>
              {f.examples.map((e) => (
                <div key={e.label}>
                  <dt>{e.label}</dt>
                  <dd>{e.value}</dd>
                </div>
              ))}
            </dl>
          </motion.article>
        ))}
        </div>
      </div>
    </section>
  );
}
