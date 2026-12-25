import { useEffect, useRef, useState } from 'react';
import { COVERS } from '../data/sample';
import { BRAND } from '../domain/brand';
import { Folder } from '../ui/glass';
import { Rise } from '../ui/rise';

const VISIT = 'daybreak-intro', FULL = 'daybreak-abertura-3';
const read = (s: () => Storage, k: string) => { try { return s().getItem(k) === '1'; } catch { return false; } };
const mark = (s: () => Storage, k: string) => { try { s().setItem(k, '1'); } catch { /* repete na próxima */ } };
const visit = () => sessionStorage, device = () => localStorage;

const ring = (n: number, r: number, size: number, edge: number) => Array.from({ length: n }, (_, i) => { const a = edge + i * (Math.PI - 2 * edge) / (n - 1); return <circle key={`${r}-${i}`} cx={60 + Math.cos(a) * r} cy={58 - Math.sin(a) * r} r={size} />; });
/** Marca: o sol nascendo, meia esfera e duas fileiras de luz. */
export const Sun = () => <svg className="sun" viewBox="4 2 112 57" fill="currentColor" aria-hidden="true"><path d="M35 58a25 25 0 0 1 50 0z" />{ring(5, 37.5, 4.6, .42)}{ring(7, 50, 3.2, .22)}</svg>;
/** A pasta de vidro com três capas abertas em leque. */
export const Fan = ({ film }: { film?: boolean }) => <Folder pages={[COVERS[0], COVERS[2], COVERS[1]]} tone="#ff6d29" mode={film ? 'fan film' : 'fan'} />;

let replay: () => void = () => {};
/** Passa a abertura inteira de novo (tela Você). */
export const playIntro = () => replay();

/**
 * Abertura: a brasa acende, a pasta de vidro sobe e se abre, as capas saltam em leque, o nome sobe letra por letra
 * e um clarão leva para o app. Inteira na primeira vez no aparelho, depois só o final. Um toque pula.
 */
const SHORT = 1.35, END = 3.7;
export function Intro() {
  const [run, setRun] = useState<{ from: number; key: number } | null>(() => (matchMedia('(prefers-reduced-motion:reduce)').matches || read(visit, VISIT) ? null : { from: read(device, FULL) ? SHORT : 0, key: 0 }));
  useEffect(() => { replay = () => setRun({ from: 0, key: Date.now() }); return () => { replay = () => {}; }; }, []);
  return run && <Film key={run.key} from={run.from} onEnd={() => setRun(null)} />;
}

function Film({ from, onEnd }: { from: number; onEnd: () => void }) {
  const [out, setOut] = useState(false), end = useRef(onEnd); end.current = onEnd;
  useEffect(() => { mark(visit, VISIT); mark(device, FULL); const t = setTimeout(() => setOut(true), (END - from) * 1000); return () => clearTimeout(t); }, [from]);
  useEffect(() => { if (!out) return; const t = setTimeout(() => end.current(), 950); return () => clearTimeout(t); }, [out]);
  return (
    <button type="button" className={out ? 'intro out' : 'intro'} data-from={from} style={{ ['--from' as string]: `${-from}s` }} aria-label={`${BRAND.name}, ${BRAND.team}. Toque para entrar`} onClick={() => setOut(true)}>
      <span className="ember" /><span className="cast"><Fan film /><Rise as="p" text={BRAND.name} max={19} glow /><small>{BRAND.team}</small></span><span className="burst" />
    </button>
  );
}
