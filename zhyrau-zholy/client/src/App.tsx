import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { ui, useUi, world } from './lib/store';
import { currentIndex, goTo, useScrollDriver } from './lib/scroll';
import { sections } from './data/content';
import { Loader } from './components/Loader';
import { DotNav, TopControls } from './components/Controls';
import { Hero } from './sections/Hero';
import { Life } from './sections/Life';
import { AbylaiKhan } from './sections/AbylaiKhan';
import { Ladder } from './sections/Ladder';
import { Tilek } from './sections/Tilek';
import { AskarTau } from './sections/AskarTau';
import { Features } from './sections/Features';
import { QuizSection } from './sections/QuizSection';
import { Final } from './sections/Final';

const World = lazy(() => import('./scenes/World'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// 3D құлап қалса да, мәтін көрінеді
class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function App() {
  const [gl, setGl] = useState(() => hasWebGL());
  const [fonts, setFonts] = useState(false);
  const started = useUi((s) => s.started);
  const defense = useUi((s) => s.defense);
  useScrollDriver();

  useEffect(() => {
    Promise.all([document.fonts.load('40px "Yeseva One"', 'Әә'), document.fonts.load('20px "Literata"', 'Әә')])
      .catch(() => {})
      .finally(() => setFonts(true));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('locked', !started);
    document.documentElement.classList.toggle('defense', defense);
    document.documentElement.classList.toggle('no-webgl', !gl);
    if (!started) scrollTo(0, 0);
  }, [started, defense, gl]);

  // Қорғау режимі: ← → бөлімдер арасында
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!ui.get().defense) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      const a = currentIndex();
      if (e.key === 'ArrowRight') goTo(Math.min(sections.length - 1, a + 1));
      else if (e.key === 'ArrowLeft') goTo(Math.max(0, a - 1));
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <MotionConfig reducedMotion={world.reduced ? 'always' : 'never'}>
      <div className="backdrop" aria-hidden="true" />
      {gl && fonts && (
        <Guard onFail={() => setGl(false)}>
          <Suspense fallback={null}>
            <World />
          </Suspense>
        </Guard>
      )}
      <Loader ready={fonts} />
      <TopControls />
      <DotNav />
      <main>
        <Hero />
        <Life />
        <AbylaiKhan />
        <Ladder />
        <Tilek />
        <AskarTau />
        <Features />
        <QuizSection />
        <Final />
      </main>
    </MotionConfig>
  );
}
