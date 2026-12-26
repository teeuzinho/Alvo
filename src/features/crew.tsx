import { useState } from 'react';
import { useSession } from '../app/session';
import { door } from '../data/account';
import { CLOUD } from '../data/mode';
import { actions, useData } from '../data/store';
import { countdown, daysUntil, dayNumber, hour, longDate, parse, weekday } from '../domain/dates';
import { coming, crewOf, duties, months, type Duty } from '../domain/scale';
import type { EventItem } from '../domain/types';
import { Avatar, Icon, Sheet, toast, transition } from '../ui/kit';
import { Rise } from '../ui/rise';

/** Um compromisso da pessoa: evento, função, o que fazer e quem está junto. */
export function DutyCard({ d }: { d: Duty }) {
  const { today } = useSession(), [open, setOpen] = useState(false);
  return (
    <article className="glass duty"><button type="button" className="top" onClick={() => setOpen(true)}><img src={d.event.cover} alt="" /><small>{countdown(d.event.date, today)}</small><b>{d.event.name}</b><span className="sr">Ver a escala completa</span></button>
      <div className="in">{d.slots.map(s => <div key={s.id}><h2>{s.task}</h2>{s.todo && <p>{s.todo}</p>}</div>)}
        <div className="meta"><span>{longDate(d.event.date)}</span>{d.shift.call ? <span>Chegar às <b>{hour(d.shift.call)}</b></span> : <span>Começa às <b>{hour(d.event.time)}</b></span>}{d.event.place && <span>{d.event.place}</span>}</div>{d.shift.note && <p>{d.shift.note}</p>}</div>
      {open && <ScaleSheet event={d.event} onClose={() => setOpen(false)} />}</article>);
}
function ScaleSheet({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const { me } = useSession(), { shifts, crew } = useData(), s = shifts.find(x => x.id === event.id && x.ready), mine = new Set(crewOf(me.id, crew).map(c => c.id));
  return <Sheet title={event.name} onClose={onClose}><p className="lb">{longDate(event.date)}, {hour(event.time)}{event.place && `, ${event.place}`}</p>{s ? <>{(s.call || s.note) && <p style={{ marginBottom: 14 }}>{s.call && `Chegar às ${hour(s.call)}. `}{s.note}</p>}<div className="with">{s.slots.map(x => <div key={x.id}><b style={mine.has(x.who) ? { color: 'var(--tint)' } : undefined}>{x.task}</b><span>{mine.has(x.who) ? 'Você' : crew.find(c => c.id === x.who)?.name ?? 'A definir'}</span></div>)}</div></> : <p className="none">A escala deste evento ainda não saiu.</p>}</Sheet>;
}

const TABS = [['minha', 'scale', 'Minha escala'], ['ano', 'agenda', 'Agenda'], ['voce', 'me', 'Você']] as const;
/** O lado da equipe de mídia: só escala e agenda. Demandas, artes e planilhas nem chegam a este aparelho. */
export function CrewApp({ onSwitch }: { onSwitch: (id: string) => void }) {
  const { me, today } = useSession(), { crew, shifts, events, people } = useData(), [tab, setTab] = useState<(typeof TABS)[number][0]>('minha');
  if (!crewOf(me.id, crew).length) return <Claim />;
  const next = coming(duties(me.id, crew, shifts, events), today);
  return (
    <>
      {tab === 'minha' && <main className="page"><Rise before="Sua escala," text={me.name} max={24} glow /><div className="date"><span>{longDate(today)}</span></div>{next.map(d => <DutyCard key={d.event.id} d={d} />)}{!next.length && <p className="none">Você não está escalado por enquanto. Quando sair uma escala com o seu nome, ela aparece aqui.</p>}</main>}
      {tab === 'ano' && <Year />}
      {tab === 'voce' && <Me />}
      <nav className="tabs three" aria-label="Seções"><i className="ind" style={{ transform: `translateX(${TABS.findIndex(t => t[0] === tab) * 100}%)` }} />{TABS.map(([id, icon, text]) => <button type="button" key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => transition(() => { setTab(id); scrollTo(0, 0); })}><Icon name={icon} />{text}</button>)}</nav>
      {!CLOUD && tab === 'voce' && <div className="page" style={{ paddingTop: 0 }}>{people.filter(p => p.id !== me.id).map(p => <button type="button" className="btn" style={{ marginBottom: 8 }} key={p.id} onClick={() => onSwitch(p.id)}>Ver como {p.name}</button>)}</div>}
    </>);
}

