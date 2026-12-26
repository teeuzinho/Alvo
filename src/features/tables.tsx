import { useMemo, useState, type FormEvent } from 'react';
import { useSession } from '../app/session';
import { useExtras } from '../data/account';
import { actions, newId, useData } from '../data/store';
import { daysUntil, hour, parse } from '../domain/dates';
import { exportAgenda, exportTable, hand } from '../domain/export';
import { cleanLink, describe } from '../domain/refs';
import { empty, footer, LIMITS, money, rowsOf, sortRows, TEMPLATES, toNumber, TYPE_LABEL } from '../domain/tables';
import { eventOf, isSolo } from '../domain/solo';
import type { Cell, Column, Row, Table } from '../domain/types';
import { byWhen, dueDate, isLate, isMaker, isStaff } from '../domain/workflow';
import { Avatar, Danger, Icon, Segmented, Sheet, toast } from '../ui/kit';
import { Rise } from '../ui/rise';
import { StatusTag } from './demands';

const maker = isMaker;
const HUES = ['#ffb38a', '#8debb4', '#ff9384', '#8fccff', '#ffd694', '#c9b0ff'];
const hue = (c: Column, v: Cell | undefined) => HUES[Math.max(0, c.options?.indexOf(String(v)) ?? 0) % HUES.length]!;
const shortDay = (iso: string) => parse(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
const send = (make: () => Uint8Array<ArrayBuffer>, name: string) => { try { void hand(make(), name).then(ok => ok && toast('Planilha pronta'), () => toast('Não consegui exportar')); } catch { toast('Não consegui exportar'); } };

export function Tables() {
  const { me } = useSession(), { tables, rows, demands } = useData(), extras = useExtras(), [open, setOpen] = useState(''), [create, setCreate] = useState(false), t = tables.find(x => x.id === open);
  if (open === 'demandas') return <Live onBack={() => setOpen('')} />;
  if (t) return <Sheet1 key={t.id} t={t} onBack={() => setOpen('')} />;
  return (
    <main className="page"><Rise text="Planilhas" />
      <div className="tabl"><button type="button" className="tcard live" onClick={() => { setOpen('demandas'); scrollTo(0, 0); }}><Mini n={5} /><b>Todas as demandas</b><small>{demands.length} {demands.length === 1 ? 'linha' : 'linhas'}, sempre em dia</small></button>
        {tables.map(x => { const n = rowsOf(x, rows).length; return <button type="button" className="tcard" key={x.id} onClick={() => { setOpen(x.id); scrollTo(0, 0); }}><Mini n={Math.min(5, n)} /><b>{x.name}</b><small>{n} {n === 1 ? 'linha' : 'linhas'}</small></button>; })}</div>
      {extras && maker(me) && <button type="button" className="btn solid" style={{ marginTop: 26 }} onClick={() => setCreate(true)}><Icon name="plus" />Nova planilha</button>}
      {extras === false && <p className="note" style={{ marginTop: 24 }}>{me.admin ? 'Para criar planilhas, prévias e observações, falta publicar as regras novas no Firebase.' : 'Criar planilhas chega em breve.'}</p>}
      {create && <NewTable onClose={() => setCreate(false)} onDone={id => { setCreate(false); setOpen(id); scrollTo(0, 0); }} />}
    </main>);
}
const Mini = ({ n }: { n: number }) => <i className="tmini" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <u key={i} className={i < n ? 'on' : ''} style={{ ['--w' as string]: `${[62, 44, 74, 52, 38][i]}%`, ['--h' as string]: HUES[i] }} />)}</i>;

