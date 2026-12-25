import { motion } from 'motion/react';
import { discussion, source } from '../data/content';
import { SectionHead } from '../components/SectionHead';
import { Ornament } from '../components/Ornament';

export function Final() {
  return (
    <section id="qorytyndy" data-station className="section final">
      <div className="panel panel-left surface final-panel">
        <SectionHead kicker="Таң атты" title="Қорытынды" />
        <motion.p className="lead" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }}>
          Бұқар жырау — ханға да шындықты бетке айтқан, ел бірлігі мен тыныштығын ойлаған дана. Оның толғаулары ел аузында
          сақталып, бізге жетті. «Жақсының аты өлмейді, ғалымның хаты өлмейді» деген сөзі бүгін де өміршең.
        </motion.p>
        <h3>Талқылауға сұрақтар</h3>
        <ol className="discuss">
          {discussion.map((d) => (
            <li key={d.q}>
              {d.q} <span className="muted small">({d.src})</span>
            </li>
          ))}
        </ol>
        <Ornament />
        <p className="small">
          <strong>Дереккөз:</strong> {source}
        </p>
        <p className="author">
          Жобаны дайындаған: <span>Ануар Шыныбекулы</span>, <span>9C</span>
        </p>
      </div>
    </section>
  );
}
