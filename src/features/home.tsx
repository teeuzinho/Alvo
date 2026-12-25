import { useEffect, useLayoutEffect, useRef } from 'react';
import { useSession } from '../app/session';
import { useData } from '../data/store';
import { countdown, daysUntil, dayMonth, hour } from '../domain/dates';
import { BRAND } from '../domain/brand';
import type { EventItem } from '../domain/types';
import { byWhen, can, dueDate, isReady, roleIn, upcoming } from '../domain/workflow';
import { Avatar, Icon } from '../ui/kit';
import { ApprovalCard, DemandRow } from './demands';

function Reel({ events, active, onActive }: { events: EventItem[]; active: string; onActive: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null), { today, me, openEvent } = useSession();
  const cards = () => [...(ref.current?.children ?? [])] as HTMLElement[];
  function shape() {
    const r = ref.current; if (!r) return;
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches, mid = r.scrollLeft + r.clientWidth / 2; let best = 0, near = Infinity;
    const at = cards().map(c => (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth);
    cards().forEach((c, i) => {
      const k = Math.max(-1.3, Math.min(1.3, at[i]!)); if (Math.abs(k) < near) { near = Math.abs(k); best = i; }
      c.style.transform = still ? '' : `translateY(${Math.abs(k) * 20}px) rotate(${k * 5}deg) scale(${1 - Math.abs(k) * .09})`;
      const art = c.firstElementChild as HTMLElement; art.style.transform = still ? '' : `scale(1.14) translateX(${k * -5}%)`;
    });
    const id = events[best]?.id; if (id && id !== active) onActive(id);
  }
  useLayoutEffect(() => { const i = events.findIndex(e => e.id === active), c = cards()[i], r = ref.current; if (c && r) r.scrollLeft = c.offsetLeft + c.offsetWidth / 2 - r.clientWidth / 2; shape(); }, [events.length]);
  useEffect(() => { let q = 0; const r = ref.current!, f = () => { q ||= requestAnimationFrame(() => { q = 0; shape(); }); }; r.addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { r.removeEventListener('scroll', f); removeEventListener('resize', f); cancelAnimationFrame(q); }; });
  return (
    <>
      <div className="reel" ref={ref} role="group" aria-label="Eventos em cartaz">
        {events.map((e, i) => (
          <button type="button" key={e.id} className="poster" style={{ viewTransitionName: e.id === active ? 'cover' : undefined }}
            onClick={ev => { const c = ev.currentTarget; if (e.id === active) openEvent(e.id); else c.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }}>
            <img className="art" src={e.cover} alt="" decoding="async" loading={i > 2 ? 'lazy' : undefined} /><img className="melt" src={e.soft} alt="" />
            <span className="tag">{countdown(e.date, today)}</span>{can.approve(me, e) && <span className="tag r"><Icon name="check" size={16} />Você aprova</span>}
            <span className="txt" style={{ display: 'block' }}><strong>{e.name}</strong><span className="when">{dayMonth(e.date)}, {hour(e.time)}</span></span>
          </button>
        ))}
      </div>
      <div className="dots" aria-hidden="true">{events.map(e => <i key={e.id} className={e.id === active ? 'on' : ''} />)}</div>
    </>
  );
}

export function Home({ active, onActive, onNewEvent, onAgenda, onProfile }: { active: string; onActive: (id: string) => void; onNewEvent: () => void; onAgenda: () => void; onProfile: () => void }) {
  const { me, today, newDemand } = useSession(), { events, demands } = useData(), list = upcoming(events, today), ev = (id: string) => events.find(e => e.id === id);
  const live = demands.filter(d => d.status !== 'postado' && ev(d.eventId)), approve = live.filter(d => { const e = ev(d.eventId); return d.status === 'aprovacao' && e && can.approve(me, e); }).sort(byWhen);
  const mine = live.filter(d => d.ownerId === me.id && !isReady(d) && d.status !== 'aprovacao').sort((a, b) => dueDate(a, ev(a.eventId)).localeCompare(dueDate(b, ev(b.eventId))) || byWhen(a, b));
  const next = live.filter(d => daysUntil(d.date, today) >= 0).sort(byWhen), asked = live.filter(d => d.askedBy === me.id && d.ownerId !== me.id).sort(byWhen), role = roleIn(me);
  const Block = ({ title, items, empty }: { title: string; items: typeof demands; empty: string }) => <><div className="sec"><h2>{title}</h2>{items.length > 3 && <button type="button" onClick={onAgenda}>Ver tudo</button>}</div>{items.length ? items.slice(0, 3).map((d, i) => <DemandRow key={d.id} d={d} i={i} />) : <p className="none">{empty}</p>}</>;
  return (
    <main className="page">
      <div className="bar"><h1>{BRAND.name}</h1>{can.createEvent(me) && <button type="button" className="round solid" aria-label="Novo evento" onClick={onNewEvent}><Icon name="plus" /></button>}<button type="button" aria-label="Seu perfil" onClick={onProfile}><Avatar person={me} /></button></div>
      {list.length ? <Reel events={list} active={active} onActive={onActive} /> : <div className="glass ask" style={{ textAlign: 'center', margin: '30px 0' }}><h3>Nenhum evento em cartaz</h3><p>{can.createEvent(me) ? 'Crie o primeiro com nome, dia e capa.' : 'Quando a equipe criar um evento, ele aparece aqui.'}</p>{can.createEvent(me) && <button type="button" className="btn solid" onClick={onNewEvent}>Criar evento</button>}</div>}
      {approve.length > 0 && <><div className="sec"><h2>Esperando você</h2><span>{approve.length}</span></div>{approve.slice(0, 3).map(d => <ApprovalCard key={d.id} d={d} />)}</>}
      {role === 'pede' && <button type="button" className="btn solid" onClick={() => newDemand()}><Icon name="plus" />Pedir uma demanda</button>}
      {role === 'acompanha' || role === 'aprova'
        ? <Block title="O que vai ao ar" items={next} empty="Nada programado ainda." />
        : <><Block title={role === 'produz' ? 'Sua fila' : 'Com você'} items={mine} empty="Tudo entregue por aqui." />{role === 'pede' && <Block title="Você pediu" items={asked} empty="Você ainda não pediu nada." />}</>}
    </main>
  );
}
