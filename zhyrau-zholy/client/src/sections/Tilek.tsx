import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { tilek } from '../data/poems';
import { ui, useUi } from '../lib/store';
import { openTilek, closeTilek } from '../lib/actions';
import { api } from '../lib/api';
import { sound } from '../lib/audio';
import { SectionHead } from '../components/SectionHead';
import { PoemFull } from '../components/PoemFull';

const MAX = 140;

function TilekDialog() {
  const sel = useUi((s) => s.selected);
  const opened = useUi((s) => s.opened.length);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (sel < 0) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeTilek();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [sel]);
  const t = tilek[sel];
  return (
    <AnimatePresence>
      {t && (
        <motion.div
          key={sel}
          className="panel tilek-dialog"
          role="dialog"
          aria-labelledby="tilek-title"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.4 }}
        >
          <p className="eyebrow">
            Фонарь № {sel + 1} · ашылды {opened} / 11
          </p>
          <h3 id="tilek-title">{t.lines[0].replace(' тілеңіз:', '')}</h3>
          <p className="verse">
            {t.lines.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </p>
          <div className="meaning">
            <strong>Мағынасы:</strong> {t.meaning}
          </div>
          <div className="dialog-actions">
            <button className="btn" onClick={() => openTilek((sel + 10) % 11)} aria-label="Алдыңғы тілек">
              ←
            </button>
            <button ref={closeRef} className="btn btn-gold" onClick={closeTilek}>
              Жабу
            </button>
            <button className="btn" onClick={() => openTilek((sel + 1) % 11)} aria-label="Келесі тілек">
              →
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function WishForm() {
  const wishes = useUi((s) => s.wishes);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    api
      .wishes()
      .then((list) => ui.set({ wishes: list }))
      .catch((e: Error) => setLoadError(e.message));
  }, []);

  const len = [...text].length;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return setMsg({ ok: false, text: 'Тілек бос болмауы керек.' });
    if ([...clean].length > MAX) return setMsg({ ok: false, text: `Тілек ${MAX} таңбадан аспауы керек.` });
    if (/[<>]/.test(clean)) return setMsg({ ok: false, text: 'HTML белгілеріне (< >) рұқсат жоқ.' });
    setBusy(true);
    try {
      const w = await api.addWish(clean);
      ui.set({ wishes: [...ui.get().wishes, { ...w, fresh: true }] });
      setText('');
      setMsg({ ok: true, text: 'Тілегің аспанға ұшты! Ол серверде сақталды.' });
      sound.chime(true);
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel panel-left surface wish-panel">
      <h3 className="h3-big">Өз тілегіңді жаз</h3>
      <p className="muted">Атыңды жазба — тілек жасырын сақталады. Ең көбі {MAX} таңба.</p>
      <form onSubmit={submit} noValidate>
        <label htmlFor="wish" className="sr-only">
          Тілек мәтіні
        </label>
        <textarea
          id="wish"
          value={text}
          maxLength={MAX + 20}
          rows={3}
          placeholder="Мысалы: Елім аман, жұртым тыныш болсын!"
          onChange={(e) => {
            setText(e.target.value);
            setMsg(null);
          }}
        />
        <div className="form-row">
          <span className={`counter ${len > MAX ? 'bad' : ''}`}>
            {len} / {MAX}
          </span>
          <motion.button whileTap={{ scale: 0.96 }} className="btn btn-gold" disabled={busy}>
            {busy ? 'Жіберілуде…' : 'Ұшыру'}
          </motion.button>
        </div>
        <p className={`form-msg ${msg?.ok ? 'ok' : 'bad'}`} role="status" aria-live="polite">
          {msg?.text}
        </p>
      </form>
      {loadError ? (
        <p className="form-msg bad">{loadError}</p>
      ) : (
        wishes.length > 0 && (
          <div className="recent">
            <p className="eyebrow">Аспандағы тілектер</p>
            <ul>
              {wishes
                .slice(-5)
                .reverse()
                .map((w) => (
                  <li key={w.id}>{w.text}</li>
                ))}
            </ul>
          </div>
        )
      )}
    </div>
  );
}

export function Tilek() {
  const opened = useUi((s) => s.opened);
  const selected = useUi((s) => s.selected);
  return (
    <section id="tilek" data-station className="section tilek">
      <div className="tilek-stage">
        <div className="panel panel-left" hidden={selected >= 0}>
          <SectionHead kicker="Он бір фонарь · 53–54-беттер" title="«Тілек»" />
          <p>Жырау тыңдаушыға он бір тілек айтады. Фонарьды басып немесе төмендегі нөмірді таңдап, тілекті аш.</p>
          <p className="counter-big" aria-live="polite">
            Ашылды: <strong>{opened.length} / 11</strong>
          </p>
          <div className="lantern-grid" role="group" aria-label="Тілек фонарьлары">
            {tilek.map((_, i) => (
              <button
                key={i}
                className={`lantern-btn ${opened.includes(i) ? 'opened' : ''} ${selected === i ? 'sel' : ''}`}
                onClick={() => openTilek(i)}
                aria-pressed={selected === i}
                aria-label={`${i + 1}-тілек${opened.includes(i) ? ', ашылған' : ''}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <PoemFull title="«Тілек» — толық мәтін" stanzas={tilek.map((t) => t.lines)} />
        </div>
        <TilekDialog />
      </div>
      <div className="tilek-wish">
        <WishForm />
      </div>
    </section>
  );
}
