import { motion } from 'motion/react';
import { abylaiRelations as r } from '../data/content';
import { SectionHead } from '../components/SectionHead';

const item = {
  hidden: { opacity: 0, y: 26 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.55 } }),
};

export function AbylaiKhan() {
  return (
    <section id="abylai-khan" data-station className="section abylai">
      <div className="abylai-top">
        <SectionHead kicker="Шаңырақ астындағы шындық" title="Абылай хан және жырау" />
      </div>
      <div className="abylai-spacer" aria-hidden="true" />
      <div className="panel relations">
        <div className="columns">
          {[
            { title: 'Қолдаған тұстары', list: r.support, cls: 'col-gold' },
            { title: 'Сынаған тұстары', list: r.critique, cls: 'col-fire' },
          ].map((col) => (
            <div key={col.title} className={`col ${col.cls}`}>
              <h3>{col.title}</h3>
              {col.list.map((t, i) => (
                <motion.p key={i} variants={item} custom={i} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }}>
                  {t}
                </motion.p>
              ))}
            </div>
          ))}
        </div>
        <motion.blockquote className="verdict" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
          {r.conclusion}
          <cite>Оқулық, 52–53-беттер бойынша</cite>
        </motion.blockquote>
      </div>
    </section>
  );
}
