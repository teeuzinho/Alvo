import { packLinks } from '../domain/refs';
import type { AppData, EventItem } from '../domain/types';

export type Op =
  | { do: 'set'; at: [string, string]; data: Record<string, unknown> }
  /** Só os campos que mudaram; undefined apaga o campo. Duas pessoas podem mexer na mesma demanda sem se atropelar. */
  | { do: 'update'; at: [string, string]; data: Record<string, unknown> }
  | { do: 'delete'; at: [string, string] };

const same = (a: unknown, b: unknown) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b));
function compare<T extends { id: string }>(col: string, was: T[], now: T[], pack: (x: T) => object): Op[] {
  if (was === now) return [];
  const old = new Map(was.map(x => [x.id, x])), ops: Op[] = [];
  for (const x of now) {
    const before = old.get(x.id); old.delete(x.id);
    if (before === x) continue;
    const next = pack(x) as Record<string, unknown>;
    if (!before) { ops.push({ do: 'set', at: [col, x.id], data: next }); continue; }
    const prev = pack(before) as Record<string, unknown>, data: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(prev), ...Object.keys(next)])) if (!same(prev[k], next[k])) data[k] = next[k];
    if (Object.keys(data).length) ops.push({ do: 'update', at: [col, x.id], data });
  }
  for (const id of old.keys()) ops.push({ do: 'delete', at: [col, id] });
  return ops;
}
/** Na planilha, cada célula é gravada sozinha: duas pessoas podem mexer na mesma linha. */
function cellByCell(op: Op, was: AppData): Op {
  if (op.do !== 'update' || !op.data.cells) return op;
  const { cells, ...rest } = op.data, old = was.rows.find(r => r.id === op.at[1])?.cells ?? {};
  for (const [k, v] of Object.entries(cells as Record<string, unknown>)) if (old[k] !== v) rest[`cells.${k}`] = v;
  return { ...op, data: rest };
}
const art = (e: EventItem) => ({ cover: e.cover, soft: e.soft });
/** Traduz a mudança feita na tela para gravações no banco. A capa fica à parte: é pesada e quase nunca muda. */
export function diff(was: AppData, now: AppData): Op[] {
  return [
    ...compare('members', was.people, now.people, ({ id: _, ...p }) => p),
    ...compare('invites', was.invites, now.invites, p => ({ name: p.name, role: p.role })),
    ...compare('events', was.events, now.events, ({ id: _, cover: _c, soft: _s, ...e }) => e),
    ...compare('covers', was.events, now.events, art),
    ...compare('demands', was.demands, now.demands, ({ id: _, refs, ...d }) => ({ ...d, link: packLinks(d.link, refs) })),
    ...compare('notes', was.notes, now.notes, ({ id: _, at: _at, ...n }) => n),
    ...compare('tables', was.tables, now.tables, ({ id: _, ...t }) => t),
    ...compare('rows', was.rows, now.rows, ({ id: _, ...r }) => r).map(op => cellByCell(op, was)),
    ...compare('crew', was.crew, now.crew, ({ id: _, ...c }) => c),
    ...compare('shifts', was.shifts, now.shifts, ({ id: _, ...s }) => s),
    ...compare('requests', was.requests, now.requests, ({ id: _, ...r }) => r),
    ...compare('answers', was.answers, now.answers, ({ id: _, ...a }) => a),
    ...(was.signupClosed === now.signupClosed ? [] : [{ do: 'set' as const, at: ['setup', 'signup'] as [string, string], data: { closed: now.signupClosed } }]),
  ];
}
