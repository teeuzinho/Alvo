import { useState } from 'react';
import { useSession } from '../app/session';
import { useData } from '../data/store';
import { daysUntil } from '../domain/dates';
import type { Demand } from '../domain/types';
import { byWhen, isLate, isReady } from '../domain/workflow';
import { Segmented } from '../ui/kit';
import { Rise } from '../ui/rise';
import { DemandRow } from './demands';

export function groups(list: Demand[], today: string, late: (d: Demand) => boolean) {
  const spec: [string, (d: Demand) => boolean][] = [['Atrasado', late], ['Hoje', d => daysUntil(d.date, today) === 0], ['Amanhã', d => daysUntil(d.date, today) === 1], ['Nesta semana', d => { const n = daysUntil(d.date, today); return n > 1 && n <= 7; }], ['Depois', d => daysUntil(d.date, today) > 7], ['Já passou', () => true]];
  const used = new Set<string>();
  return spec.map(([title, test]) => { const items = list.filter(d => !used.has(d.id) && test(d)); items.forEach(d => used.add(d.id)); return { title, items }; }).filter(g => g.items.length);
}
export function DemandGroups({ list, showEvent }: { list: Demand[]; showEvent?: boolean }) {
  const { today } = useSession(), { events } = useData(); let i = 0;
  return <>{groups([...list].sort(byWhen), today, d => isLate(d, events.find(e => e.id === d.eventId), today)).map(g => <section key={g.title}><div className={g.title === 'Atrasado' ? 'sec bad' : 'sec'}><h2>{g.title}</h2><span>{g.items.length}</span></div>{g.items.map(d => <DemandRow key={d.id} d={d} i={i++} showEvent={showEvent} />)}</section>)}</>;
}
export function Agenda() {
  const { me } = useSession(), { demands } = useData(), viewer = me.role === 'acompanha' || me.role === 'aprova', [f, set] = useState<'tudo' | 'minhas' | 'prontas'>('tudo');
  const list = demands.filter(d => (f === 'minhas' ? d.ownerId === me.id || d.askedBy === me.id : f === 'prontas' ? isReady(d) : true));
  return (
    <main className="page"><Rise text="Agenda" />
      <Segmented label="Filtrar agenda" value={f} onChange={set} options={viewer ? [{ id: 'tudo', text: 'Tudo' }, { id: 'prontas', text: 'Prontas' }] : [{ id: 'tudo', text: 'Tudo' }, { id: 'minhas', text: 'Minhas' }, { id: 'prontas', text: 'Prontas' }]} />
      {list.length ? <DemandGroups key={f} list={list} /> : <p className="none">Nada por aqui.</p>}
    </main>
  );
}
