import { useSession } from '../app/session';
import { useData } from '../data/store';
import { countdown, daysUntil, dayMonth, hour } from '../domain/dates';
import { eventOf } from '../domain/solo';
import type { Demand, EventItem } from '../domain/types';
import { byWhen, can, dueDate, isReady, roleIn, upcoming } from '../domain/workflow';
import { EventFolder, Folder } from '../ui/glass';
import { Avatar, Icon } from '../ui/kit';
import { Rise } from '../ui/rise';
import { Requests } from './scale';
import { ApprovalCard, DemandRow } from './demands';

const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Bom dia,' : h >= 12 && h < 18 ? 'Boa tarde,' : 'Boa noite,'; };
const todayLong = () => new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export function Home({ onNewEvent, onAgenda, onProfile, onInvite }: { onNewEvent: () => void; onAgenda: () => void; onProfile: () => void; onInvite: () => void }) {
  const { me, today, openEvent, newDemand } = useSession(), { events, demands } = useData(), list = upcoming(events, today), front = list[0], ev = (d: Demand) => eventOf(d, events);
  const live = demands.filter(d => d.status !== 'postado' && ev(d)), approve = live.filter(d => { const e = ev(d); return d.status === 'aprovacao' && e && can.approve(me, e); }).sort(byWhen);
  const mine = live.filter(d => d.ownerId === me.id && !isReady(d) && d.status !== 'aprovacao').sort((a, b) => dueDate(a, ev(a)).localeCompare(dueDate(b, ev(b))) || byWhen(a, b));
  const next = live.filter(d => daysUntil(d.date, today) >= 0).sort(byWhen), asked = live.filter(d => d.askedBy === me.id && d.ownerId !== me.id).sort(byWhen), role = roleIn(me), viewer = role === 'acompanha' || role === 'aprova';
  const week = mine.filter(d => daysUntil(dueDate(d, ev(d)), today) <= 7).length, news = approve.length ? `${approve.length} para aprovar` : !viewer && week ? `${week} nesta semana` : '';
  const Block = ({ title, items, empty }: { title: string; items: typeof demands; empty: string }) => <><div className="sec"><h2>{title}</h2>{items.length > 3 && <button type="button" onClick={onAgenda}>Ver tudo</button>}</div>{items.length ? items.slice(0, 3).map((d, i) => <DemandRow key={d.id} d={d} i={i} />) : <p className="none">{empty}</p>}</>;
  const card = (e: EventItem) => { const n = daysUntil(e.date, today); return (
    <button type="button" className="poster" key={e.id} onClick={() => openEvent(e.id)}><EventFolder event={e} /><b>{e.name}</b><small>{n > 1 ? `${n} dias` : countdown(e.date, today)}{can.approve(me, e) && <em>. Você aprova</em>}</small></button>); };
  return (
    <main className="page">
      <div className="bar"><button type="button" aria-label="Seu perfil" onClick={onProfile}><Avatar person={me} /></button><span />{can.createEvent(me) && <button type="button" className="round solid" aria-label="Criar evento" onClick={onNewEvent}><Icon name="plus" /></button>}</div>
      <Rise before={greeting()} text={me.name} max={24} glow />
      <div className="date"><span>{todayLong()}</span>{news && <button type="button" onClick={() => document.getElementById('fila')?.scrollIntoView({ behavior: 'smooth' })}>{news}</button>}</div>
      {me.admin && <div className="quick"><button type="button" onClick={onNewEvent}><i><Icon name="poster" size={25} /></i>Novo evento</button><button type="button" onClick={() => newDemand()}><i><Icon name="check" size={25} /></i>Nova demanda</button><button type="button" onClick={onInvite}><i><Icon name="team" size={25} /></i>Convidar</button></div>}
      {!me.admin && !viewer && <button type="button" className="btn solid" style={{ marginBottom: 34 }} onClick={() => newDemand()}><Icon name="plus" />Pedir uma demanda</button>}
      {me.admin && <Requests />}
      {front ? <><div className="sec"><h2>Próximo</h2></div>
        <button type="button" className="cover" onClick={() => openEvent(front.id)}><img src={front.cover} alt="" style={{ viewTransitionName: 'cover' }} /><span className="hd2"><span>{dayMonth(front.date)}, {hour(front.time)}</span><span>{countdown(front.date, today)}</span></span><b>{front.name}</b><span className="go"><Icon name="next" /></span></button></>
        : <div className="empty"><Folder pages={[undefined, undefined]} tone="#ff6d29" mode="op" /><h2>Nenhum evento em cartaz</h2><p>{can.createEvent(me) ? 'Crie o primeiro com nome, dia e capa.' : 'Quando a equipe criar um evento, ele aparece aqui.'}</p></div>}
      <div id="fila">
        {approve.length > 0 && <><div className="sec"><h2>Esperando você</h2><span>{approve.length}</span></div>{approve.slice(0, 3).map(d => <ApprovalCard key={d.id} d={d} />)}</>}
        {viewer ? <Block title="O que vai ao ar" items={next} empty="Nada programado ainda." />
          : <><Block title={role === 'produz' ? 'Sua fila' : 'Com você'} items={mine} empty="Tudo entregue por aqui." />{role === 'pede' && <Block title="Você pediu" items={asked} empty="Você ainda não pediu nada." />}</>}
      </div>
      {list.length > 0 && <><div className="sec"><h2>Eventos</h2><span>{list.length}</span></div><div className="fgrid">{list.map(card)}</div></>}
    </main>
  );
}
