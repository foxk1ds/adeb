// Ортақ күй. `world` — 3D әлем әр кадрда оқитын өзгермелі объект (setState жоқ).
// `ui` — React қайта сызылуы керек сирек өзгерістер (useUi арқылы).
import { useSyncExternalStore } from 'react';

export type Wish = { id: string; text: string; createdAt: string; fresh?: boolean };

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 820px), (pointer: coarse)').matches;

export const world = {
  /** Камера станциясы: 0 — басты бет, 8 — қорытынды. Бөлшек бөлігі — келесі бөлімге өту. */
  s: 0,
  /** Әр бөлімнің ішкі прогресі 0..1 (ұзын бөлімдер үшін). */
  local: new Array(9).fill(0) as number[],
  mouse: { x: 0, y: 0 },
  /** Таңдалған фонарь (камера соған жақындайды) */
  focusLantern: -1,
  fireworksAt: -1,
  reduced,
  mobile,
};

type Ui = {
  started: boolean;
  sound: boolean;
  defense: boolean;
  active: number;
  lifeStep: number;
  ladderStep: number;
  askarStage: number;
  opened: number[];
  selected: number;
  wishes: Wish[];
};

let state: Ui = {
  started: false,
  sound: false,
  defense: false,
  active: 0,
  lifeStep: 0,
  ladderStep: 0,
  askarStage: 0,
  opened: [],
  selected: -1,
  wishes: [],
};
const listeners = new Set<() => void>();

export const ui = {
  get: () => state,
  set(patch: Partial<Ui>) {
    let changed = false;
    for (const k in patch) if ((patch as any)[k] !== (state as any)[k]) changed = true;
    if (!changed) return;
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useUi<T>(pick: (s: Ui) => T): T {
  return useSyncExternalStore(ui.subscribe, () => pick(state));
}