function NewTable({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const { me } = useSession(), [k, setK] = useState(0), [name, setName] = useState(TEMPLATES[0]!.name), model = TEMPLATES[k]!;
  function make(e: FormEvent) { e.preventDefault(); const id = newId(), columns = model.columns.map((c, i) => ({ ...c, id: `c${i}` })), rows: Row[] = (model.first ?? []).map((text, i) => ({ id: newId(), tableId: id, order: i, cells: { ...Object.fromEntries(columns.map(c => [c.id, empty(c)])), c0: text } })); actions.saveTable({ id, name: name.trim() || model.name, columns, by: me.id }, rows); onDone(id); }
  return <Sheet title="Nova planilha" onClose={onClose}><form onSubmit={make}><p className="lb">Começar com</p><div className="models">{TEMPLATES.map((t, i) => <button type="button" key={t.name} aria-pressed={i === k} onClick={() => { if (name === model.name) setName(t.name === 'Em branco' ? '' : t.name); setK(i); }}><b>{t.name}</b><small>{t.hint}</small></button>)}</div><label className="f">Nome<input value={name} maxLength={60} placeholder="Escala de janeiro" onChange={e => setName(e.target.value)} autoComplete="off" /></label><button className="btn solid">Criar planilha</button></form></Sheet>;
}

/** Campo de uma célula. Listas e datas usam o seletor do próprio celular. */
function CellInput({ c, v, label, onSave }: { c: Column; v: Cell | undefined; label: string; onSave: (v: Cell) => void }) {
  const { people } = useData(), [draft, setDraft] = useState<string | null>(null), shown = typeof v === 'number' ? money(v) : String(v ?? '');
  if (c.type === 'feito') return <button type="button" role="checkbox" aria-checked={v === true} aria-label={label} className="ck" onClick={() => onSave(v !== true)}><i>{v === true && <Icon name="check" size={17} />}</i></button>;
  if (c.type === 'pessoa') { const p = people.find(x => x.id === v); return <span className="cs">{p ? <><Avatar person={p} small /><span aria-hidden="true">{p.name}</span></> : <span aria-hidden="true" className="ph0">Escolher</span>}<select aria-label={label} value={p ? p.id : ''} onChange={e => onSave(e.target.value)}><option value="">Ninguém</option>{people.filter(isStaff).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></span>; }
  if (c.type === 'opcao') return <span className="cs">{v ? <em style={{ ['--h' as string]: hue(c, v) }} aria-hidden="true">{String(v)}</em> : <span aria-hidden="true" className="ph0">Escolher</span>}<select aria-label={label} value={String(v ?? '')} onChange={e => onSave(e.target.value)}><option value="">Sem opção</option>{(c.options ?? []).map(o => <option key={o}>{o}</option>)}</select></span>;
  if (c.type === 'data') return <span className="cs">{v ? <span aria-hidden="true">{shortDay(String(v))}</span> : <span aria-hidden="true" className="ph0">Dia</span>}<input type="date" aria-label={label} value={String(v ?? '')} onChange={e => onSave(e.target.value)} onClick={e => { try { e.currentTarget.showPicker(); } catch { /* abre sozinho no iPhone */ } }} /></span>;
  const done = () => { if (draft === null) return; const t = draft.trim(); setDraft(null); if (t === shown) return; if (c.type === 'numero') { const n = toNumber(t); if (t && n === '') { toast('Use só números'); return; } onSave(n); } else if (c.type === 'link') { const l = t ? cleanLink(t) : ''; if (l === null) { toast('Confira o link'); return; } onSave(l); } else onSave(t); };
  return <input className="ci" aria-label={label} inputMode={c.type === 'numero' ? 'decimal' : c.type === 'link' ? 'url' : undefined} maxLength={c.type === 'link' ? 500 : 200} value={draft ?? shown} placeholder={c.type === 'numero' ? '0' : c.type === 'link' ? 'Colar link' : ''} onFocus={() => setDraft(shown)} onChange={e => setDraft(e.target.value)} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} autoComplete="off" />;
}
function Show({ c, v }: { c: Column; v: Cell | undefined }) {
  const { people } = useData();
  if (v === undefined || v === '') return null;
  if (c.type === 'feito') return v === true ? <span className="cv">{c.name}</span> : null;
  if (c.type === 'pessoa') { const p = people.find(x => x.id === v); return p ? <span className="cv"><Avatar person={p} small />{p.name}</span> : null; }
  if (c.type === 'opcao') return <em className="pill" style={{ ['--h' as string]: hue(c, v) }}>{String(v)}</em>;
  return <span className="cv">{c.type === 'data' ? shortDay(String(v)) : c.type === 'numero' ? money(Number(v)) : c.type === 'link' ? describe(String(v)).name : String(v)}</span>;
}

function Sheet1({ t, onBack }: { t: Table; onBack: () => void }) {
  const { me } = useSession(), { rows: all, people } = useData(), can = maker(me), board = t.columns.find(c => c.type === 'opcao');
  const [view, setView] = useState<'grade' | 'quadro'>('grade'), [sort, setSort] = useState<{ id: string; down: boolean } | null>(null), [row, setRow] = useState(''), [col, setCol] = useState<string | null>(null), [name, setName] = useState(false), [text, setText] = useState('');
  const base = useMemo(() => rowsOf(t, all), [t, all]), by = t.columns.find(c => c.id === sort?.id), rows = by ? sortRows(base, by, sort!.down) : base, first = t.columns[0]!, rest = t.columns.slice(1), sums = t.columns.map(c => footer(c, base)), picked = base.find(r => r.id === row);
  const label = (r: Row, c: Column) => `${c.name}, ${String(r.cells[first.id] || 'linha sem nome')}`;
  function add(e: FormEvent) { e.preventDefault(); const v = text.trim(); if (!v) return; if (base.length >= LIMITS.rows) return toast(`Cada planilha vai até ${LIMITS.rows} linhas`); actions.saveRow({ id: newId(), tableId: t.id, order: (base.at(-1)?.order ?? 0) + 1, cells: { ...Object.fromEntries(t.columns.map(c => [c.id, empty(c)])), [first.id]: v } }); setText(''); }
  return (
    <main className="page wide"><div className="bar"><button type="button" className="back" onClick={onBack}><Icon name="prev" size={20} />Voltar</button><span /><button type="button" className="back" style={{ padding: '0 18px' }} onClick={() => send(() => exportTable(t, rows, people), t.name)}>Exportar</button>{can && <button type="button" className="round" aria-label="Ajustar planilha" onClick={() => setName(true)}><Icon name="dots" /></button>}</div>
      <Rise text={t.name} max={15} />
      {board && <Segmented label="Formato da planilha" value={view} onChange={setView} options={[{ id: 'grade', text: 'Linhas' }, { id: 'quadro', text: 'Quadro' }]} />}
      {view === 'grade' || !board ? <div className="tbw" role="region" aria-label={t.name} tabIndex={0}><table className="tb"><thead><tr>{t.columns.map(c => <th key={c.id} scope="col" aria-sort={sort?.id === c.id ? (sort.down ? 'descending' : 'ascending') : undefined}><button type="button" onClick={() => setCol(c.id)}>{c.name}{sort?.id === c.id ? (sort.down ? ' ↓' : ' ↑') : ''}</button></th>)}{can && t.columns.length < LIMITS.columns && <th scope="col"><button type="button" aria-label="Nova coluna" onClick={() => setCol('')}><Icon name="plus" size={18} /></button></th>}</tr></thead>
        <tbody>{rows.map(r => { const done = t.columns.some(c => c.type === 'feito' && r.cells[c.id] === true); return <tr key={r.id} className={done ? 'done' : undefined}><th scope="row"><button type="button" onClick={() => setRow(r.id)}>{String(r.cells[first.id] || 'Sem nome')}</button></th>{rest.map(c => <td key={c.id} className={c.type}>{can ? <CellInput c={c} v={r.cells[c.id]} label={label(r, c)} onSave={v => actions.setCell(r.id, c.id, v)} /> : <Show c={c} v={r.cells[c.id]} />}</td>)}{can && t.columns.length < LIMITS.columns && <td />}</tr>; })}</tbody>
        {sums.some(Boolean) && base.length > 0 && <tfoot><tr>{t.columns.map((c, i) => <td key={c.id}>{sums[i]}</td>)}</tr></tfoot>}</table></div>
        : <div className="board">{[...(board.options ?? []), ''].map(o => { const list = rows.filter(r => (board.options?.includes(String(r.cells[board.id])) ? r.cells[board.id] : '') === o); return !o && !list.length ? null : <section key={o} style={{ ['--h' as string]: o ? hue(board, o) : '#ffffff80' }}><h2>{o || 'Sem opção'}<small>{list.length}</small></h2>{list.map(r => <button type="button" className="bc" key={r.id} onClick={() => setRow(r.id)}><b>{String(r.cells[first.id] || 'Sem nome')}</b><span>{rest.filter(c => c.id !== board.id).map(c => <Show key={c.id} c={c} v={r.cells[c.id]} />)}</span></button>)}{!list.length && <p>Vazio</p>}</section>; })}</div>}
      {!base.length && <p className="none">Nenhuma linha ainda.</p>}
      {can && <form className="paste addr" onSubmit={add}><input aria-label="Nova linha" value={text} maxLength={200} placeholder={`Adicionar: ${first.name.toLowerCase()}`} onChange={e => setText(e.target.value)} autoComplete="off" /><button className="round solid" aria-label="Adicionar linha" disabled={!text.trim()}><Icon name="plus" size={20} /></button></form>}
      {picked && <Sheet title={String(picked.cells[first.id] || 'Sem nome')} onClose={() => setRow('')}>{t.columns.map(c => <div className="rf" key={c.id}><small>{c.name}</small>{can ? <CellInput c={c} v={picked.cells[c.id]} label={c.name} onSave={v => actions.setCell(picked.id, c.id, v)} /> : <Show c={c} v={picked.cells[c.id]} />}</div>)}{t.columns.filter(c => c.type === 'link' && picked.cells[c.id]).map(c => <a className="btn" style={{ textDecoration: 'none', marginTop: 12 }} key={c.id} href={String(picked.cells[c.id])} target="_blank" rel="noopener noreferrer">Abrir {c.name.toLowerCase()}</a>)}{can && <div style={{ marginTop: 16 }}><Danger onConfirm={() => { actions.removeRow(picked.id); setRow(''); }}>Apagar linha</Danger></div>}</Sheet>}
      {col !== null && <ColumnSheet t={t} c={t.columns.find(c => c.id === col)} can={can} onSort={down => { setSort(down === null ? null : { id: col, down }); setCol(null); }} onClose={() => setCol(null)} />}
      {name && <Sheet title="Ajustar planilha" onClose={() => setName(false)}><form onSubmit={e => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('n') ?? '').trim(); if (v) actions.saveTable({ ...t, name: v }); setName(false); }}><label className="f">Nome<input name="n" defaultValue={t.name} maxLength={60} autoComplete="off" /></label><div className="stack"><button className="btn solid">Salvar</button>{(me.admin || t.by === me.id) && <Danger onConfirm={() => { onBack(); actions.removeTable(t.id); toast('Planilha apagada'); }}>Apagar planilha</Danger>}</div></form></Sheet>}
    </main>);
}

