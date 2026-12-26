import { useEffect, useState, type FormEvent } from 'react';
import { useSession } from '../app/session';
import { actions, newId, useData } from '../data/store';
import { countdown, hour, isIso, longDate } from '../domain/dates';
import { buildDemands, custom, moveWithEvent, PATTERNS, usableItems, type Plan } from '../domain/patterns';
import type { Demand, EventItem, Role } from '../domain/types';
import { summarize } from '../domain/summary';
import { can, isStaff, releaseStuck, ROLE_LABEL, roleIn, STAFF } from '../domain/workflow';
import { palette, plainCover, readCover } from '../ui/cover';
import { Avatar, Danger, Icon, Segmented, Sheet, Toggle, toast } from '../ui/kit';
import { driveOn } from '../data/drive';
import { EventFilesPanel } from '../ui/files';
import { Rise } from '../ui/rise';
import { CountUp, StatusBar } from '../ui/motion';
import { DemandGroups } from './agenda';
import { CountdownPicker, CountdownSheet, readMine, saveMine } from './countdown';
import { useExtras } from '../data/account';
import { KitSheet } from './kit';
import { ApprovalCard, DemandRow } from './demands';

function Palette({ event }: { event: EventItem }) {
  const [colors, set] = useState<string[] | null>([]);
  useEffect(() => { let on = true; palette(event.cover).then(c => on && set(c), () => on && set(null)); return () => { on = false; }; }, [event.cover]);
  if (!colors) return null; // o navegador não deixou ler a imagem
  const copy = (c: string) => navigator.clipboard.writeText(c).then(() => toast(`${c} copiado`), () => toast(c));
  return <div className="glass"><div className="colors" style={{ minHeight: 110 }}>{colors.map(c => <button type="button" key={c} style={{ ['--c' as string]: c }} aria-label={`Copiar a cor ${c}`} onClick={() => copy(c)} />)}</div><p>Cores tiradas da capa. Toque para copiar o código.</p></div>;
}

