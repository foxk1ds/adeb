// DOM мен 3D бірдей шақыратын әрекеттер.
import { sound } from './audio';
import { ui, world } from './store';

export function openTilek(i: number) {
  const s = ui.get();
  ui.set({ selected: i, opened: s.opened.includes(i) ? s.opened : [...s.opened, i] });
  world.focusLantern = i;
  sound.chime();
}

export function closeTilek() {
  ui.set({ selected: -1 });
  world.focusLantern = -1;
}
