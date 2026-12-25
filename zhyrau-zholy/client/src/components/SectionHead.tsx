import { motion } from 'motion/react';

export function SectionHead({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <header className="section-head">
      {kicker && <p className="eyebrow">{kicker}</p>}
      <motion.h2 initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.7 }}>
        {title}
      </motion.h2>
    </header>
  );
}
