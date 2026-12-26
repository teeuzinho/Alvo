import { useState, type FormEvent } from 'react';
import { useSession } from '../app/session';
import { actions, newId, useData } from '../data/store';
import { daysUntil, hour, isIso, relativeDay } from '../domain/dates';
import type { Demand, Kind, Status } from '../domain/types';
import { can, dueDate, flow, isLate, isReady, KIND_LABEL, STATUS_LABEL, upcoming } from '../domain/workflow';
import { driveOn, fileLink } from '../data/drive';
import { eventOf, isSolo, SOLO_KINDS } from '../domain/solo';
import { cleanLink, fits } from '../domain/refs';
import { Danger, Icon, Segmented, Sheet, toast } from '../ui/kit';
import { SendButton } from '../ui/files';
import { Refs } from '../ui/refs';
import { useCrewOn, useExtras } from '../data/account';
import { media, useArts } from '../data/media';
import { ArtsPanel, Talk } from './review';

export function useStatus(d: Demand) {
  const { me } = useSession(), { events, people } = useData(), event = eventOf(d, events);
  const steps = event ? flow(event, people) : [], may = (s: Status) => !!event && can.setStatus(me, event, d, s, people);
  const next = steps[steps.indexOf(d.status) + 1];
  const set = (status: Status, adjust?: string) => { const { adjust: _old, ...rest } = d; if (!actions.saveDemand({ ...rest, status, ...(adjust ? { adjust } : {}) })) toast('Não coube na memória do aparelho'); };
  return { event, steps, may, set, next: next && may(next) ? next : undefined };
}

export function StatusTag({ status, hit }: { status: Status; hit?: boolean }) {
  return <span className={`tagst ${status}${hit ? ' hit' : ''}`}><i />{STATUS_LABEL[status]}</span>;
}

export function DemandRow({ d, i = 0, showEvent = true }: { d: Demand; i?: number; showEvent?: boolean }) {
  const { me, today, openDemand } = useSession(), { event, next, set } = useStatus(d), [hit, setHit] = useState(0);
  if (!event) return null;
  const late = isLate(d, event, today), due = daysUntil(dueDate(d, event), today), viewer = !can.createDemand(me, event), when = `${relativeDay(d.date, today)}, ${hour(d.time)}`;
  // Uma linha só: o aviso entra no lugar da data quando importa mais do que ela.
  const alert = d.adjust && d.status === 'fazendo' ? 'Pediram ajuste' : late ? (daysUntil(d.date, today) < 0 ? 'Passou do dia' : 'Arte atrasada') : !isReady(d) && !viewer && due <= 1 ? (due <= 0 ? 'Entregar hoje' : 'Entregar até amanhã') : '';
  const refs = d.refs?.length ? `, ${d.refs.length} ${d.refs.length === 1 ? 'referência' : 'referências'}` : '', line = (viewer && d.status !== 'postado' ? `Programado para ${when}` : when.charAt(0).toUpperCase() + when.slice(1)) + refs;
  return (
    <div className={`row${showEvent ? '' : ' bare'}${d.status === 'postado' ? ' out' : ''}`} style={{ ['--i' as string]: Math.min(i, 10) }}>
      {showEvent && <img className="mini" src={event.cover} alt={event.name} loading="lazy" decoding="async" />}
      <button type="button" className="main" onClick={() => openDemand(d)}><b>{d.title}</b><small className={alert ? (late ? 'bad' : 'warn') : undefined}>{alert || line}</small></button>
      {next
        ? <button type="button" className="step" aria-label={`${STATUS_LABEL[d.status]}. ${d.title}: mudar para ${STATUS_LABEL[next]}`} onClick={() => { setHit(h => h + 1); set(next); }}><StatusTag key={hit} status={d.status} hit={hit > 0} /></button>
        : <span className="step"><StatusTag status={d.status} /></span>}
    </div>
  );
}

export function ApprovalCard({ d }: { d: Demand }) {
  const { today, review } = useSession(), { event, set } = useStatus(d), arts = useArts(d), [asking, setAsking] = useState(false), [text, setText] = useState('');
  if (!event) return null;
  return (
    <div className="glass ask">{!asking && <button type="button" className="see" onClick={() => review(d)}><img src={arts?.[0]?.image ?? event.cover} alt="" />{arts && arts.length > 1 && <em>{arts.length} telas</em>}<span>{arts?.length ? 'Ver como vai ficar' : 'Abrir em tela cheia'}</span></button>}<h3>{d.title}</h3><p>{event.name}, programado para {relativeDay(d.date, today)} às {hour(d.time)}. {d.link.startsWith('https://') ? <a href={d.link} target="_blank" rel="noopener noreferrer">Ver a arte</a> : arts?.length ? '' : 'Sem link da arte ainda.'}</p>
      {asking
        ? <form onSubmit={e => { e.preventDefault(); if (text.trim()) { set('fazendo', text.trim()); toast('Ajuste enviado'); } }}><label className="f">O que precisa mudar?<textarea autoFocus value={text} maxLength={300} onChange={e => setText(e.target.value)} /></label><div className="two"><button type="button" className="btn" onClick={() => setAsking(false)}>Voltar</button><button className="btn solid" disabled={!text.trim()}>Enviar</button></div></form>
        : <div className="two"><button type="button" className="btn" onClick={() => setAsking(true)}>Pedir ajuste</button><button type="button" className="btn solid" onClick={() => { set('pronto'); toast('Aprovado'); }}>Aprovar</button></div>}
    </div>
  );
}

