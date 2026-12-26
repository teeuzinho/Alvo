import { useState, type FormEvent } from 'react';
import { useSession } from '../app/session';
import { useCrewOn, useJoinOn } from '../data/account';
import { CLOUD } from '../data/mode';
import { actions, newId, useData } from '../data/store';
import { BRAND } from '../domain/brand';
import { dayMonth, hour, relativeDay } from '../domain/dates';
import { notifies } from '../domain/invite';
import { answerOf, blankShift, coming, duties, JOBS, message, previous, TASKS } from '../domain/scale';
import type { CrewPerson, EventItem, JoinRequest, Role, Shift, Slot } from '../domain/types';
import { isMaker, isStaff, STAFF, upcoming } from '../domain/workflow';
import { Avatar, Danger, Icon, Segmented, Sheet, toast, Toggle } from '../ui/kit';
import { Rise } from '../ui/rise';
import { WHAT } from './invite';
import { DutyCard } from './crew';

const home = () => (CLOUD ? location.href.split(/[?#]/)[0]! : BRAND.url);
const share = async (text: string, done: string) => { const copy = async () => { try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Não consegui copiar'); } }; if (!navigator.share) return copy(); try { await navigator.share({ text }); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(); } };

export function Scale() {
  const { me, today } = useSession(), { events, shifts, crew, answers } = useData(), on = useCrewOn(), [part, setPart] = useState<'eventos' | 'equipe' | 'minha'>('eventos'), [open, setOpen] = useState(''), event = events.find(e => e.id === open), list = upcoming(events, today), mine = coming(duties(me.id, crew, shifts, events), today), serves = crew.some(c => c.uid === me.id);
  if (!on) return <main className="page"><Rise text="Escala" /><p className="note">{me.admin ? 'Para montar o time e as escalas, falta publicar as regras novas no Firebase.' : 'A escala chega em breve.'}</p></main>;
  if (event) return <Editor key={event.id} event={event} onBack={() => setOpen('')} />;
  return (
    <main className="page"><Rise text="Escala" />
      <Segmented label="Partes da escala" value={part} onChange={setPart} options={[{ id: 'eventos', text: 'Eventos' }, { id: 'equipe', text: 'Time' }, ...(serves ? [{ id: 'minha' as const, text: 'Minha' }] : [])]} />
      <div className="tabin" key={part}>
        {part === 'eventos' && <>{list.map(e => { const s = shifts.find(x => x.id === e.id), full = s?.slots.filter(x => x.who).length ?? 0, out = new Set(s?.slots.filter(x => answerOf(e, crew.find(c => c.id === x.who)?.uid ?? '', answers)?.ok === false).map(x => x.who)).size; return <button type="button" className="sc" key={e.id} onClick={() => { setOpen(e.id); scrollTo(0, 0); }}><img src={e.cover} alt="" loading="lazy" /><span><b>{e.name}</b><small>{relativeDay(e.date, today)}, {hour(e.time)}</small>{s?.slots.length ? <small className={out ? 'warn' : undefined}>{out ? `${out} ${out === 1 ? 'pessoa não pode' : 'pessoas não podem'}` : `${full} de ${s.slots.length} vagas com gente`}</small> : null}</span><span className={s?.ready && s.slots.length ? 'flag ok' : s?.slots.length ? 'flag' : 'flag no'}>{s?.ready && s.slots.length ? 'Definida' : s?.slots.length ? 'Rascunho' : isMaker(me) ? 'Montar' : 'Sem escala'}</span></button>; })}{!list.length && <p className="none">Crie um evento no Início. A escala fica dentro dele.</p>}</>}
        {part === 'equipe' && <Crew />}
        {part === 'minha' && (mine.length ? mine.map(d => <DutyCard key={d.event.id} d={d} />) : <p className="none">Você não está em nenhuma escala definida.</p>)}
      </div>
    </main>);
}

function Editor({ event, onBack }: { event: EventItem; onBack: () => void }) {
  const { me } = useSession(), { shifts, crew, events, answers } = useData(), on = useJoinOn(), can = isMaker(me), saved = shifts.find(s => s.id === event.id), s = saved ?? blankShift(event.id), live = s.ready && s.slots.length > 0, late = !!s.call && s.call > event.time, last = previous(event, shifts, events), holes = s.slots.filter(x => !x.who).length;
  const save = (part: Partial<Shift>) => actions.saveShift({ ...s, ready: live, ...part, ...(part.slots && !part.slots.length ? { ready: false } : {}) }), slot = (id: string, part: Partial<Slot>) => save({ slots: s.slots.map(x => (x.id === id ? { ...x, ...part } : x)) });
  const name = (id: string) => crew.find(c => c.id === id)?.name ?? 'Sem ninguém', twice = [...new Set(s.slots.filter((x, i) => x.who && s.slots.findIndex(y => y.who === x.who) !== i).map(x => name(x.who)))];
  return (
    <main className="page"><div className="bar"><button type="button" className="back" onClick={onBack}><Icon name="prev" size={20} />Voltar</button><span /><span className={live ? 'flag ok' : 'flag'} style={{ flex: 'none' }}>{live ? 'Definida' : 'Rascunho'}</span></div>
      <Rise text={event.name} max={14.5} /><p className="lb" style={{ margin: '-8px 0 18px' }}>{dayMonth(event.date)}, {hour(event.time)}{event.place && `, ${event.place}`}</p>
      {can ? <>
        <div className="two"><label className="f">Chegar às<input type="time" value={s.call} onChange={e => save({ call: e.target.value })} /></label><label className="f">Recado para todos<input key={s.note} defaultValue={s.note} maxLength={300} placeholder="Camiseta preta" onBlur={e => e.target.value !== s.note && save({ note: e.target.value.trim() })} autoComplete="off" /></label></div>
        {late && <p className="note">O evento começa às {hour(event.time)}, e a chegada está depois, às {hour(s.call)}. Confira o horário.</p>}
        {s.slots.map(x => { const fit = crew.filter(c => c.tasks.includes(x.task)), rest = crew.filter(c => !c.tasks.includes(x.task)), who = crew.find(c => c.id === x.who), said = who && answerOf(event, who.uid, answers), jobs = x.jobs ?? []; return <section className="glass slot" key={x.id}><header><h2>{x.task}</h2><button type="button" className="round" aria-label={`Tirar vaga de ${x.task}`} onClick={() => save({ slots: s.slots.filter(y => y.id !== x.id) })}><Icon name="x" size={19} /></button></header>
          <label className="f">Quem<select value={who ? x.who : ''} onChange={e => slot(x.id, { who: e.target.value })}><option value="">Escolher</option>{fit.length > 0 && <optgroup label={x.task}>{fit.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}{rest.length > 0 && <optgroup label="Resto do time">{rest.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}</select></label>
          {on && who && live && <p className={`said1${said ? (said.ok ? ' ok' : ' no') : ''}`}>{!who.uid ? `${who.name} ainda não tem cadastro no app` : !said ? 'Ainda não respondeu' : said.ok ? 'Confirmou presença' : `Não pode${said.why ? `: ${said.why}` : ''}`}</p>}
          <p className="lb">Fica responsável por</p><div className="chips wrap" role="group" aria-label={`Responsável por, ${x.task}`}>{JOBS.map(j => <button type="button" key={j} aria-pressed={jobs.includes(j)} onClick={() => slot(x.id, { jobs: JOBS.filter(k => (k === j ? !jobs.includes(j) : jobs.includes(k))) })}>{j}</button>)}</div>
          <label className="f">Detalhe, se precisar<input key={x.todo} defaultValue={x.todo} maxLength={300} placeholder="Focar na chegada da galera" onBlur={e => e.target.value.trim() !== x.todo && slot(x.id, { todo: e.target.value.trim() })} autoComplete="off" /></label></section>; })}
        {!crew.length && <p className="note">Ninguém no time ainda. Mande o cadastro no grupo, na parte Time, e aprove quem chegar.</p>}
        {twice.length > 0 && <p className="note">{twice.join(', ')} está em mais de uma vaga.</p>}
        <div className="two" style={{ marginBottom: 10 }}>{TASKS.map(t => <button type="button" className="btn" key={t} disabled={s.slots.length >= 40} onClick={() => save({ slots: [...s.slots, { id: newId(), task: t, who: '', todo: '', jobs: [] }] })}><Icon name="plus" size={19} />{t}</button>)}</div>
        <div className="stack">
          {!s.slots.length && last && <button type="button" className="btn" onClick={() => save({ call: last.s.call, slots: last.s.slots.map(x => ({ ...x, id: newId() })) })}>Repetir a escala de {last.e.name}</button>}
          {s.slots.length > 0 && !live && <button type="button" className="btn solid" onClick={() => { save({ ready: true }); toast('Escala definida'); }}>Definir escala</button>}
          {live && <button type="button" className="btn solid" onClick={() => void share(message(event, home()), 'Mensagem copiada')}><Icon name="send" size={19} />Avisar no grupo</button>}
          {live && <button type="button" className="btn" onClick={() => save({ ready: false })}>Voltar para rascunho</button>}</div>
        <p className="lb" style={{ textAlign: 'center', marginTop: 14 }}>{live ? 'O time já vê esta escala. O que você mudar aparece na hora.' : holes ? `${holes === 1 ? 'Uma vaga ainda está' : `${holes} vagas ainda estão`} sem ninguém. O time só vê depois de definir.` : s.slots.length ? 'O time só vê depois de definir.' : 'Escolha Mídia ou Fotografia para abrir uma vaga.'}</p>
        </>
        : s.slots.length ? <><p>{s.call && `Chegar às ${hour(s.call)}. `}{s.note}</p><div className="with">{s.slots.map(x => <div key={x.id}><b>{x.task}{x.jobs?.length ? <small>{x.jobs.join(', ')}</small> : null}</b><span>{name(x.who)}</span></div>)}</div></> : <p className="none">Escala ainda não montada.</p>}
    </main>);
}

const Areas = ({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) => <><p className="lb">Função</p><div className="two" style={{ marginBottom: 16 }}>{TASKS.map(t => <button type="button" className={value.includes(t) ? 'btn solid' : 'btn'} key={t} aria-pressed={value.includes(t)} onClick={() => onChange(TASKS.filter(x => (x === t ? !value.includes(t) : value.includes(x))))}>{t}</button>)}</div></>;

function Crew() {
  const { me } = useSession(), { crew } = useData(), can = isMaker(me), on = useJoinOn(), [edit, setEdit] = useState<string | null>(null), [link, setLink] = useState(false);
  return <>{me.admin && on && <Requests />}{can && <div className="stack" style={{ marginBottom: 20 }}>{me.admin && on && <button type="button" className="btn solid" onClick={() => setLink(true)}><Icon name="send" size={19} />Chamar para o time</button>}<button type="button" className="btn" onClick={() => setEdit('')}>Adicionar sem cadastro</button></div>}
    {me.admin && on === false && <p className="note">Para abrir o cadastro do time, falta publicar as regras novas no Firebase.</p>}
    {crew.map(c => { const row = <><Avatar person={{ id: c.uid || c.id, name: c.name, role: 'equipe', admin: false, notify: false }} /><div><b>{c.name}</b><small>{c.tasks.filter(t => TASKS.includes(t)).join(' e ') || 'Escolher a função'}</small></div><small>{c.uid ? '' : 'Sem cadastro'}</small></>; return can ? <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={c.id} onClick={() => setEdit(c.id)}>{row}<Icon name="next" size={18} /></button> : <div className="who" key={c.id}>{row}</div>; })}
    {!crew.length && <p className="none">Ninguém no time ainda. Mande o link no grupo e aprove quem se cadastrar.</p>}
    {edit !== null && <CrewSheet c={crew.find(c => c.id === edit)} onClose={() => setEdit(null)} />}{link && <EntrySheet onClose={() => setLink(false)} />}</>;
}
/** Cadastros esperando o sim. Aparece no Início e no Time, só para quem administra. */
export function Requests() {
  const { requests } = useData(), [open, setOpen] = useState(''), r = requests.find(x => x.id === open);
  if (!requests.length) return null;
  return <section style={{ marginBottom: 26 }}><div className="sec" style={{ marginTop: 0 }}><h2>Querem entrar</h2><span>{requests.length}</span></div>{requests.map(x => <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={x.id} onClick={() => setOpen(x.id)}><Avatar person={{ id: x.id, name: x.name, role: 'equipe', admin: false, notify: false }} /><div><b>{x.name}</b><small style={{ overflowWrap: 'anywhere' }}>{x.email}</small></div><span className="flag ok">Ver</span></button>)}{r && <ApproveSheet r={r} onClose={() => setOpen('')} />}</section>;
}
function ApproveSheet({ r, onClose }: { r: JoinRequest; onClose: () => void }) {
  const { crew } = useData(), loose = crew.filter(c => !c.uid), [name, setName] = useState(r.name), [tasks, setTasks] = useState<string[]>([]), [role, setRole] = useState<Role>('equipe'), [card, setCard] = useState(loose.find(c => c.name.trim().toLowerCase() === r.name.trim().toLowerCase())?.id ?? ''), old = loose.find(c => c.id === card), chosen = tasks.length ? tasks : old?.tasks.filter(t => TASKS.includes(t)) ?? [], team = role === 'equipe';
  const yes = (e: FormEvent) => { e.preventDefault(); const n = name.trim(); if (!n) return; if (team && !chosen.length) return toast('Escolha a função'); actions.approve(r, n, role, notifies(role), team || chosen.length || old ? { id: old?.id ?? r.id, name: n, tasks: chosen, uid: r.id } : null); toast(`${n} entrou`); onClose(); };
  return <Sheet title="Cadastro novo" onClose={onClose}><form onSubmit={yes}><p className="code" style={{ marginBottom: 14 }}>{r.email}</p><label className="f">Nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label><Areas value={chosen} onChange={setTasks} />
    <label className="f">O que pode ver<select value={role} onChange={e => setRole(e.target.value as Role)}><option value="equipe">Só a escala e a agenda</option>{STAFF.map(x => <option key={x} value={x}>{WHAT[x]}</option>)}</select></label>
    {loose.length > 0 && <label className="f">Já estava na lista?<select value={card} onChange={e => setCard(e.target.value)}><option value="">Não, é pessoa nova</option>{loose.map(c => <option key={c.id} value={c.id}>Sim, é {c.name}</option>)}</select></label>}
    <div className="stack"><button className="btn solid" disabled={!name.trim()}>Aprovar</button><Danger ask="Toque de novo para recusar" onConfirm={() => { actions.refuse(r.id); toast('Cadastro recusado'); onClose(); }}>Recusar</Danger></div></form></Sheet>;
}
function CrewSheet({ c, onClose }: { c?: CrewPerson; onClose: () => void }) {
  const { me } = useSession(), { crew, people } = useData(), [name, setName] = useState(c?.name ?? ''), [tasks, setTasks] = useState(c?.tasks.filter(t => TASKS.includes(t)) ?? []), [uid, setUid] = useState(c?.uid ?? ''), account = people.find(p => p.id === c?.uid), free = people.filter(p => p.id === uid || !crew.some(x => x.uid === p.id));
  const save = (e: FormEvent) => { e.preventDefault(); const n = name.trim(); if (!n) return; if (!tasks.length) return toast('Escolha a função'); actions.saveCrew({ id: c?.id ?? newId(), name: n, tasks, uid }); toast(c ? 'Salvo' : `${n} está no time`); onClose(); };
  return <Sheet title={c ? c.name : 'Adicionar ao time'} onClose={onClose}><form onSubmit={save}>{!c && <p className="lb">Para quem não vai usar o aplicativo, ou para você entrar na escala.</p>}<label className="f">Nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label><Areas value={tasks} onChange={setTasks} />
    <label className="f">Conta no aplicativo<select value={uid} onChange={e => setUid(e.target.value)}><option value="">Sem cadastro</option>{free.map(p => <option key={p.id} value={p.id}>{p.name}{isStaff(p) ? ' (organização)' : ''}</option>)}</select></label>
    <div className="stack"><button className="btn solid" disabled={!name.trim()}>Salvar</button>{c && <Danger onConfirm={() => { actions.removeCrew(c.id); if (me.admin && account && !isStaff(account)) actions.removePerson(account.id, me.id); toast(`${c.name} saiu do time`); onClose(); }}>Tirar do time</Danger>}</div></form></Sheet>;
}
function EntrySheet({ onClose }: { onClose: () => void }) {
  const { signupClosed } = useData(), url = home();
  return <Sheet title="Chamar para o time" onClose={onClose}><p className="lb">A pessoa abre, entra com o Google e coloca o nome. Ninguém vê nada antes de você aprovar.</p><p className="code">{url.replace(/^https:\/\//, '')}</p><div className="stack"><button type="button" className="btn solid" disabled={signupClosed} onClick={() => void share(`Entre para o time de mídia do ${BRAND.team}! Faça seu cadastro: ${url}`, 'Convite copiado')}>Mandar no grupo</button><button type="button" className="btn" onClick={() => void navigator.clipboard.writeText(url).then(() => toast('Link copiado'), () => toast('Toque e segure no link para copiar'))}>Copiar link</button><Toggle on={!signupClosed} onChange={v => actions.setSignup(!v)}>Cadastro aberto</Toggle></div></Sheet>;
}