function ColumnSheet({ t, c, can, onSort, onClose }: { t: Table; c?: Column; can: boolean; onSort: (down: boolean | null) => void; onClose: () => void }) {
  const [type, setType] = useState<Column['type']>(c?.type ?? 'texto');
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), name = String(f.get('n') ?? '').trim(); if (!name) return toast('Dê um nome para a coluna');
    const options = [...new Set(String(f.get('o') ?? '').split(/[,\n]/).map(x => x.trim().slice(0, 30)).filter(Boolean))].slice(0, 12); if (type === 'opcao' && !options.length) return toast('Escreva as opções');
    const next: Column = { id: c?.id ?? `c${Date.now().toString(36)}`, name, type, ...(type === 'opcao' ? { options } : {}) }; actions.saveTable({ ...t, columns: c ? t.columns.map(x => (x.id === c.id ? next : x)) : [...t.columns, next] }); onClose();
  }
  return <Sheet title={c ? c.name : 'Nova coluna'} onClose={onClose}>{c && <div className="two" style={{ marginBottom: 16 }}><button type="button" className="btn" onClick={() => onSort(false)}>Ordenar ↑</button><button type="button" className="btn" onClick={() => onSort(true)}>Ordenar ↓</button></div>}
    {can && <form onSubmit={save}><label className="f">Nome da coluna<input name="n" defaultValue={c?.name} maxLength={30} autoComplete="off" /></label>{!c && <><p className="lb">O que vai nela</p><div className="chips wrap">{(Object.keys(TYPE_LABEL) as Column['type'][]).map(k => <button type="button" key={k} aria-pressed={k === type} onClick={() => setType(k)}>{TYPE_LABEL[k]}</button>)}</div></>}{type === 'opcao' && <label className="f">Opções, separadas por vírgula<textarea name="o" defaultValue={c?.options?.join(', ')} placeholder="A fazer, Fazendo, Feito" /></label>}
      <div className="stack"><button className="btn solid">{c ? 'Salvar' : 'Criar coluna'}</button>{c && c.id !== t.columns[0]!.id && <Danger onConfirm={() => { actions.saveTable({ ...t, columns: t.columns.filter(x => x.id !== c.id) }); onClose(); }}>Apagar coluna</Danger>}</div></form>}</Sheet>;
}

