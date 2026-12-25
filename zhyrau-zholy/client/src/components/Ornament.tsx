// «Қошқар мүйіз» өрнегі — SVG-мен салынған жұқа бөлгіш, көрінгенде сызылып шығады.
import { motion } from 'motion/react';

const paths = [
  'M0 30 H78',
  'M242 30 H162',
  // оң жақ мүйіз
  'M120 30 C132 30 138 14 150 14 C162 14 166 26 160 31 C155 36 147 32 150 26 C152 22 157 23 157 27',
  'M120 30 C132 30 138 46 150 46 C162 46 166 34 160 29 C155 24 147 28 150 34 C152 38 157 37 157 33',
  // сол жақ мүйіз
  'M120 30 C108 30 102 14 90 14 C78 14 74 26 80 31 C85 36 93 32 90 26 C88 22 83 23 83 27',
  'M120 30 C108 30 102 46 90 46 C78 46 74 34 80 29 C85 24 93 28 90 34 C88 38 83 37 83 33',
  // орталық ромб
  'M120 20 L127 30 L120 40 L113 30 Z',
];

export function Ornament({ className = '', delay = 0, instant = false }: { className?: string; delay?: number; instant?: boolean }) {
  return (
    <svg className={`ornament ${className}`} viewBox="0 0 242 60" aria-hidden="true">
      {paths.map((d, i) => (
        <motion.path
          key={i}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={instant ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1.4, delay: delay + (i < 2 ? 0.6 : i * 0.12), ease: [0.65, 0, 0.35, 1] }}
        />
      ))}
    </svg>
  );
}
