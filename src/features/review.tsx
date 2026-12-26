import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useSession } from '../app/session';
import { useExtras } from '../data/account';
import { media, useArts, type Art } from '../data/media';
import { actions, newId, useData } from '../data/store';
import { hour, relativeDay } from '../domain/dates';
import { eventOf } from '../domain/solo';
import type { Demand } from '../domain/types';
import { can, KIND_LABEL } from '../domain/workflow';
import { readArt } from '../ui/cover';
import { Icon, Segmented, toast, Toggle } from '../ui/kit';
import { LOOKS, Preview, type Look } from '../ui/preview';

export function Full({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  return <dialog ref={ref} className="full" aria-label={label} onCancel={e => { e.preventDefault(); e.stopPropagation(); onClose(); }}>{children}</dialog>;
}
const start = (arts: Art[] | null): Look => (arts?.length === 1 && arts[0]!.video ? 'story' : 'feed');

export function PreviewScreen({ d, arts, onClose }: { d: Demand; arts: Art[]; onClose: () => void }) {
  const [look, setLook] = useState<Look>(start(arts)), [at, setAt] = useState(0), [safe, setSafe] = useState(false);
  return (
    <Full label={`Prévia: ${d.title}`} onClose={onClose}><div className="rv"><header><div><b>{d.title}</b><small>Prévia</small></div><button type="button" className="round" aria-label="Fechar prévia" onClick={onClose}><Icon name="x" /></button></header>
      <Segmented label="Onde vai aparecer" value={look} onChange={setLook} options={LOOKS} /><div className="stagec"><div className="card" key={look}><Preview arts={arts} look={look} at={at} onAt={setAt} safe={safe} title={d.title} /></div></div>
      <footer>{look === 'story' ? <Toggle on={safe} onChange={setSafe}>Mostrar o que fica coberto</Toggle> : <p>{look === 'feed' ? (arts.length > 1 ? 'Toque nos lados da arte para passar as telas.' : 'O feed corta em 4 por 5. O que sumiu aqui some lá.') : 'O perfil corta as bordas. Deixe o título no meio.'}</p>}</footer></div></Full>);
}

/** A pilha é fixada na abertura: o que chegar depois espera a próxima. */
export function Review({ first, onClose }: { first: string; onClose: () => void }) {
  const { me } = useSession(), { demands, events } = useData(), extras = useExtras();
  const [stack] = useState(() => { const all = demands.filter(d => { const e = eventOf(d, events); return e && d.status === 'aprovacao' && can.approve(me, e); }).sort((a, b) => a.date.localeCompare(b.date)).map(d => d.id); return [first, ...all.filter(id => id !== first)]; });
  const [n, setN] = useState(0), [undo, setUndo] = useState<{ id: string; text: string } | null>(null), wait = useRef<{ run: () => void; timer: number } | null>(null);
  const settle = () => { const w = wait.current; if (!w) return; wait.current = null; clearTimeout(w.timer); w.run(); };
  // O sim só é gravado depois de alguns segundos: dá para desfazer um arrasto sem querer.
  useEffect(() => { const f = () => { if (document.hidden) settle(); }; document.addEventListener('visibilitychange', f); addEventListener('pagehide', settle); return () => { document.removeEventListener('visibilitychange', f); removeEventListener('pagehide', settle); settle(); }; }, []); // eslint-disable-line
  function decide(d: Demand, ok: boolean, text: string) {
    settle(); const run = () => { setUndo(u => (u?.id === d.id ? null : u));
      actions.editDemand(d.id, x => { if (x.status !== 'aprovacao') return x; const { adjust: _old, ...rest } = x; return { ...rest, status: ok ? 'pronto' : 'fazendo', ...(ok ? {} : { adjust: text }) }; });
      if (text && extras) actions.addNote({ id: newId(), demandId: d.id, by: me.id, text: ok ? text : `Pediu ajuste: ${text}`, at: Date.now() }); };
    wait.current = { run, timer: window.setTimeout(settle, 5000) }; setUndo({ id: d.id, text: ok ? 'Aprovado' : 'Ajuste pedido' }); setN(x => x + 1);
  }
  const back = () => { if (wait.current) clearTimeout(wait.current.timer); wait.current = null; setUndo(null); setN(x => x - 1); };
  const d = demands.find(x => x.id === stack[n]);
  return (
    <Full label="Aprovar" onClose={onClose}><div className="rv">
      {d ? <Card key={d.id + n} d={d} n={n} total={stack.length} notes={!!extras} onDecide={decide} onClose={onClose} /> : <><header><span style={{ flex: 1 }} /><button type="button" className="round" aria-label="Fechar aprovação" onClick={onClose}><Icon name="x" /></button></header><div className="fim"><i><Icon name="check" size={44} /></i><h2>Tudo revisado</h2><p>A equipe já vê o que você decidiu.</p><button type="button" className="btn solid" onClick={onClose}>Voltar</button></div></>}
      {undo && <div className="undo" role="status"><span>{undo.text}</span><button type="button" onClick={back}>Desfazer</button></div>}
    </div></Full>);
}

function Card({ d, n, total, notes, onDecide, onClose }: { d: Demand; n: number; total: number; notes: boolean; onDecide: (d: Demand, ok: boolean, text: string) => void; onClose: () => void }) {
  const { today } = useSession(), { events, notes: all, people } = useData(), event = eventOf(d, events), arts = useArts(d), extra = useExtras();
  const [look, setLook] = useState<Look>('feed'), [at, setAt] = useState(0), [text, setText] = useState(''), [ask, setAsk] = useState<'' | 'ajuste' | 'nota'>('');
  const card = useRef<HTMLDivElement>(null), from = useRef<{ x: number; y: number; t: number } | null>(null), moved = useRef(false), last = all.filter(x => x.demandId === d.id).at(-1);
  useEffect(() => { if (arts) setLook(start(arts)); }, [arts]);
  const place = (x: number) => { const c = card.current; if (!c) return; c.style.setProperty('--x', `${x}px`); c.style.setProperty('--r', `${x / 22}deg`); c.style.setProperty('--y', String(Math.max(0, Math.min(1, x / 110)))); c.style.setProperty('--n', String(Math.max(0, Math.min(1, -x / 110)))); };
  const fly = (ok: boolean, words: string) => { const c = card.current; if (c) { c.classList.remove('hold'); place(ok ? innerWidth * 1.2 : -innerWidth * 1.2); } setTimeout(() => onDecide(d, ok, words.trim()), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 260); };
  const down = (e: PointerEvent) => { if (!e.isPrimary || e.button) return; from.current = { x: e.clientX, y: e.clientY, t: e.timeStamp }; moved.current = false; };
  const move = (e: PointerEvent) => { const f = from.current; if (!f) return; const x = e.clientX - f.x; if (!moved.current && Math.abs(x) < 10) return; if (!moved.current) { moved.current = true; card.current?.setPointerCapture(e.pointerId); card.current?.classList.add('hold'); } place(x); };
  const up = (e: PointerEvent) => { const f = from.current; from.current = null; if (!f || !moved.current) return; card.current?.classList.remove('hold'); const x = e.clientX - f.x, fast = Math.abs(x) / Math.max(1, e.timeStamp - f.t) > .7 && Math.abs(x) > 60, go = e.type === 'pointerup' && (fast || Math.abs(x) > Math.min(150, innerWidth * .34));
    if (go && x > 0) fly(true, text); else { place(0); if (go) setAsk('ajuste'); } };
  if (!event) return null;
  if (ask) return (
    <form className="obs" onSubmit={e => { e.preventDefault(); if (ask === 'nota') { setAsk(''); return; } if (text.trim()) { setAsk(''); requestAnimationFrame(() => fly(false, text)); } }}>
      <header><h2>{ask === 'ajuste' ? 'O que precisa mudar?' : 'Observação'}</h2><button type="button" className="round" aria-label="Voltar para a arte" onClick={() => setAsk('')}><Icon name="x" /></button></header>
      <div className="obsr">{arts?.[at] && <img src={arts[at]!.image} alt="" />}<label><span className="sr">{ask === 'ajuste' ? 'O que precisa mudar' : 'Sua observação'}</span><textarea autoFocus value={text} maxLength={300} placeholder={ask === 'ajuste' ? 'Ex.: trocar o horário para 19h' : 'Ex.: ficou ótimo, só postar mais cedo'} onChange={e => setText(e.target.value)} /></label></div>
      <button className="btn solid" disabled={ask === 'ajuste' && !text.trim()}>{ask === 'ajuste' ? 'Enviar pedido de ajuste' : 'Guardar'}</button>{ask === 'nota' && <p>Ela vai junto quando você aprovar.</p>}</form>);
  return (
    <><div className="bars" aria-hidden="true">{Array.from({ length: total }, (_, i) => <u key={i} className={i <= n ? 'on' : ''} />)}</div>
      <header><div><b>{d.title}</b><small>{event.name}, vai ao ar {relativeDay(d.date, today)} às {hour(d.time)}</small></div><button type="button" className="round" aria-label="Fechar aprovação" onClick={onClose}><Icon name="x" /></button></header>
      {!!arts?.length && <Segmented label="Onde vai aparecer" value={look} onChange={setLook} options={LOOKS} />}
      <div className="stagec"><div className="card" ref={card} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } }}>
        {arts?.length ? <Preview arts={arts} look={look} at={at} onAt={setAt} title={d.title} />
          : <div className="noart"><img src={event.soft} alt="" draggable={false} /><b>{d.title}</b><small>{KIND_LABEL[d.kind]}</small><p>{!arts && extra ? 'Abrindo a arte…' : d.link.startsWith('https://') ? 'A arte está no link.' : 'Ainda sem imagem para ver.'}</p>{d.link.startsWith('https://') && <a className="btn solid" href={d.link} target="_blank" rel="noopener noreferrer">Abrir a arte</a>}</div>}
        <span className="stamp ok" aria-hidden="true">Aprovar</span><span className="stamp no" aria-hidden="true">Ajustar</span></div></div>
      {last && <p className="said"><b>{people.find(p => p.id === last.by)?.name ?? 'Equipe'}:</b> {last.text}</p>}
      <footer>{notes && <button type="button" className="addobs" onClick={() => setAsk('nota')}>{text.trim() || 'Deixar uma observação'}</button>}
        <div className="two"><button type="button" className="btn" onClick={() => setAsk('ajuste')}>Pedir ajuste</button><button type="button" className="btn solid" onClick={() => fly(true, text)}>Aprovar</button></div></footer></>);
}

