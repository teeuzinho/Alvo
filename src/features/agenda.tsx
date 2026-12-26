import { useState } from 'react';
import { useSession } from '../app/session';
import { useCrewOn } from '../data/account';
import { useData } from '../data/store';
import { addDays, daysUntil, hour, longDate, monthDays, parse, toIso } from '../domain/dates';
import type { Demand } from '../domain/types';
import { eventOf, isSolo } from '../domain/solo';
import { byWhen, can, isLate, isReady } from '../domain/workflow';
import { EventFolder } from '../ui/glass';
import { Icon, Segmented } from '../ui/kit';
import { Rise } from '../ui/rise';
import { DemandRow } from './demands';

export function groups(list: Demand[], today: string, late: (d: Demand) => boolean) {
  const spec: [string, (d: Demand) => boolean][] = [['Atrasado', late], ['Hoje', d => daysUntil(d.date, today) === 0], ['Amanhã', d => daysUntil(d.date, today) === 1], ['Nesta semana', d => { const n = daysUntil(d.date, today); return n > 1 && n <= 7; }], ['Depois', d => daysUntil(d.date, today) > 7], ['Já passou', () => true]];
  const used = new Set<string>();
  return spec.map(([title, test]) => { const items = list.filter(d => !used.has(d.id) && test(d)); items.forEach(d => used.add(d.id)); return { title, items }; }).filter(g => g.items.length);
}
export function DemandGroups({ list, showEvent }: { list: Demand[]; showEvent?: boolean }) {
  const { today } = useSession(), { events } = useData(); let i = 0;
  return <>{groups([...list].sort(byWhen), today, d => isLate(d, eventOf(d, events), today)).map(g => <section key={g.title}><div className={g.title === 'Atrasado' ? 'sec bad' : 'sec'}><h2>{g.title}</h2><span>{g.items.length}</span></div>{g.items.map(d => <DemandRow key={d.id} d={d} i={i++} showEvent={showEvent} />)}</section>)}</>;
}

const shift = (month: string, by: number) => { const d = parse(`${month}-01`); d.setMonth(d.getMonth() + by); return toIso(d).slice(0, 7); };

function Calendar({ list }: { list: Demand[] }) {
  const { me, today, openEvent, newDemand } = useSession(), { events } = useData(), [month, setMonth] = useState(today.slice(0, 7)), [day, setDay] = useState(today), [side, setSide] = useState('d'), solo = useCrewOn();
  const go = (by: number) => { const m = shift(month, by); setSide(by > 0 ? 'd' : 'e'); setMonth(m); setDay(m === today.slice(0, 7) ? today : [...events.map(e => e.date), ...list.map(d => d.date)].filter(d => d.startsWith(m)).sort()[0] ?? `${m}-01`); };
  const name = parse(`${month}-01`).toLocaleDateString('pt-BR', { month: 'long' }), posts = list.filter(d => d.date === day).sort(byWhen), shows = events.filter(e => e.date === day);
  return (
    <>
      <div className="glass cal">
        <div className="month"><h2><span>{name}</span> <small>{month.slice(0, 4)}</small></h2>{month !== today.slice(0, 7) && <button type="button" className="now" onClick={() => { setSide(month > today.slice(0, 7) ? 'e' : 'd'); setMonth(today.slice(0, 7)); setDay(today); }}>Hoje</button>}<button type="button" className="round" aria-label="Mês anterior" onClick={() => go(-1)}><Icon name="prev" size={19} /></button><button type="button" className="round" aria-label="Próximo mês" onClick={() => go(1)}><Icon name="next" size={19} /></button></div>
        <div className="week" aria-hidden="true">{['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((w, i) => <span key={i}>{w}</span>)}</div>
        <div className={`grid ${side}`} key={month}>{monthDays(month).map(d => {
          const mine = list.filter(x => x.date === d), show = events.find(e => e.date === d), out = !d.startsWith(month);
          return <button type="button" key={d} className={`${out ? 'out' : ''}${show ? ' show' : ''}${d === today ? ' today' : ''}`} aria-pressed={d === day} aria-label={`${longDate(d)}${show ? `, ${show.name}` : ''}${mine.length ? `, ${mine.length} ${mine.length === 1 ? 'post' : 'posts'}` : ''}`} onClick={() => { setDay(d); if (out) { setSide(d > `${month}-31` ? 'd' : 'e'); setMonth(d.slice(0, 7)); } }}>
            {show && <img src={show.cover} alt="" loading="lazy" decoding="async" />}<b>{parse(d).getDate()}</b><i>{mine.slice(0, 3).map(x => <u key={x.id} className={isReady(x) ? 'done' : isLate(x, eventOf(x, events), today) ? 'late' : ''} />)}</i></button>;
        })}</div>
        <ul className="legend"><li><i className="pronto" />pronto</li><li><i style={{ background: '#fff' }} />a entregar</li><li><i style={{ background: 'var(--bad)' }} />atrasado</li></ul>
      </div>
      <section className="tabin" key={day}><div className="sec day"><h2>{day === today ? 'Hoje' : day === addDays(today, 1) ? 'Amanhã' : longDate(day)}</h2></div>
        {shows.map(e => <button type="button" className="show" key={e.id} onClick={() => openEvent(e.id)}><EventFolder event={e} /><span><b>{e.name}</b><small>{hour(e.time)}{e.place && `, ${e.place}`}</small></span><Icon name="next" size={18} /></button>)}
        {posts.map((d, i) => <DemandRow key={d.id} d={d} i={i} />)}
        {!shows.length && !posts.length && <p className="none">Nada marcado neste dia.</p>}
        {can.createDemand(me) && daysUntil(day, today) >= 0 && (solo || events.some(e => daysUntil(e.date, today) >= 0)) && <button type="button" className="btn" style={{ marginTop: 16 }} onClick={() => newDemand(undefined, day)}><Icon name="plus" />Marcar demanda neste dia</button>}
      </section>
    </>
  );
}

export function Agenda({ start }: { start: 'mes' | 'lista' }) {
  const { me } = useSession(), { demands } = useData(), viewer = me.role === 'acompanha' || me.role === 'aprova', [view, setView] = useState(start), [f, set] = useState<'tudo' | 'minhas' | 'avulsas' | 'prontas'>('tudo');
  const list = demands.filter(d => (f === 'minhas' ? d.ownerId === me.id || d.askedBy === me.id : f === 'avulsas' ? isSolo(d) : f === 'prontas' ? isReady(d) : true));
  return (
    <main className="page"><Rise text="Agenda" />
      <Segmented label="Formato da agenda" value={view} onChange={setView} options={[{ id: 'mes', text: 'Calendário' }, { id: 'lista', text: 'Lista' }]} />
      <div className="chips" role="group" aria-label="Filtrar agenda">{([['tudo', 'Tudo'], ...(viewer ? [] : [['minhas', 'Minhas'] as const]), ...(demands.some(isSolo) ? [['avulsas', 'Avulsas'] as const] : []), ['prontas', 'Prontas']] as ['tudo' | 'minhas' | 'avulsas' | 'prontas', string][]).map(([id, t]) => <button type="button" key={id} aria-pressed={f === id} onClick={() => set(id)}>{t}</button>)}</div>
      {view === 'mes' ? <Calendar list={list} /> : list.length ? <DemandGroups key={f} list={list} /> : <p className="none">Nada por aqui.</p>}
    </main>
  );
}