function TeamSheet({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const { me } = useSession(), { people } = useData();
  const setRole = (id: string, role: Role) => { const next = { ...event, roles: { ...event.roles, [id]: role } }; actions.saveEvent(next, ds => releaseStuck(ds, next, people)); };
  return (
    <Sheet title="Equipe" onClose={onClose}>
      {people.filter(isStaff).map(p => <div className="who" key={p.id}><Avatar person={p} /><div><b>{p.name}</b><small>{{ produz: 'Faz as artes', pede: 'Cria demandas', aprova: 'Libera antes de postar', acompanha: 'Vê a programação', equipe: '' }[roleIn(p, event)]}</small></div>
        {can.editEvent(me) ? <select aria-label={`Função de ${p.name} neste evento`} value={roleIn(p, event)} onChange={e => setRole(p.id, e.target.value as Role)}>{STAFF.map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select> : <small>{ROLE_LABEL[roleIn(p, event)]}</small>}</div>)}
      <p className="none">{can.editEvent(me) ? 'A função vale só neste evento. Se alguém aprova, nada fica pronto sem o sim dessa pessoa.' : 'Só quem administra muda as funções.'}</p>
    </Sheet>
  );
}

function Overview({ event, onAll, onTeam }: { event: EventItem; onAll: () => void; onTeam: () => void }) {
  const { me, today, newDemand } = useSession(), { demands, people } = useData(), s = summarize(event, demands, me, today), approving = s.next?.status === 'aprovacao' && can.approve(me, event);
  return (
    <section className="over" aria-label="Resumo do evento">
      <div className="lead"><strong><CountUp value={s.pending} /><span className="sr">{s.pending}</span></strong><p>{s.pending === 1 ? 'demanda pendente' : 'demandas pendentes'}<br /><span>{countdown(event.date, today)}</span></p></div>
      {s.total > 0 && <StatusBar counts={s.counts} total={s.total} />}
      <p className={s.late && can.createDemand(me, event) ? 'say bad' : 'say'}>{s.message}</p>
      {s.next && <div className="nextup"><h2>{approving ? 'Para aprovar' : 'A seguir'}</h2>{approving ? <ApprovalCard d={s.next} /> : <DemandRow key={s.next.id} d={s.next} showEvent={false} />}</div>}
      <div className="stack">
        {s.total > 0 && <button type="button" className="btn" onClick={onAll}>Ver todas as demandas</button>}
        {can.createDemand(me, event) && <button type="button" className="btn solid" onClick={() => newDemand(event.id)}><Icon name="plus" />Nova demanda</button>}
      </div>
      <button type="button" className="crew" onClick={onTeam}><span className="avas" aria-hidden="true">{people.filter(isStaff).map(p => <Avatar key={p.id} person={p} small />)}</span><span>Equipe</span><Icon name="next" size={18} /></button>
    </section>
  );
}

/** Os links do Drive que vieram nas demandas, juntos num lugar só. */
function Materials({ list }: { list: Demand[] }) {
  const all = list.filter(d => d.material);
  return <section><div className="sec"><h2>Materiais</h2></div>{all.map(d => <a className="who" style={{ color: '#fff', textDecoration: 'none' }} key={d.id} href={d.material} target="_blank" rel="noopener noreferrer"><Icon name="folder" /><div><b>{d.title}</b><small>Abrir no Drive</small></div><Icon name="next" size={18} /></a>)}{!all.length && <p className="none">Os links do Drive colocados nas demandas aparecem aqui.</p>}</section>;
}

export function EventPage({ event, onBack, onEdit }: { event: EventItem; onBack: () => void; onEdit: () => void }) {
  const { me, newDemand } = useSession(), { demands } = useData(), [tab, setTab] = useState<'resumo' | 'demandas' | 'arquivos'>('resumo'), [team, setTeam] = useState(false), [count, setCount] = useState(false), [kit, setKit] = useState(false), extras = useExtras();
  const list = demands.filter(d => d.eventId === event.id);
  return (
    <main className="page">
      <div className="bar"><button type="button" className="back" onClick={onBack}><Icon name="prev" size={20} />Voltar</button><span />{can.editEvent(me) && <button type="button" className="round" aria-label="Editar evento" onClick={onEdit}><Icon name="dots" /></button>}</div>
      <div className="cover still"><img src={event.cover} alt={`Cartaz: ${event.name}`} style={{ viewTransitionName: 'cover' }} /><span className="hd2"><span>{longDate(event.date)}, {hour(event.time)}</span></span><Rise text={event.name} max={14.5} /></div>
      <Segmented label="Partes do evento" value={tab} onChange={setTab} options={[{ id: 'resumo', text: 'Resumo' }, { id: 'demandas', text: 'Demandas' }, { id: 'arquivos', text: 'Arquivos' }]} />
      <div className="tabin" key={tab}>
        {tab === 'resumo' && <Overview event={event} onAll={() => setTab('demandas')} onTeam={() => setTeam(true)} />}
        {tab === 'demandas' && <>{(me.admin || roleIn(me, event) === 'produz') && <button type="button" className="btn" onClick={() => setCount(true)}>Personalizar a contagem</button>}{extras && can.createDemand(me, event) && <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => setKit(true)}>Pacote de comunicação</button>}{list.length ? <DemandGroups list={list} showEvent={false} /> : <p className="none">Nenhuma demanda neste evento ainda.</p>}{can.createDemand(me, event) && <button type="button" className="btn solid" style={{ marginTop: 22 }} onClick={() => newDemand(event.id)}><Icon name="plus" />Nova demanda</button>}</>}
        {tab === 'arquivos' && <>{driveOn && <EventFilesPanel event={event.id} canSend={can.createDemand(me, event)} />}{driveOn && <div style={{ height: 18 }} />}<Palette event={event} />{!driveOn && <Materials list={list} />}</>}
      </div>
      {count && <CountdownSheet event={event} onClose={() => setCount(false)} />}
      {kit && <KitSheet event={event} onClose={() => setKit(false)} />}
      {team && <TeamSheet event={event} onClose={() => setTeam(false)} />}
    </main>
  );
}

const field = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
export function EventForm({ event, onClose, onSaved, onRemoved }: { event?: EventItem; onClose: () => void; onSaved: (id: string) => void; onRemoved: () => void }) {
  const { me, today } = useSession(), { people } = useData(), leaders = people.filter(p => p.role === 'acompanha');
  const [art, setArt] = useState(event ? { cover: event.cover, soft: event.soft } : null), [busy, setBusy] = useState(false), [date, setDate] = useState(event?.date ?? ''), [plan, setPlan] = useState<Plan>({ days: PATTERNS[0]!.items.map(i => i.offset), titles: {}, time: '19:00' }), [mine] = useState(readMine), [open, setOpen] = useState(false), [roles, setRoles] = useState<EventItem['roles']>(event?.roles ?? {});
  const pattern = custom(plan), key = (d: number[]) => [...d].sort((a, b) => b - a).join(), presets = [...(mine ? [{ id: 'minha', name: 'Minha contagem', plan: mine }] : []), ...PATTERNS.map(p => ({ id: p.id, name: p.name, plan: { days: p.items.map(i => i.offset), titles: {}, time: plan.time } })), { id: 'nada', name: 'Sem posts', plan: { days: [], titles: {}, time: plan.time } }], items = isIso(date) ? usableItems(pattern, date, today) : pattern.items;
  async function pick(file?: File) { if (!file) return; setBusy(true); try { setArt(await readCover(file)); } catch { toast('Não consegui abrir essa foto'); } finally { setBusy(false); } }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), name = field(f, 'name');
    if (!name || !isIso(date)) return toast('Coloque o nome e o dia');
    const next: EventItem = { id: event?.id ?? newId(), name, date, time: field(f, 'time') || '19:00', place: field(f, 'place'), ...(art ?? plainCover()), lead: Number(field(f, 'lead')), roles };
    const ok = actions.saveEvent(next, ds => releaseStuck(event ? (event.date === date ? ds : moveWithEvent(ds, next.id, date)) : [...ds, ...buildDemands(next, pattern, today, { ownerId: me.id, askedBy: me.id }, plan.time, newId)], next, people));
    if (!event && plan.days.length && (Object.keys(plan.titles).length || !PATTERNS.some(p => key(p.items.map(i => i.offset)) === key(plan.days)))) saveMine(plan);
    toast(ok ? (event ? 'Evento salvo' : 'Evento em cartaz') : 'A capa não coube na memória do aparelho'); onSaved(next.id);
  }
  return (
    <Sheet title={event ? 'Editar evento' : 'Novo evento'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className={art ? 'drop has' : 'drop'}>{art && <img src={art.cover} alt="Capa escolhida" />}<span><Icon name="photo" size={art ? 18 : 30} />{busy ? 'Abrindo…' : art ? 'Trocar capa' : 'Escolher capa'}</span><input type="file" accept="image/*" aria-label="Capa do evento" onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></div>
        <label className="f">Nome do evento<input name="name" maxLength={40} defaultValue={event?.name} placeholder="Congresso de jovens" autoComplete="off" /></label>
        <div className="two"><label className="f">Dia<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><label className="f">Hora<input name="time" type="time" defaultValue={event?.time ?? '19:00'} /></label></div>
        <div className="two"><label className="f">Local<input name="place" maxLength={40} defaultValue={event?.place} placeholder="Templo" autoComplete="off" /></label><label className="f">Arte pronta antes<select name="lead" defaultValue={event?.lead ?? 2}>{[0, 1, 2, 3, 5, 7].map(n => <option key={n} value={n}>{n === 0 ? 'No dia' : n === 1 ? '1 dia' : `${n} dias`}</option>)}</select></label></div>
        {!event && <><p className="lb">Contagem regressiva</p><div className="chips">{presets.map(p => <button type="button" key={p.id} aria-pressed={key(p.plan.days) === key(plan.days) && JSON.stringify(p.plan.titles) === JSON.stringify(plan.titles)} onClick={() => setPlan(p.plan)}>{p.name}</button>)}</div><p className="lb" style={{ marginBottom: 14 }}>{items.length ? `${items.length} posts: ${items.map(i => i.title.replace(/^Faltam (\d+) dias$/, '$1')).join(', ')}` : pattern.items.length ? 'As datas desse padrão já passaram.' : 'Você cria as demandas depois.'}</p>{open && <CountdownPicker plan={plan} onChange={setPlan} date={date} />}<button type="button" className="btn" style={{ marginBottom: 20 }} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Fechar personalização' : 'Personalizar a contagem'}</button></>}
        {leaders.length > 0 && <div style={{ marginBottom: 12 }}><p className="lb">Aprovação neste evento</p>{leaders.map(p => <Toggle key={p.id} on={(roles[p.id] ?? p.role) === 'aprova'} onChange={v => setRoles(r => { const { [p.id]: _x, ...rest } = r; return v ? { ...rest, [p.id]: 'aprova' } : rest; })}>{p.name} aprova</Toggle>)}</div>}
        <div className="stack"><button className="btn solid" disabled={busy}>{event ? 'Salvar' : 'Colocar em cartaz'}</button>{event && <Danger onConfirm={() => { actions.removeEvent(event.id); onRemoved(); toast('Evento apagado'); }}>Apagar evento e demandas</Danger>}</div>
      </form>
    </Sheet>
  );
}
