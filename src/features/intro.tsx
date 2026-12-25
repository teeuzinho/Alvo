import { useEffect, useRef, useState } from 'react';
import { BRAND } from '../domain/brand';
import { createSky } from '../ui/sky';

const VISIT = 'daybreak-intro', FULL = 'daybreak-abertura';
const read = (s: () => Storage, k: string) => { try { return s().getItem(k) === '1'; } catch { return false; } };
const mark = (s: () => Storage, k: string) => { try { s().setItem(k, '1'); } catch { /* repete na próxima */ } };
const visit = () => sessionStorage, device = () => localStorage;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export function Mark({ size = 1 }: { size?: number }) {
  return <span className="mark" style={{ fontSize: `${size}em` }} aria-hidden="true"><svg className="sky" viewBox="0 0 160 50"><svg width="160" height="46"><circle cx="80" cy="46" r="32" /></svg><path d="M8 48h144" /></svg><span className="word">{[...BRAND.name].map((c, i) => <span key={i}><b>{c}</b></span>)}</span></span>;
}

let replay: () => void = () => {};
/** Passa o filme inteiro de novo (tela Você). */
export const playIntro = () => replay();

/**
 * Abertura. A primeira vez no aparelho passa o filme inteiro; nas visitas seguintes, só o final.
 * Um toque pula. Com movimento reduzido, não aparece.
 */
const LENGTH = 5.2, SHORT = 2.7, LEAVE = .9;
export function Intro() {
  const [run, setRun] = useState<{ from: number; key: number } | null>(() => (calm() || read(visit, VISIT) ? null : { from: read(device, FULL) ? SHORT : 0, key: 0 }));
  useEffect(() => { replay = () => setRun({ from: 0, key: Date.now() }); return () => { replay = () => {}; }; }, []);
  return run && <Film key={run.key} from={run.from} onEnd={() => setRun(null)} />;
}

function Film({ from, onEnd }: { from: number; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), leaveAt = useRef(LENGTH), clock = useRef(from), end = useRef(onEnd), [out, setOut] = useState(false), [drawn, setDrawn] = useState(true);
  end.current = onEnd;
  useEffect(() => {
    mark(visit, VISIT); mark(device, FULL);
    const c = canvas.current!, sky = createSky(c);
    if (!sky) setDrawn(false);
    let scale = Math.min(devicePixelRatio || 1, 2) * .8, frame = 0, last = performance.now(), slow = 0;
    const fit = () => { c.width = Math.round(innerWidth * scale); c.height = Math.round(innerHeight * scale); };
    fit(); addEventListener('resize', fit);
    const step = (now: number) => {
      const gap = now - last; last = now;
      // aparelho parado em segundo plano não pula a cena; aparelho lento desenha menor
      clock.current += Math.min(gap, 250) / 1000;
      if (gap > 26 && ++slow === 8 && scale > .6) { scale *= .62; slow = 0; fit(); }
      const t = clock.current, leaving = Math.max(0, (t - leaveAt.current) / LEAVE);
      if (leaving > 0) setOut(true);
      if (leaving >= 1) { end.current(); return; }
      sky?.draw(t, leaving * leaving * (3 - 2 * leaving));
      frame = requestAnimationFrame(step);
    };
    sky?.draw(from); frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', fit); sky?.stop(); };
  }, [from]);
  const mid = (BRAND.name.length - 1) / 2;
  return (
    <button type="button" className={`intro${out ? ' out' : ''}${drawn ? '' : ' flat'}`} style={{ ['--from' as string]: `${-from}s` }} aria-label={`${BRAND.name}, ${BRAND.team}. Toque para entrar`} onClick={() => { leaveAt.current = Math.min(leaveAt.current, clock.current); }}>
      <canvas ref={canvas} /><i className="matte" /><i className="matte low" />
      <span className="title" aria-hidden="true"><span className="cast">{[...BRAND.name].map((c, i) => <b key={i} style={{ ['--far' as string]: i - mid, ['--near' as string]: Math.abs(i - mid) }}>{c}</b>)}</span><small>{BRAND.team}</small></span>
    </button>
  );
}