function Year() {
  const { me, today } = useSession(), { events, shifts, crew } = useData(), now = today.slice(0, 4), years = [...new Set([now, ...events.map(e => e.date.slice(0, 4))])].filter(y => y >= now).sort(), [year, setYear] = useState(() => events.filter(e => e.date >= today).map(e => e.date.slice(0, 4)).sort()[0] ?? now), [open, setOpen] = useState(''), mine = duties(me.id, crew, shifts, events), event = events.find(e => e.id === open), list = months(events, year);
  return (
    <main className="page"><Rise text="Agenda" />{years.length > 1 && <div className="chips" role="group" aria-label="Ano">{years.map(y => <button type="button" key={y} aria-pressed={y === year} onClick={() => setYear(y)}>{y}</button>)}</div>}
      {list.map(m => <section key={m.month}><div className="sec"><h2 style={{ textTransform: 'capitalize' }}>{parse(`${m.month}-01`).toLocaleDateString('pt-BR', { month: 'long' })}</h2></div>{m.events.map(e => { const d = mine.find(x => x.event.id === e.id); return <button type="button" className={daysUntil(e.date, today) < 0 ? 'yr past' : 'yr'} key={e.id} onClick={() => setOpen(e.id)}><i>{dayNumber(e.date)}<small>{weekday(e.date)}</small></i><span><b>{e.name}</b><small>{hour(e.time)}{e.place && `, ${e.place}`}</small></span>{d && <span className="flag ok">{d.slots.map(s => s.task).join(', ')}</span>}</button>; })}</section>)}
      {!list.length && <p className="none">Nenhum evento marcado em {year}.</p>}{event && <ScaleSheet event={event} onClose={() => setOpen('')} />}</main>);
}

/** Primeira entrada: a pessoa acha o próprio nome na lista, ou entra como novo. */
function Claim() {
  const { me } = useSession(), { crew } = useData(), free = crew.filter(c => !c.uid);
  return <main className="hello"><h1 style={{ marginTop: 30 }}>Qual é você?</h1><p>Toque no seu nome para ver a sua escala.</p><div className="stack">{free.map((c, i) => <button type="button" className="pick" key={c.id} style={{ ['--i' as string]: Math.min(i, 10) }} onClick={() => actions.saveCrew({ ...c, uid: me.id })}><Avatar person={{ ...me, id: c.id, name: c.name }} /><span><b>{c.name}</b><small>{c.tasks.join(', ') || 'Equipe de mídia'}</small></span></button>)}<button type="button" className="btn" onClick={() => actions.saveCrew({ id: me.id, name: me.name, tasks: [], uid: me.id })}>Meu nome não está aqui</button></div></main>;
}
function Me() {
  const { me } = useSession(), { crew } = useData(), [name, setName] = useState(me.name), mine = crewOf(me.id, crew)[0];
  return <main className="page"><Rise text="Você" /><form onSubmit={e => { e.preventDefault(); if (name.trim()) { actions.savePerson({ ...me, name: name.trim() }); toast('Nome salvo'); } }}><label className="f">Seu nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label>{name.trim() !== me.name && <button className="btn solid" disabled={!name.trim()}>Salvar nome</button>}</form>{mine && <div className="glass soon"><h2>Na equipe como {mine.name}</h2><p>{mine.tasks.length ? mine.tasks.join(', ') : 'A organização ainda vai marcar as suas funções.'}</p></div>}{CLOUD && <button type="button" className="btn" style={{ marginTop: 26 }} onClick={() => void door.current?.signOut()}>Sair da conta</button>}</main>;
}
