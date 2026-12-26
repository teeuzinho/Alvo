import { useState, type FormEvent } from 'react';
import { useSession } from '../app/session';
import { useCrewOn } from '../data/account';
import { CLOUD } from '../data/mode';
import { actions, newId, useData } from '../data/store';
import { BRAND } from '../domain/brand';
import { dayMonth, hour, relativeDay } from '../domain/dates';
import { groupLink, inviteCode } from '../domain/invite';
import { allTasks, blankShift, coming, duties, message, passEnd, previous, todoFor } from '../domain/scale';
import type { CrewPerson, EventItem, Shift, Slot } from '../domain/types';
import { isMaker, isStaff, upcoming } from '../domain/workflow';
import { Avatar, Danger, Icon, Segmented, Sheet, toast } from '../ui/kit';
import { Rise } from '../ui/rise';
import { DutyCard } from './crew';

const home = () => (CLOUD ? location.href.split(/[?#]/)[0]! : BRAND.url);
const share = async (text: string, done: string) => { const copy = async () => { try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Não consegui copiar'); } }; if (!navigator.share) return copy(); try { await navigator.share({ text }); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(); } };

export function Scale() {
  const { me, today } = useSession(), { events, shifts, crew } = useData(), on = useCrewOn(), [part, setPart] = useState<'eventos' | 'equipe' | 'minha'>('eventos'), [open, setOpen] = useState(''), event = events.find(e => e.id === open), list = upcoming(events, today), mine = coming(duties(me.id, crew, shifts, events), today), serves = crew.some(c => c.uid === me.id);
  if (!on) return <main className="page"><Rise text="Escala" /><p className="note">{me.admin ? 'Para montar a equipe e as escalas, falta publicar as regras novas no Firebase.' : 'A escala chega em breve.'}</p></main>;
  if (event) return <Editor key={event.id} event={event} onBack={() => setOpen('')} />;
  return (
    <main className="page"><Rise text="Escala" />
      <Segmented label="Partes da escala" value={part} onChange={setPart} options={[{ id: 'eventos', text: 'Eventos' }, { id: 'equipe', text: 'Equipe' }, ...(serves ? [{ id: 'minha' as const, text: 'Minha' }] : [])]} />
      <div className="tabin" key={part}>
        {part === 'eventos' && <>{list.map(e => { const s = shifts.find(x => x.id === e.id), full = s?.slots.filter(x => x.who).length ?? 0; return <button type="button" className="sc" key={e.id} onClick={() => { setOpen(e.id); scrollTo(0, 0); }}><img src={e.cover} alt="" loading="lazy" /><span><b>{e.name}</b><small>{relativeDay(e.date, today)}, {hour(e.time)}{s?.slots.length ? `, ${full} de ${s.slots.length} funções` : ''}</small></span><span className={s?.ready ? 'flag ok' : s?.slots.length ? 'flag' : 'flag no'}>{s?.ready ? 'Definida' : s?.slots.length ? 'Rascunho' : isMaker(me) ? 'Montar' : 'Sem escala'}</span></button>; })}{!list.length && <p className="none">Crie um evento no Início. A escala fica dentro dele.</p>}</>}
        {part === 'equipe' && <Crew />}
        {part === 'minha' && (mine.length ? mine.map(d => <DutyCard key={d.event.id} d={d} />) : <p className="none">Você não está em nenhuma escala definida.</p>)}
      </div>
    </main>);
}

function Editor({ event, onBack }: { event: EventItem; onBack: () => void }) {
  const { me } = useSession(), { shifts, crew, events } = useData(), can = isMaker(me), saved = shifts.find(s => s.id === event.id), s = saved ?? blankShift(event.id), [add, setAdd] = useState(false), last = previous(event, shifts, events), holes = s.slots.filter(x => !x.who).length;
  const save = (part: Partial<Shift>) => actions.saveShift({ ...s, ...part }), slot = (id: string, part: Partial<Slot>) => save({ slots: s.slots.map(x => (x.id === id ? { ...x, ...part } : x)) });
  const name = (id: string) => crew.find(c => c.id === id)?.name ?? 'Sem ninguém', twice = [...new Set(s.slots.filter((x, i) => x.who && s.slots.findIndex(y => y.who === x.who) !== i).map(x => name(x.who)))];
  return (
    <main className="page"><div className="bar"><button type="button" className="back" onClick={onBack}><Icon name="prev" size={20} />Voltar</button><span /><span className={s.ready ? 'flag ok' : 'flag'} style={{ flex: 'none' }}>{s.ready ? 'Definida' : 'Rascunho'}</span></div>
      <Rise text={event.name} max={14.5} /><p className="lb" style={{ margin: '-8px 0 18px' }}>{dayMonth(event.date)}, {hour(event.time)}{event.place && `, ${event.place}`}</p>
      {can ? <>
        <div className="two"><label className="f">Chegar às<input type="time" value={s.call} onChange={e => save({ call: e.target.value })} /></label><label className="f">Recado para todos<input key={s.note} defaultValue={s.note} maxLength={300} placeholder="Camiseta preta" onBlur={e => e.target.value !== s.note && save({ note: e.target.value.trim() })} autoComplete="off" /></label></div>
        {s.slots.map(x => { const fit = crew.filter(c => c.tasks.includes(x.task)), rest = crew.filter(c => !c.tasks.includes(x.task)); return <section className="glass slot" key={x.id} aria-label={x.task}><header><h2>{x.task}</h2><button type="button" className="round" aria-label={`Tirar ${x.task}`} onClick={() => save({ slots: s.slots.filter(y => y.id !== x.id) })}><Icon name="x" size={19} /></button></header>
          <label className="f">Quem<select value={crew.some(c => c.id === x.who) ? x.who : ''} onChange={e => slot(x.id, { who: e.target.value })}><option value="">Escolher</option>{fit.length > 0 && <optgroup label={`Faz ${x.task}`}>{fit.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}{rest.length > 0 && <optgroup label="Resto da equipe">{rest.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}</select></label>
          <label className="f">O que tem que fazer<textarea key={x.todo} defaultValue={x.todo} maxLength={300} onBlur={e => e.target.value.trim() !== x.todo && slot(x.id, { todo: e.target.value.trim() })} /></label></section>; })}
        {!crew.length && <p className="note">Registre a equipe primeiro, na parte Equipe. Depois é só escolher os nomes aqui.</p>}
        {twice.length > 0 && <p className="note">{twice.join(', ')} está em mais de uma função.</p>}
        <div className="stack"><button type="button" className={s.slots.length ? 'btn' : 'btn solid'} onClick={() => setAdd(true)}><Icon name="plus" />Adicionar funções</button>
          {!s.slots.length && last && <button type="button" className="btn" onClick={() => save({ call: last.s.call, slots: last.s.slots.map(x => ({ ...x, id: newId() })) })}>Repetir a escala de {last.e.name}</button>}
          {s.slots.length > 0 && !s.ready && <button type="button" className="btn solid" onClick={() => { save({ ready: true }); toast('Escala definida'); }}>Definir escala</button>}
          {s.ready && <button type="button" className="btn solid" onClick={() => void share(message(event, home()), 'Mensagem copiada')}><Icon name="send" size={19} />Avisar no grupo</button>}
          {s.ready && <button type="button" className="btn" onClick={() => save({ ready: false })}>Voltar para rascunho</button>}</div>
        <p className="lb" style={{ textAlign: 'center', marginTop: 14 }}>{s.ready ? 'A equipe já vê esta escala. O que você mudar aparece na hora.' : holes ? `${holes === 1 ? 'Uma função ainda está' : `${holes} funções ainda estão`} sem ninguém. A equipe só vê depois de definir.` : s.slots.length ? 'A equipe só vê depois de definir.' : ''}</p>
        {add && <AddTasks shift={s} onClose={() => setAdd(false)} onAdd={slots => { save({ slots: [...s.slots, ...slots] }); setAdd(false); }} />}</>
        : s.slots.length ? <><p>{s.call && `Chegar às ${hour(s.call)}. `}{s.note}</p><div className="with">{s.slots.map(x => <div key={x.id}><b>{x.task}</b><span>{name(x.who)}</span></div>)}</div></> : <p className="none">Escala ainda não montada.</p>}
    </main>);
}

function TaskChips({ value, options, onChange }: { value: string[]; options: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(''), add = () => { const t = text.trim(); if (!t) return; const same = options.find(o => o.toLowerCase() === t.toLowerCase()) ?? t; if (!value.includes(same)) onChange([...value, same]); setText(''); };
  return <><div className="chips wrap">{[...new Set([...options, ...value])].map(t => <button type="button" key={t} aria-pressed={value.includes(t)} onClick={() => onChange(value.includes(t) ? value.filter(x => x !== t) : [...value, t])}>{t}</button>)}</div>
    <div className="paste" style={{ marginBottom: 16 }}><input aria-label="Outra função" value={text} maxLength={30} placeholder="Outra função" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} autoComplete="off" /><button type="button" className="round solid" aria-label="Adicionar função" disabled={!text.trim()} onClick={add}><Icon name="plus" size={20} /></button></div></>;
}
function AddTasks({ shift, onAdd, onClose }: { shift: Shift; onAdd: (s: Slot[]) => void; onClose: () => void }) {
  const { crew, shifts, events } = useData(), [picked, setPicked] = useState<string[]>([]), room = 40 - shift.slots.length;
  return <Sheet title="Adicionar funções" onClose={onClose}><p className="lb">Precisa de dois na mesma função? Adicione de novo depois.</p><TaskChips value={picked} options={allTasks(crew, shifts)} onChange={setPicked} /><button type="button" className="btn solid" disabled={!picked.length} onClick={() => onAdd(picked.slice(0, room).map(task => ({ id: newId(), task, who: '', todo: todoFor(task, shifts, events) })))}>{picked.length ? `Adicionar ${picked.length}` : 'Escolha as funções'}</button></Sheet>;
}

function Crew() {
  const { me } = useSession(), { crew } = useData(), can = isMaker(me), [edit, setEdit] = useState<string | null>(null), [link, setLink] = useState(false);
  return <>{can && <div className="stack" style={{ marginBottom: 20 }}><button type="button" className="btn solid" onClick={() => setEdit('')}><Icon name="plus" />Registrar pessoa</button>{me.admin && <button type="button" className="btn" onClick={() => setLink(true)}>Convite da equipe</button>}</div>}
    {crew.map(c => { const row = <><Avatar person={{ id: c.uid || c.id, name: c.name, role: 'equipe', admin: false, notify: false }} /><div><b>{c.name}</b><small>{c.tasks.join(', ') || 'Sem função marcada'}</small></div><small>{c.uid ? 'No app' : 'Não entrou'}</small></>; return can ? <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={c.id} onClick={() => setEdit(c.id)}>{row}</button> : <div className="who" key={c.id}>{row}</div>; })}
    {!crew.length && <p className="none">Ninguém registrado ainda. Coloque o nome e as funções de cada pessoa.</p>}
    {edit !== null && <CrewSheet c={crew.find(c => c.id === edit)} onClose={() => setEdit(null)} />}{link && <PassSheet onClose={() => setLink(false)} />}</>;
}
function CrewSheet({ c, onClose }: { c?: CrewPerson; onClose: () => void }) {
  const { me } = useSession(), { crew, shifts, people } = useData(), [name, setName] = useState(c?.name ?? ''), [tasks, setTasks] = useState(c?.tasks ?? []), [uid, setUid] = useState(c?.uid ?? ''), account = people.find(p => p.id === c?.uid), free = people.filter(p => p.id === uid || isStaff(p) || !crew.some(x => x.uid === p.id));
  const save = (e: FormEvent) => { e.preventDefault(); const n = name.trim(); if (!n) return; actions.saveCrew({ id: c?.id ?? newId(), name: n, tasks: tasks.slice(0, 12), uid }); toast(c ? 'Salvo' : `${n} está na equipe`); onClose(); };
  return <Sheet title={c ? c.name : 'Registrar pessoa'} onClose={onClose}><form onSubmit={save}><label className="f">Nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label><p className="lb">O que essa pessoa faz</p><TaskChips value={tasks} options={allTasks(crew, shifts)} onChange={setTasks} />
    <label className="f">Conta no aplicativo<select value={uid} onChange={e => setUid(e.target.value)}><option value="">Ainda não entrou</option>{free.map(p => <option key={p.id} value={p.id}>{p.name}{isStaff(p) ? ' (organização)' : ''}</option>)}</select></label>
    <div className="stack"><button className="btn solid" disabled={!name.trim()}>Salvar</button>{c && <Danger onConfirm={() => { actions.removeCrew(c.id); if (me.admin && account && !isStaff(account)) actions.removePerson(account.id, me.id); toast(`${c.name} saiu da equipe`); onClose(); }}>Tirar da equipe</Danger>}</div></form></Sheet>;
}
function PassSheet({ onClose }: { onClose: () => void }) {
  const { today } = useSession(), { passes } = useData(), p = passes[0], url = p ? groupLink(p.id, home()) : '', make = () => actions.setPass({ id: inviteCode(), expires: passEnd(today) });
  if (!p) return <Sheet title="Convite da equipe" onClose={onClose}><p className="lb">Um link só para o grupo da mídia. Quem entra por ele vê a própria escala e a agenda do ano, e mais nada.</p><button type="button" className="btn solid" onClick={make}>Criar o link</button></Sheet>;
  return <Sheet title="Convite da equipe" onClose={onClose}><p className="lb">Mande no grupo da mídia. Vale para todos até {dayMonth(p.expires)}. Quem entra vê a própria escala e a agenda do ano, e mais nada.</p><p className="code">{url}</p><div className="stack"><button type="button" className="btn solid" onClick={() => void share(`Equipe de mídia do ${BRAND.team}: entrem no ${BRAND.name} para ver a escala. ${url}`, 'Convite copiado')}>Mandar no grupo</button><button type="button" className="btn" onClick={() => void navigator.clipboard.writeText(url).then(() => toast('Link copiado'), () => toast('Toque e segure no link para copiar'))}>Copiar link</button><button type="button" className="btn" onClick={() => { make(); toast('O link antigo parou de valer'); }}>Trocar o link</button><Danger onConfirm={() => { actions.setPass(null); toast('Link desligado'); onClose(); }}>Desligar o link</Danger></div></Sheet>;
}
