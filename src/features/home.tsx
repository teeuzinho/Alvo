import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSession } from '../app/session';
import { useData } from '../data/store';
import { countdown, daysUntil } from '../domain/dates';
import { BRAND } from '../domain/brand';
import { summarize } from '../domain/summary';
import type { EventItem } from '../domain/types';
import { byWhen, can, dueDate, isReady, roleIn, upcoming } from '../domain/workflow';
import { Avatar, Icon } from '../ui/kit';
import { Letters } from '../ui/letters';
import { ApprovalCard, DemandRow } from './demands';
import { Sun } from './intro';

/** O evento da vez ocupa a tela. Arrastar para o lado ou tocar num cartão troca a cena, que entra por cima da anterior. */
function Stage({ events, active, onActive, children }: { events: EventItem[]; active: string; onActive: (id: string) => void; children: ReactNode }) {
  const { today, me, openEvent } = useSession(), { demands } = useData(), deck = useRef<HTMLElement>(null), touch = useRef({ x: 0, y: 0 });
  const at = Math.max(0, events.findIndex(e => e.id === active)), now = events[at]!, [scene, setScene] = useState({ now: now.id, was: '', side: 'd' });
  if (scene.now !== now.id) setScene({ now: now.id, was: scene.now, side: at >= events.findIndex(e => e.id === scene.now) ? 'd' : 'e' });
  const was = events.find(e => e.id === scene.was), move = (by: number) => { const e = events[at + by]; if (e) onActive(e.id); };
  useEffect(() => { const d = deck.current, c = d?.children[at] as HTMLElement | undefined; if (d && c) d.scrollTo({ left: c.offsetLeft - 20, behavior: 'smooth' }); }, [at]);
  return (
    <section className="stage" aria-label="Eventos em cartaz" onTouchStart={e => { const t = e.touches[0]!; touch.current = { x: t.clientX, y: t.clientY }; }}
      onTouchEnd={e => { if ((e.target as Element).closest('.deck')) return; const t = e.changedTouches[0]!, x = t.clientX - touch.current.x, y = t.clientY - touch.current.y; if (Math.abs(x) > 48 && Math.abs(x) > 1.6 * Math.abs(y)) move(x < 0 ? 1 : -1); }}>
      <div className="scenes" aria-hidden="true">{was && <img src={was.cover} alt="" />}<div key={now.id} className={was ? `wipe ${scene.side}` : 'wipe'}><img src={now.cover} alt="" style={{ viewTransitionName: 'cover' }} /></div></div>
      <div className="front">
        {children}
        <div className="now"><Letters key={now.id} text={now.name} />
          <div className="act" key={`a${now.id}`}><p><b>{countdown(now.date, today)}.</b> {summarize(now, demands, me, today).message}</p><button type="button" className="open" onClick={() => openEvent(now.id)}>Abrir<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11" /></svg></button></div></div>
        <div className="rail"><span>Seus eventos</span><i><b style={{ width: `${100 / events.length}%`, transform: `translateX(${at * 100}%)` }} /></i><span>{at + 1} de {events.length}</span></div>
        <nav className="deck" ref={deck} aria-label="Escolher evento">{events.map((e, i) => { const days = daysUntil(e.date, today); return (
          <button type="button" key={e.id} className="poster" aria-current={i === at || undefined} onClick={() => (i === at ? openEvent(e.id) : onActive(e.id))}>
            <img src={e.cover} alt="" decoding="async" />{can.approve(me, e) && <span className="ok"><Icon name="check" size={15} /><span className="sr">Você aprova</span></span>}
            <span className="nm"><strong>{e.name}</strong><span aria-hidden="true">{days ? `${days}d` : 'hoje'}</span></span>
          </button>); })}</nav>
      </div>
    </section>
  );
}

export function Home({ active, onActive, onNewEvent, onAgenda, onProfile }: { active: string; onActive: (id: string) => void; onNewEvent: () => void; onAgenda: () => void; onProfile: () => void }) {
  const { me, today, newDemand } = useSession(), { events, demands } = useData(), list = upcoming(events, today), ev = (id: string) => events.find(e => e.id === id);
  const live = demands.filter(d => d.status !== 'postado' && ev(d.eventId)), approve = live.filter(d => { const e = ev(d.eventId); return d.status === 'aprovacao' && e && can.approve(me, e); }).sort(byWhen);
  const mine = live.filter(d => d.ownerId === me.id && !isReady(d) && d.status !== 'aprovacao').sort((a, b) => dueDate(a, ev(a.eventId)).localeCompare(dueDate(b, ev(b.eventId))) || byWhen(a, b));
  const next = live.filter(d => daysUntil(d.date, today) >= 0).sort(byWhen), asked = live.filter(d => d.askedBy === me.id && d.ownerId !== me.id).sort(byWhen), role = roleIn(me);
  const Block = ({ title, items, empty }: { title: string; items: typeof demands; empty: string }) => <><div className="sec"><h2>{title}</h2>{items.length > 3 && <button type="button" onClick={onAgenda}>Ver tudo</button>}</div>{items.length ? items.slice(0, 3).map((d, i) => <DemandRow key={d.id} d={d} i={i} />) : <p className="none">{empty}</p>}</>;
  const head = <div className="bar"><h1 className="logo"><Sun />{BRAND.name}</h1>{can.createEvent(me) && <button type="button" className="round solid" aria-label="Novo evento" onClick={onNewEvent}><Icon name="plus" /></button>}<button type="button" aria-label="Seu perfil" onClick={onProfile}><Avatar person={me} /></button></div>;
  return (
    <main className="home">
      {list.length ? <Stage events={list} active={active} onActive={onActive}>{head}</Stage> : <div className="page" style={{ paddingBottom: 0 }}>{head}<div className="empty"><Sun /><h2>Nenhum evento em cartaz</h2><p>{can.createEvent(me) ? 'Crie o primeiro com nome, dia e capa.' : 'Quando a equipe criar um evento, ele aparece aqui.'}</p>{can.createEvent(me) && <button type="button" className="btn solid" onClick={onNewEvent}>Criar evento</button>}</div></div>}
      <div className="page">
      {approve.length > 0 && <><div className="sec"><h2>Esperando você</h2><span>{approve.length}</span></div>{approve.slice(0, 3).map(d => <ApprovalCard key={d.id} d={d} />)}</>}
      {role === 'pede' && <button type="button" className="btn solid" onClick={() => newDemand()}><Icon name="plus" />Pedir uma demanda</button>}
      {role === 'acompanha' || role === 'aprova'
        ? <Block title="O que vai ao ar" items={next} empty="Nada programado ainda." />
        : <><Block title={role === 'produz' ? 'Sua fila' : 'Com você'} items={mine} empty="Tudo entregue por aqui." />{role === 'pede' && <Block title="Você pediu" items={asked} empty="Você ainda não pediu nada." />}</>}
      </div>
    </main>
  );
}
