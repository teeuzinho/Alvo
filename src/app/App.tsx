import { useCallback, useEffect, useMemo, useState } from 'react';
import { setAccount, useAccount } from '../data/account';
import { CLOUD } from '../data/mode';
import { useData } from '../data/store';
import { readInvite } from '../domain/invite';
import type { Demand } from '../domain/types';
import { Agenda } from '../features/agenda';
import { DemandForm, DemandSheet } from '../features/demands';
import { EventForm, EventPage } from '../features/event';
import { Gate } from '../features/gate';
import { Home } from '../features/home';
import { InviteSheet } from '../features/invite';
import { Onboarding } from '../features/onboarding';
import { Profile } from '../features/profile';
import { Review } from '../features/review';
import { refresh } from '../data/push';
import { CrewApp } from '../features/crew';
import { Scale } from '../features/scale';
import { Tables } from '../features/tables';
import { Glow } from '../ui/glass';
import { Icon, Toaster, toast, transition } from '../ui/kit';
import { readMe, SessionContext, useToday, writeMe, type Session } from './session';

type Tab = 'cartaz' | 'agenda' | 'escala' | 'planilhas' | 'voce';
type Panel = { kind: 'demand'; id: string } | { kind: 'new'; eventId?: string; date?: string } | { kind: 'event'; id?: string } | { kind: 'invite' } | { kind: 'review'; id: string } | null;
const TABS = [['cartaz', 'home', 'Início'], ['agenda', 'agenda', 'Agenda'], ['escala', 'scale', 'Escala'], ['planilhas', 'sheet', 'Planilhas'], ['voce', 'me', 'Você']] as const;

export function App() {
  const { people, events } = useData(), today = useToday();
  const [meId, setMeId] = useState(CLOUD ? null : readMe), [tab, setTab] = useState<Tab>('cartaz'), [open, setOpen] = useState<string | null>(null), [panel, setPanel] = useState<Panel>(null), [sheets, setSheets] = useState(0), [look, setLook] = useState<'mes' | 'lista'>('mes');
  const [invite, setInvite] = useState(() => (CLOUD ? null : readInvite(location.hash))), account = useAccount();
  useEffect(() => { if (CLOUD) import('../data/cloud').then(m => m.startCloud(toast), () => setAccount({ kind: 'erro', text: 'Sem internet para abrir pela primeira vez.' })); }, []);
  useEffect(() => { if (account.kind === 'dentro') void refresh(); }, [account.kind]);
  useEffect(() => { if (CLOUD) { if (account.kind === 'dentro' && /^#(convite|dono|equipe)=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); return; } const f = () => { const i = readInvite(location.hash); if (i) setInvite(i); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, [account.kind]);
  const myId = CLOUD ? (account.kind === 'dentro' ? account.uid : null) : meId, me = people.find(p => p.id === myId), current = events.find(e => e.id === open);
  const go = (f: () => void) => transition(() => { f(); scrollTo(0, 0); });
  const openEvent = useCallback((id: string) => go(() => { setOpen(id); }), []);
  const session = useMemo<Session | null>(() => me ? { me, today, openEvent, openDemand: (d: Demand) => setPanel({ kind: 'demand', id: d.id }), review: d => setPanel({ kind: 'review', id: d.id }), newDemand: (eventId, date) => setPanel({ kind: 'new', eventId, date }) } : null, [me, today, openEvent]);
  const close = () => setPanel(null);
  const enter = (id: string) => go(() => { writeMe(id); setMeId(id); if (invite) { setInvite(null); history.replaceState(null, '', location.pathname + location.search); } setTab('cartaz'); setOpen(null); });
  return (
    <>
      <Glow event={session ? current : undefined} place={current ? 'evento' : session ? tab : 'fora'} />
      {CLOUD && !session ? <Gate /> : !session || invite ? <Onboarding key={invite && invite !== 'invalido' ? invite.id : ''} invite={invite} onDone={enter} /> : session.me.role === 'equipe' ? <SessionContext value={session}><CrewApp key={session.me.id} onSwitch={enter} /></SessionContext> : (
        <SessionContext value={session}>
          {current ? <EventPage key={current.id} event={current} onBack={() => go(() => setOpen(null))} onEdit={() => setPanel({ kind: 'event', id: current.id })} />
            : tab === 'cartaz' ? <Home onInvite={() => setPanel({ kind: 'invite' })} onNewEvent={() => setPanel({ kind: 'event' })} onAgenda={() => go(() => { setLook('lista'); setTab('agenda'); })} onProfile={() => go(() => setTab('voce'))} />
            : tab === 'agenda' ? <Agenda start={look} /> : tab === 'escala' ? <Scale key={sheets} /> : tab === 'planilhas' ? <Tables key={sheets} /> : <Profile key={session.me.id} onSwitch={enter} />}
          {!current && <nav className="tabs" aria-label="Seções"><i className="ind" style={{ transform: `translateX(${TABS.findIndex(t => t[0] === tab) * 100}%)` }} />{TABS.map(([id, icon, text]) => <button type="button" key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(() => { setOpen(null); setLook('mes'); setSheets(n => n + 1); setTab(id); })}><Icon name={icon} />{text}</button>)}</nav>}
          {panel?.kind === 'demand' && <DemandSheet id={panel.id} onClose={close} />}
          {panel?.kind === 'review' && <Review first={panel.id} onClose={close} />}
          {panel?.kind === 'new' && <DemandForm eventId={panel.eventId} date={panel.date} onClose={close} />}
          {panel?.kind === 'invite' && <InviteSheet onClose={close} />}
          {panel?.kind === 'event' && <EventForm event={events.find(e => e.id === panel.id)} onClose={close} onSaved={id => { close(); if (!panel.id) go(() => { setTab('cartaz'); setOpen(id); }); }} onRemoved={() => { close(); setOpen(null); }} />}
        </SessionContext>
      )}
      <Toaster />
    </>
  );
}