/** Imagens da prévia dentro da demanda. */
export function ArtsPanel({ d, edit }: { d: Demand; edit: boolean }) {
  const arts = useArts(d), [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  async function pick(files: File[]) {
    if (!files.length) return; setBusy(true);
    try { const list = []; for (const f of files.slice(0, 10)) list.push(await readArt(f)); await media.current.save(d, list); toast(files.length > 10 ? 'Coloquei as 10 primeiras' : 'Prévia pronta'); } catch (e) { toast(e instanceof Error && /^(Vídeo|Imagem)/.test(e.message) ? e.message : 'Não consegui colocar a prévia'); } finally { setBusy(false); }
  }
  if (!arts?.length && !edit) return null;
  return (
    <section style={{ marginBottom: 16 }}><p className="lb">Prévia do post</p>
      {!!arts?.length && <button type="button" className="strip" aria-label="Ver como fica no Instagram" onClick={() => setOpen(true)}>{arts.slice(0, 4).map(a => <img key={a.id} src={a.image} alt="" />)}<span>Ver como fica<Icon name="next" size={18} /></span></button>}
      {edit && <label className="btn pickf" aria-busy={busy}><Icon name="photo" size={20} />{busy ? 'Preparando…' : arts?.length ? 'Trocar imagens' : 'Colocar a arte para ver a prévia'}<input type="file" accept="image/*,video/*" multiple disabled={busy} onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void pick(f); }} /></label>}
      {open && !!arts?.length && <PreviewScreen d={d} arts={arts} onClose={() => setOpen(false)} />}</section>);
}

const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }); };
export function Talk({ d }: { d: Demand }) {
  const { me } = useSession(), { notes, people } = useData(), [text, setText] = useState(''), list = notes.filter(n => n.demandId === d.id).sort((a, b) => a.at - b.at);
  return (
    <section className="talk"><p className="lb">Observações</p>
      {list.map(n => <div key={n.id} className={n.by === me.id ? 'say1 mine' : 'say1'}><small>{n.by === me.id ? 'Você' : people.find(p => p.id === n.by)?.name ?? 'Saiu da equipe'}, {ago(n.at)}</small><p>{n.text}</p>{n.by === me.id && <button type="button" onClick={() => actions.removeNote(n.id)}>Apagar</button>}</div>)}
      <form className="paste" onSubmit={e => { e.preventDefault(); if (!text.trim()) return; actions.addNote({ id: newId(), demandId: d.id, by: me.id, text: text.trim(), at: Date.now() }); setText(''); }}><input aria-label="Escrever observação" value={text} maxLength={500} placeholder="Escrever para a equipe" onChange={e => setText(e.target.value)} autoComplete="off" /><button className="round solid" aria-label="Enviar observação" disabled={!text.trim()}><Icon name="send" size={19} /></button></form></section>);
}
