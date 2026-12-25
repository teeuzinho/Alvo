import { useCallback, useEffect, useMemo, useState } from 'react';
import { useData } from '../data/store';
import { readInvite } from '../domain/invite';
import type { Demand } from '../domain/types';
import { upcoming } from '../domain/workflow';
import { Agenda } from '../features/agenda';
import { DemandForm, DemandSheet } from '../features/demands';
import { EventForm, EventPage } from '../features/event';
import { Home } from '../features/home';
import { Intro } from '../features/intro';
import { Onboarding } from '../features/onboarding';
import { Profile } from '../features/profile';
import { Icon, Toaster, transition } from '../ui/kit';
import { readMe, SessionContext, useToday, writeMe, type Session } from './session';

type Tab = 'cartaz' | 'agenda' | 'voce';
type Panel = { kind: 'demand'; id: string } | { kind: 'new'; eventId?: string } | { kind: 'event'; id?: string } | null;
const TABS = [['cartaz', 'poster', 'Cartaz'], ['agenda', 'agenda', 'Agenda'], ['voce', 'me', 'Você']] as const;

export function App() {
  const { people, events } = useData(), today = useToday(), list = useMemo(() => upcoming(events, today), [events, today]);
  const [meId, setMeId] = useState(readMe), [tab, setTab] = useState<Tab>('cartaz'), [open, setOpen] = useState<string | null>(null), [active, setActive] = useState(''), [panel, setPanel] = useState<Panel>(null);
  const [invite, setInvite] = useState(() => readInvite(location.hash));
  useEffect(() => { const f = () => { const i = readInvite(location.hash); if (i) setInvite(i); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const me = people.find(p => p.id === meId), current = events.find(e => e.id === open), front = list.find(e => e.id === active) ?? list[0];
  const go = (f: () => void) => transition(() => { f(); scrollTo(0, 0); });
  const openEvent = useCallback((id: string) => go(() => { setActive(id); setOpen(id); }), []);
  const session = useMemo<Session | null>(() => me ? { me, today, openEvent, openDemand: (d: Demand) => setPanel({ kind: 'demand', id: d.id }), newDemand: eventId => setPanel({ kind: 'new', eventId }) } : null, [me, today, openEvent]);
  const mood = current ?? front, close = () => setPanel(null);
  const enter = (id: string) => go(() => { writeMe(id); setMeId(id); if (invite) { setInvite(null); history.replaceState(null, '', location.pathname + location.search); } setTab('cartaz'); setOpen(null); });
  return (
    <>
      <div className="mood" aria-hidden="true">{mood && <img key={mood.id + mood.soft.length} src={mood.soft} alt="" />}</div>
      {!session || invite ? <Onboarding key={invite && invite !== 'invalido' ? invite.id : ''} invite={invite} onDone={enter} /> : (
        <SessionContext value={session}>
          {current ? <EventPage key={current.id} event={current} onBack={() => go(() => setOpen(null))} onEdit={() => setPanel({ kind: 'event', id: current.id })} />
            : tab === 'cartaz' ? <Home active={front?.id ?? ''} onActive={setActive} onNewEvent={() => setPanel({ kind: 'event' })} onAgenda={() => go(() => setTab('agenda'))} onProfile={() => go(() => setTab('voce'))} />
            : tab === 'agenda' ? <Agenda /> : <Profile key={session.me.id} onSwitch={enter} />}
          {!current && <nav className="tabs" aria-label="Seções">{TABS.map(([id, icon, text]) => <button type="button" key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(() => { setOpen(null); setTab(id); })}><Icon name={icon} />{text}</button>)}</nav>}
          {panel?.kind === 'demand' && <DemandSheet id={panel.id} onClose={close} />}
          {panel?.kind === 'new' && <DemandForm eventId={panel.eventId} onClose={close} />}
          {panel?.kind === 'event' && <EventForm event={events.find(e => e.id === panel.id)} onClose={close} onSaved={id => { close(); if (!panel.id) go(() => { setTab('cartaz'); setActive(id); setOpen(id); }); }} onRemoved={() => { close(); setOpen(null); }} />}
        </SessionContext>
      )}
      <Toaster />
      <Intro />
    </>
  );
}
