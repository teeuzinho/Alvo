import { useEffect, useRef, useState } from 'react';
import type { Status } from '../domain/types';

const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Número que corre até o valor; quando muda, parte de onde estava. */
export function CountUp({ value }: { value: number }) {
  const [shown, set] = useState(() => (still() ? value : 0)), from = useRef(shown);
  useEffect(() => {
    if (still()) { set(value); return; }
    const start = from.current; let t0 = 0, id = 0;
    const step = (now: number) => { t0 ||= now; const k = Math.min(1, (now - t0) / 900), n = Math.round(start + (value - start) * (1 - (1 - k) ** 4)); from.current = n; set(n); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [value]);
  return <span aria-hidden="true">{shown}</span>;
}

const WORDS: Record<Status, [string, string]> = { postado: ['postada', 'postadas'], pronto: ['pronta', 'prontas'], aprovacao: ['para aprovar', 'para aprovar'], fazendo: ['fazendo', 'fazendo'], fazer: ['a fazer', 'a fazer'] };
const say = (s: Status, n: number) => `${n} ${WORDS[s][n === 1 ? 0 : 1]}`;
const ORDER: Status[] = ['postado', 'pronto', 'aprovacao', 'fazendo', 'fazer'];
/** Barra viva: cada pedaço é uma situação e cresce ou encolhe quando algo avança. */
export function StatusBar({ counts, total }: { counts: Record<Status, number>; total: number }) {
  const parts = ORDER.filter(s => counts[s] > 0);
  return (
    <div>
      <div className="track" role="img" aria-label={parts.map(s => say(s, counts[s])).join(', ')}>{ORDER.map(s => <i key={s} className={s} style={{ flexGrow: total ? counts[s] : 0, marginRight: counts[s] ? 3 : 0 }} />)}<b /></div>
      <ul className="legend">{parts.map(s => <li key={s}><i className={s} />{say(s, counts[s])}</li>)}</ul>
    </div>
  );
}
