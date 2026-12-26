import { useState } from 'react';
import { useSession } from '../app/session';
import { actions, newId, useData } from '../data/store';
import { addDays, daysUntil, isIso, dayMonth } from '../domain/dates';
import { applyCountdown, countdownTitle, custom, type Plan } from '../domain/patterns';
import type { EventItem } from '../domain/types';
import { Icon, Sheet, toast } from '../ui/kit';

const USUAL = [30, 25, 20, 15, 10, 7, 5, 4, 3, 2, 1, 0], KEY = 'daybreak-contagem';
export const readMine = (): Plan | null => { try { const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Plan | null; return p && Array.isArray(p.days) && p.days.every(Number.isInteger) && p.titles && typeof p.titles === 'object' ? p : null; } catch { return null; } };
export const saveMine = (p: Plan) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* só não lembra da próxima vez */ } };

/** Escolhe em quais dias sai post, com o texto e a hora de cada contagem. */
export function CountdownPicker({ plan, onChange, date, locked = [] }: { plan: Plan; onChange: (p: Plan) => void; date: string; locked?: number[] }) {
  const { today } = useSession(), [extra, setExtra] = useState(''), [texts, setTexts] = useState(false);
  const past = (n: number) => isIso(date) && daysUntil(addDays(date, -n), today) < 0, all = [...new Set([...USUAL, ...plan.days])].sort((a, b) => b - a), live = custom(plan).items.map(i => i.offset);
  const toggle = (n: number) => onChange({ ...plan, days: plan.days.includes(n) ? plan.days.filter(d => d !== n) : [...plan.days, n] });
  const add = () => { const n = Number(extra); if (!Number.isInteger(n) || n < 0 || n > 365 || !extra) { toast('Coloque um número de 0 a 365'); return; } if (past(n)) { toast('Esse dia já passou'); return; } if (!plan.days.includes(n)) toggle(n); setExtra(''); };
  return (
    <div className="count">
      <div className="days" role="group" aria-label="Dias da contagem">{all.map(n => { const on = plan.days.includes(n) || locked.includes(n), off = past(n) && !locked.includes(n); return <button type="button" key={n} aria-pressed={on && !off} disabled={off || locked.includes(n)} onClick={() => toggle(n)}><span className="sr">{countdownTitle(n)}{off ? ', já passou' : ''}</span><b aria-hidden="true">{n === 0 ? 'Hoje' : n}</b><small aria-hidden="true">{isIso(date) ? dayMonth(addDays(date, -n)).replace(/ de (...).*/, ' $1') : n === 0 ? 'no dia' : n === 1 ? 'dia' : 'dias'}</small></button>; })}</div>
      <div className="two"><label className="f">Outro dia<span className="paste"><input inputMode="numeric" placeholder="Ex.: 12" value={extra} maxLength={3} autoComplete="off" onChange={e => setExtra(e.target.value.replace(/\D/g, ''))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><button type="button" className="round" aria-label="Adicionar dia" onClick={add}><Icon name="plus" size={18} /></button></span></label><label className="f">Hora dos posts<input type="time" value={plan.time} onChange={e => e.target.value && onChange({ ...plan, time: e.target.value })} /></label></div>
      {live.length > 0 && <button type="button" className="btn" aria-expanded={texts} onClick={() => setTexts(!texts)}>{texts ? 'Fechar os textos' : 'Mudar os textos'}</button>}
      {texts && live.filter(n => !past(n)).map(n => <label className="f line" key={n}>{countdownTitle(n)}<input value={plan.titles[n] ?? ''} maxLength={80} placeholder={countdownTitle(n)} autoComplete="off" onChange={e => { const { [n]: _x, ...rest } = plan.titles; onChange({ ...plan, titles: e.target.value ? { ...rest, [n]: e.target.value } : rest }); }} /></label>)}
    </div>
  );
}

export function CountdownSheet({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const { me, today } = useSession(), { demands } = useData(), mine = demands.filter(d => d.eventId === event.id && d.offset !== undefined && !d.kit), locked = mine.filter(d => d.status !== 'fazer').map(d => d.offset!);
  const [plan, setPlan] = useState<Plan>(() => ({ days: mine.map(d => d.offset!), titles: Object.fromEntries(mine.filter(d => d.title !== countdownTitle(d.offset!)).map(d => [d.offset!, d.title])), time: mine[0]?.time ?? '19:00' }));
  return (
    <Sheet title="Contagem" onClose={onClose}>
      <p className="lb" style={{ marginBottom: 14 }}>Toque nos dias em que sai post.{locked.length > 0 && ' Os que já começaram ficam travados.'}</p>
      <CountdownPicker plan={plan} onChange={setPlan} date={event.date} locked={locked} />
      <button type="button" className="btn solid" style={{ marginTop: 16 }} onClick={() => { saveMine(plan); toast(actions.saveEvent(event, ds => applyCountdown(ds, event, plan, today, me.id, newId)) ? 'Contagem salva' : 'Não coube na memória do aparelho'); onClose(); }}>Salvar contagem</button>
    </Sheet>
  );
}
