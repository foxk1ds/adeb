// GSAP ScrollTrigger прокруткадан камера станциясын (world.s) және бөлімдердің ішкі прогресін есептейді.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ui, world } from './store';
import { closeTilek } from './actions';

gsap.registerPlugin(ScrollTrigger, useGSAP);

let tops: number[] = [];
let heights: number[] = [];

function measure() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-station]'));
  tops = els.map((e) => e.getBoundingClientRect().top + scrollY);
  heights = els.map((e) => e.offsetHeight);
}

export function update(y: number) {
  if (!tops.length) return;
  const vh = innerHeight;
  const n = tops.length;
  for (let i = 0; i < n; i++) world.local[i] = Math.min(1, Math.max(0, (y - tops[i]) / Math.max(1, heights[i] - vh)));
  let cur = 0;
  for (let i = 0; i < n; i++) if (tops[i] <= y + 1) cur = i;
  const next = tops[cur + 1];
  const t = next === undefined ? 0 : Math.min(1, Math.max(0, (y - (next - vh)) / vh));
  world.s = cur + t;

  let active = 0;
  for (let i = 0; i < n; i++) if (tops[i] <= y + vh * 0.5) active = i;
  // «Тілек» бөлімінен кетсе, ашық тілек жабылады
  if (active !== 4 && ui.get().selected >= 0) closeTilek();
  ui.set({
    active,
    lifeStep: Math.min(4, Math.floor(world.local[1] * 5)),
    ladderStep: Math.min(15, Math.floor(world.local[3] * 16)),
    askarStage: Math.min(5, Math.floor(world.local[5] * 6)),
  });
}

export function useScrollDriver() {
  useGSAP(() => {
    ScrollTrigger.addEventListener('refreshInit', measure);
    measure();
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => update(self.scroll()),
      onRefresh: (self) => update(self.scroll()),
    });
    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(document.querySelector('main')!);
    return () => {
      ro.disconnect();
      st.kill();
      ScrollTrigger.removeEventListener('refreshInit', measure);
    };
  });
}

let lastTarget = { i: 0, at: 0 };
/** Бөлім нөмірі: тегіс айналу әлі жүріп жатса — соңғы таңдалған бөлім. */
export function currentIndex() {
  return Date.now() - lastTarget.at < 1200 ? lastTarget.i : ui.get().active;
}

export function goTo(i: number) {
  lastTarget = { i, at: Date.now() };
  measure();
  const top = tops[i];
  if (top === undefined) return;
  scrollTo({ top: top + 2, behavior: world.reduced ? 'auto' : 'smooth' });
}