function Live({ onBack }: { onBack: () => void }) {
  const { today, openDemand } = useSession(), { demands, events, people } = useData(), [ev, setEv] = useState(''), ids = events.filter(e => demands.some(d => d.eventId === e.id)), list = demands.filter(d => !ev || (ev === '-' ? isSolo(d) : d.eventId === ev)).sort(byWhen), of = (id: string) => events.find(e => e.id === id), title = ev ? of(ev)?.name ?? 'Demandas' : 'Agenda ministerial';
  return (
    <main className="page wide"><div className="bar"><button type="button" className="back" onClick={onBack}><Icon name="prev" size={20} />Voltar</button><span /><button type="button" className="back" style={{ padding: '0 18px' }} onClick={() => send(() => exportAgenda(list, events, people, today), title)}>Exportar</button></div><Rise text="Demandas" max={17} />
      <div className="chips" role="group" aria-label="Filtrar por evento">{[{ id: '', name: 'Todos' }, ...ids, ...(demands.some(isSolo) ? [{ id: '-', name: 'Avulsas' }] : [])].map(e => <button type="button" key={e.id} aria-pressed={e.id === ev} onClick={() => setEv(e.id)}>{e.name}</button>)}</div>
      <div className="tbw" role="region" aria-label="Todas as demandas" tabIndex={0}><table className="tb"><thead><tr>{['Título', 'Situação', 'Vai ao ar', 'Entregar até', 'Quem', 'Evento'].map(h => <th scope="col" key={h}><span>{h}</span></th>)}</tr></thead><tbody>{list.map(d => { const e = eventOf(d, events), p = people.find(x => x.id === d.ownerId), late = isLate(d, e, today); return <tr key={d.id} className={d.status === 'postado' ? 'done' : undefined}><th scope="row"><button type="button" onClick={() => openDemand(d)}>{d.title}</button></th><td><StatusTag status={d.status} /></td><td>{shortDay(d.date)}, {hour(d.time)}</td><td className={late ? 'late' : undefined}>{shortDay(dueDate(d, e))}{late && daysUntil(d.date, today) >= 0 && ', atrasada'}</td><td>{p && <span className="cv"><Avatar person={p} small />{p.name}</span>}</td><td>{e?.name}</td></tr>; })}</tbody></table></div>
      {!list.length && <p className="none">Nenhuma demanda ainda.</p>}</main>);
}
