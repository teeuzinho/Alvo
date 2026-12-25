import { useEffect, useState } from 'react';
import { BRAND } from '../domain/brand';

const KEY = 'daybreak-intro';
const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

export function Mark({ size = 1 }: { size?: number }) {
  return <span className="mark" style={{ fontSize: `${size}em` }} aria-hidden="true"><svg className="sky" viewBox="0 0 160 50"><svg width="160" height="46"><circle cx="80" cy="46" r="32" /></svg><path d="M8 48h144" /></svg><span className="word">{[...BRAND.name].map((c, i) => <span key={i} style={{ ['--i' as string]: i }}><b>{c}</b></span>)}</span></span>;
}

/** Abertura: o horizonte se abre, o sol nasce atrás dele e o nome aparece. Um toque pula. */
export function Intro() {
  const [stage, set] = useState<'on' | 'out' | 'off'>(() => (seen() || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'off' : 'on'));
  useEffect(() => {
    if (stage === 'off') return;
    if (stage === 'on') { try { sessionStorage.setItem(KEY, '1'); } catch { /* repete na próxima */ } }
    const t = setTimeout(() => set(stage === 'on' ? 'out' : 'off'), stage === 'on' ? 2300 : 620);
    return () => clearTimeout(t);
  }, [stage]);
  if (stage === 'off') return null;
  return <button type="button" className={`intro ${stage}`} aria-label={`${BRAND.name}, ${BRAND.team}. Toque para entrar`} onClick={() => set('out')}><i className="pulse" /><Mark /><small>{BRAND.team}</small></button>;
}