export function DemandSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { demands } = useData(), d = demands.find(x => x.id === id);
  return d ? <DemandDetail d={d} onClose={onClose} /> : null;
}
function DemandDetail({ d, onClose }: { d: Demand; onClose: () => void }) {
  const { me, today } = useSession(), { people } = useData(), { event, steps, may, set } = useStatus(d), [edit, setEdit] = useState(false), extras = useExtras();
  if (!event) return null;
  const work = can.work(me, event, d), name = (id: string) => people.find(p => p.id === id)?.name ?? 'Saiu da equipe';
  if (edit) return <DemandForm demand={d} onClose={onClose} />;
  return (
    <Sheet title={d.title} onClose={onClose}>
      {d.adjust && d.status === 'fazendo' && <p className="note"><b>Ajuste pedido:</b> {d.adjust}</p>}
      {d.status === 'aprovacao' && can.approve(me, event) ? <ApprovalCard d={d} /> : work
        ? <><p className="lb">Situação</p><div className="chips">{steps.map(s => <button type="button" key={s} aria-pressed={s === d.status} disabled={s !== d.status && !may(s)} style={s !== d.status && !may(s) ? { opacity: .4 } : undefined} onClick={() => s !== d.status && set(s)}>{STATUS_LABEL[s]}</button>)}</div></>
        : <p className="lb">{STATUS_LABEL[d.status]}</p>}
      <div className="glass" style={{ padding: '4px 18px', marginBottom: 14 }}>
        {([['Evento', event.name], [isSolo(d) ? 'Para quando' : 'Vai ao ar', `${relativeDay(d.date, today)} às ${hour(d.time)}`], ...(isSolo(d) ? [] : [['Arte pronta até', relativeDay(dueDate(d, event), today)] as const]), ['Tipo', KIND_LABEL[d.kind]], ['Quem faz', name(d.ownerId)], ['Quem pediu', name(d.askedBy)]] as const).map(([k, v], i) => <div className="who" key={k} style={i ? undefined : { borderTop: 0 }}><small>{k}</small><div style={{ textAlign: 'right' }}>{v}</div></div>)}
      </div>
      {d.material && <a className="btn" style={{ textDecoration: 'none', marginBottom: 16 }} href={d.material} target="_blank" rel="noopener noreferrer"><Icon name="folder" size={20} />Abrir o material no Drive</a>}
      {extras && <ArtsPanel d={d} edit={work} />}
      {d.note && <p style={{ marginBottom: 14, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{d.note}</p>}
      {(d.refs?.length || work || d.askedBy === me.id) ? <><p className="lb">Referências</p><Refs refs={d.refs ?? []} art={d.link} onChange={work || d.askedBy === me.id ? refs => { const { refs: _r, ...rest } = d; if (!actions.saveDemand({ ...rest, ...(refs.length ? { refs } : {}) })) toast('Não coube na memória do aparelho'); } : undefined} /></> : null}
      {driveOn && can.createDemand(me, event) && (work || d.askedBy === me.id) && <div className="stack" style={{ marginBottom: 14 }}><SendButton event={event.id} text="Enviar foto ou vídeo de referência" many onSent={f => { const l = fileLink(f); actions.editDemand(d.id, x => (fits(x.link, [...(x.refs ?? []), l]) ? { ...x, refs: [...(x.refs ?? []), l] } : x)); }} />{work && <SendButton event={event.id} text={d.link ? 'Trocar a arte pronta' : 'Enviar a arte pronta'} solid={!d.link} onSent={f => { actions.editDemand(d.id, x => ({ ...x, link: fileLink(f) })); }} />}</div>}
      {extras && <Talk d={d} />}
      <div className="stack">{d.link.startsWith('https://') && <a className="btn solid" style={{ textDecoration: 'none' }} href={d.link} target="_blank" rel="noopener noreferrer">Abrir a arte</a>}{(work || d.askedBy === me.id) && <button type="button" className="btn" onClick={() => setEdit(true)}>Editar</button>}</div>
    </Sheet>
  );
}

const field = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
export function DemandForm({ demand, eventId, date: day, onClose }: { demand?: Demand; eventId?: string; date?: string; onClose: () => void }) {
  const { me, today } = useSession(), { events, people } = useData(), [kind, setKind] = useState<Kind>(demand?.kind ?? 'arte'), [refs, setRefs] = useState(demand?.refs ?? []);
  const list = (demand ? events : upcoming(events, today)).filter(e => can.createDemand(me, e) || e.id === demand?.eventId), first = eventId ?? list[0]?.id, open = useCrewOn(), [solo, setSolo] = useState(demand ? isSolo(demand) : !first);
  const kinds = (solo ? SOLO_KINDS : Object.keys(KIND_LABEL)) as Kind[], leaders = people.filter(p => p.role === 'acompanha' || p.role === 'aprova');
  const makers = people.filter(p => p.role === 'produz' || p.role === 'pede');
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), title = field(f, 'title'), date = field(f, 'date'); let link = field(f, 'link');
    if (!title || !isIso(date)) return toast('Coloque o que é e o dia');
    if (link) { const ok = cleanLink(link); if (!ok) return toast('Confira o link da arte'); link = ok; }
    const pasted = field(f, 'ref'), extra = pasted ? cleanLink(pasted) : null, all = extra && !refs.includes(extra) ? [...refs, extra] : refs;
    let material = field(f, 'material'); if (material) { const ok = cleanLink(material); if (!ok) return toast('Confira o link do material'); material = ok; }
    const approver = solo ? field(f, 'approver') : '';
    const { offset: _off, refs: _refs, material: _mat, approver: _apr, ...base } = demand ?? { id: newId(), eventId: solo ? '' : field(f, 'event'), status: 'fazer' as Status, askedBy: me.id };
    const next: Demand = { ...base, title, kind, date, time: field(f, 'time') || '19:00', ownerId: field(f, 'owner'), note: field(f, 'note'), link, ...(material ? { material } : {}), ...(approver ? { approver } : {}), ...(all.length ? { refs: all } : {}) };
    if (!approver && solo && next.status === 'aprovacao') next.status = 'fazendo';
    if (demand?.offset !== undefined && demand.date === date) next.offset = demand.offset; // mudou o dia à mão: deixa de seguir o evento
    toast(actions.saveDemand(next) ? (demand ? 'Demanda salva' : 'Demanda criada') : 'Não coube na memória do aparelho'); onClose();
  }
  if (!first && !open) return <Sheet title="Nova demanda" onClose={onClose}><p className="lb">Crie um evento primeiro. As demandas ficam dentro dele.</p></Sheet>;
  return (
    <Sheet title={demand ? 'Editar demanda' : 'Nova demanda'} onClose={onClose}>
      <form onSubmit={submit}>
        {!demand && open && list.length > 0 && <Segmented label="De onde é" value={solo ? 'avulsa' : 'evento'} onChange={v => { setSolo(v === 'avulsa'); if (v === 'avulsa' && kind !== 'video') setKind('arte'); }} options={[{ id: 'evento', text: 'De um evento' }, { id: 'avulsa', text: 'Avulsa' }]} />}
        {!demand && !solo && <label className="f">Evento<select name="event" defaultValue={first}>{list.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>}
        <label className="f">O que precisa?<input name="title" maxLength={80} defaultValue={demand?.title} placeholder="Convite para os visitantes" autoComplete="off" /></label>
        <p className="lb">Tipo</p><div className="chips">{kinds.map(k => <button type="button" key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}</div>
        <div className="two"><label className="f">{solo ? 'Para quando' : 'Dia do post'}<input name="date" type="date" defaultValue={demand?.date ?? day} /></label><label className="f">Hora<input name="time" type="time" defaultValue={demand?.time ?? '19:00'} /></label></div>
        <label className="f">Quem faz<select name="owner" defaultValue={demand?.ownerId ?? makers.find(p => p.role === 'produz')?.id}>{makers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        {solo && <label className="f">Quem aprova<select name="approver" defaultValue={demand?.approver ?? ''}><option value="">Ninguém, pode seguir direto</option>{leaders.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        {open && <label className="f">Link do material no Drive<input name="material" inputMode="url" defaultValue={demand?.material} placeholder="Pasta com fotos, logo ou textos" autoComplete="off" /></label>}
        <p className="lb">Referências</p><Refs refs={refs} art={demand?.link} onChange={setRefs} />
        <label className="f">Mensagem<textarea name="note" maxLength={600} defaultValue={demand?.note} placeholder="Explique a ideia, o texto ou o que não pode faltar" /></label>
        <label className="f">Link da arte pronta<input name="link" inputMode="url" defaultValue={demand?.link} placeholder="Quando estiver pronta" autoComplete="off" /></label>
        <div className="stack"><button className="btn solid">{demand ? 'Salvar' : 'Criar demanda'}</button>{demand && <Danger onConfirm={() => { void media.current.save(demand, []).catch(() => {}).then(() => actions.removeDemand(demand.id)); onClose(); toast('Demanda apagada'); }}>Apagar demanda</Danger>}</div>
      </form>
    </Sheet>
  );
}
