import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useData } from '../data/store';
import type { Person } from '../domain/types';

const PATHS = {
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', dots: 'M5.500 12h.01M12 12h.01M18.500 12h.01', check: 'm5 12.500 4.500 4.500L19 7.500', next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7',
  poster: 'M7 3.500h10a2.500 2.500 0 0 1 2.500 2.500v12a2.500 2.500 0 0 1-2.500 2.500H7A2.500 2.500 0 0 1 4.500 18V6A2.500 2.500 0 0 1 7 3.500zM8.500 16.500h7M10 13.200h4',
  agenda: 'M7 5h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM4 10h16M8.500 3v4M15.500 3v4', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.9-3.700 3.700-5.700 7.500-5.700s6.600 2 7.500 5.700',
  folder: 'M3.500 7A2.500 2.500 0 0 1 6 4.500h3l2.200 2.300H18a2.500 2.500 0 0 1 2.500 2.500V17a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 17z', team: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.6-3.400 3-5.200 6.500-5.200s5.900 1.800 6.500 5.200M15.500 4.800a3.500 3.500 0 0 1 0 6.500M18 14.600c1.900.7 3.100 2.300 3.500 4.900',
  sheet: 'M7 4.500h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM4 9.500h16M4 14.500h16M10 9.500v10',
  scale: 'M8 4.500h8a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-10a3 3 0 0 1 3-3zM9.500 3v3M14.500 3v3M8.500 13.500l2.400 2.300 4.600-5',
  home: 'M4 11.200 12 4.500l8 6.700V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9.800 20v-5.200h4.400V20',
  photo: 'M6.500 4.500h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM4 16.500l4.700-4 3.300 2.800 3.700-3.500 4.700 4.200M9 9.200h.01', send: 'M12 19V5m0 0-5.500 5.500M12 5l5.500 5.500',
} as const;
export const Icon = ({ name, size = 22 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'dots' ? 3.2 : 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

const TONES = ['#ffb38a', '#ffd694', '#c9b0ff', '#8fccff', '#8debb4'];
export function Avatar({ person, small }: { person: Person; small?: boolean }) {
  const word = person.name.trim().split(/\s+/).at(-1) ?? '?';
  const at = useData().people.findIndex(p => p.id === person.id), tone = TONES[(at < 0 ? [...person.name].reduce((n, c) => n + c.charCodeAt(0), 0) : at) % TONES.length];
  return <span className={small ? 'ava s' : 'ava'} style={{ background: tone }} title={person.name}><span aria-hidden="true">{word.charAt(0).toUpperCase()}</span></span>;
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; text: string; icon?: keyof typeof PATHS }[]; onChange: (v: T) => void; label: string }) {
  const i = Math.max(0, options.findIndex(o => o.id === value));
  return (
    <div className={options.some(o => o.icon) ? 'seg' : 'seg flat'} role="group" aria-label={label}>
      <i style={{ width: `calc((100% - 10px)/${options.length})`, transform: `translateX(${i * 100}%)` }} />
      {options.map(o => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.icon && <Icon name={o.icon} size={20} />}{o.text}</button>)}
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
      <div className="sh"><header><h2 id={id}>{title}</h2><button type="button" className="round" aria-label="Fechar" onClick={onClose}><Icon name="x" /></button></header>{children}</div>
    </dialog>
  );
}

export const Toggle = ({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) => (
  <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => onChange(!on)}><span>{children}</span><i /></button>
);

/** Apagar pede dois toques, sem janela extra. */
export function Danger({ children, onConfirm, ask = 'Toque de novo para apagar' }: { children: string; onConfirm: () => void; ask?: string }) {
  const [sure, setSure] = useState(false);
  return <button type="button" className="btn bad" onClick={() => (sure ? onConfirm() : setSure(true))}>{sure ? ask : children}</button>;
}

let show: (t: string) => void = () => {};
export const toast = (t: string) => show(t);
export function Toaster() {
  const ref = useRef<HTMLDivElement>(null), [text, setText] = useState('');
  useEffect(() => {
    let timer = 0;
    show = t => { const e = ref.current; setText(t); if (!e) return; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); clearTimeout(timer); timer = window.setTimeout(() => e.matches(':popover-open') && e.hidePopover(), 2600); };
    return () => clearTimeout(timer);
  }, []);
  return <div ref={ref} className="toast" role="status" popover="manual">{text}</div>;
}

/** Troca de tela com transição nativa; sem suporte, troca direto. */
export function transition(change: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) { change(); return; }
  document.startViewTransition(() => flushSync(change));
}
