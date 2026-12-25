import { useEffect, useRef, useState } from 'react';
import film from '../assets/abertura.mp4';
import { BRAND } from '../domain/brand';

const VISIT = 'daybreak-intro', FULL = 'daybreak-abertura-2';
const read = (s: () => Storage, k: string) => { try { return s().getItem(k) === '1'; } catch { return false; } };
const mark = (s: () => Storage, k: string) => { try { s().setItem(k, '1'); } catch { /* repete na próxima */ } };
const visit = () => sessionStorage, device = () => localStorage;

const ring = (n: number, r: number, size: number, edge: number) => Array.from({ length: n }, (_, i) => { const a = edge + i * (Math.PI - 2 * edge) / (n - 1); return <circle key={`${r}-${i}`} cx={60 + Math.cos(a) * r} cy={58 - Math.sin(a) * r} r={size} />; });
/** O sol da abertura, em desenho: meia esfera e duas fileiras de luz. */
export const Sun = () => <svg className="sun" viewBox="4 2 112 57" fill="currentColor" aria-hidden="true"><path d="M35 58a25 25 0 0 1 50 0z" />{ring(5, 37.5, 4.6, .42)}{ring(7, 50, 3.2, .22)}</svg>;
export const Mark = () => <span className="mark" aria-hidden="true"><Sun />{BRAND.name}</span>;

let replay: () => void = () => {};
/** Passa o filme inteiro de novo, com som (tela Você). */
export const playIntro = () => replay();

/**
 * Abertura em 3D (feita em scripts/abertura). A primeira vez no aparelho passa inteira; depois, só do clarão em diante.
 * Começa muda, porque o iPhone só libera som depois de um toque. Com movimento reduzido, não aparece.
 */
const FLASH = 2, END = 4.3;
export function Intro() {
  const [run, setRun] = useState<{ from: number; sound: boolean; key: number } | null>(() => (matchMedia('(prefers-reduced-motion:reduce)').matches || read(visit, VISIT) ? null : { from: read(device, FULL) ? FLASH : 0, sound: false, key: 0 }));
  useEffect(() => { replay = () => setRun({ from: 0, sound: true, key: Date.now() }); return () => { replay = () => {}; }; }, []);
  return run && <Film key={run.key} from={run.from} sound={run.sound} onEnd={() => setRun(null)} />;
}

function Film({ from, sound, onEnd }: { from: number; sound: boolean; onEnd: () => void }) {
  const video = useRef<HTMLVideoElement>(null), end = useRef(onEnd), [out, setOut] = useState(false), [quiet, setQuiet] = useState(!sound);
  end.current = onEnd;
  const leave = () => setOut(true);
  useEffect(() => {
    mark(visit, VISIT); mark(device, FULL);
    const v = video.current!; v.muted = !sound;
    const start = () => { if (from) v.currentTime = from; };
    if (v.readyState >= 1) start(); else v.addEventListener('loadedmetadata', start, { once: true });
    // Bateria fraca ou som bloqueado: tenta mudo; se nem assim, o app abre direto.
    v.play().catch(() => { v.muted = true; setQuiet(true); return v.play(); }).catch(leave);
    let last = -1, still = 0;
    const watch = setInterval(() => { still = v.currentTime === last ? still + 1 : 0; last = v.currentTime; if (still >= 14) leave(); }, 250);
    return () => { clearInterval(watch); v.pause(); };
  }, [from, sound]);
  useEffect(() => { if (!out) return; const t = setTimeout(() => end.current(), 420); return () => clearTimeout(t); }, [out]);
  return (
    <div className={out ? 'intro out' : 'intro'} data-from={from}>
      <video ref={video} src={film} playsInline muted={quiet} preload="auto" aria-hidden="true" tabIndex={-1} onError={leave} onEnded={leave} onTimeUpdate={e => { if (e.currentTarget.currentTime >= END) leave(); }} />
      <button type="button" className="skip" aria-label={`${BRAND.name}, ${BRAND.team}. Toque para entrar`} onClick={leave} />
      {quiet && <button type="button" className="btn sound" onClick={() => { const v = video.current; if (!v) return; v.muted = false; v.currentTime = 0; setQuiet(false); v.play().catch(leave); }}>Ver com som</button>}
    </div>
  );
}
