import { useSyncExternalStore } from 'react';
import type { Answer, AppData, Cell, CrewPerson, Demand, EventItem, JoinRequest, Note, Person, Role, Row, Shift, Table } from '../domain/types';
import { CLOUD } from './mode';
import { sample } from './sample';

/** Quem guarda as mudanças: o aparelho no exemplo, o Firebase no site publicado. As telas não sabem a diferença. */
export interface Backend { save(was: AppData, now: AppData): boolean }

const KEY = 'daybreak-6', EMPTY: AppData = { people: [], invites: [], events: [], demands: [], notes: [], tables: [], rows: [], crew: [], shifts: [], requests: [], signupClosed: false, answers: [] };
function load(): AppData {
  if (CLOUD) return EMPTY;
  try { const saved = localStorage.getItem(KEY); if (saved) return JSON.parse(saved) as AppData; } catch { /* sem armazenamento: segue com o exemplo */ }
  return sample();
}
let data = load(), backend: Backend = { save(_was, now) { if (CLOUD) return false; try { localStorage.setItem(KEY, JSON.stringify(now)); return true; } catch { return false; } } };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
function commit(next: AppData): boolean { const was = data; data = next; emit(); return backend.save(was, next); }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const useBackend = (b: Backend) => { backend = b; };
/** Novidades que chegam do banco. */
export const receive = (part: Partial<AppData> | null) => { data = part ? { ...data, ...part } : EMPTY; emit(); };
export const useData = () => useSyncExternalStore(subscribe, () => data);
export const newId = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

const upsert = <T extends { id: string }>(list: T[], item: T) => (list.some(x => x.id === item.id) ? list.map(x => (x.id === item.id ? item : x)) : [...list, item]);
export const actions = {
  savePerson: (p: Person) => commit({ ...data, people: upsert(data.people, p) }),
  /** Tira a pessoa da equipe. O que ela ia fazer passa para quem tirou. */
  removePerson: (id: string, heir: string) => commit({
    ...data, people: data.people.filter(p => p.id !== id),
    events: data.events.map(e => { if (!(id in e.roles)) return e; const { [id]: _gone, ...roles } = e.roles; return { ...e, roles }; }),
    demands: data.demands.map(d => { const x = d.ownerId === id && d.status !== 'postado' ? { ...d, ownerId: heir } : d; if (x.approver !== id) return x; const { approver: _out, ...rest } = x; return { ...rest, status: x.status === 'aprovacao' ? 'fazendo' : x.status }; }),
    crew: data.crew.map(c => (c.uid === id ? { ...c, uid: '' } : c)),
  }),
  saveInvite: (p: Person) => commit({ ...data, invites: upsert(data.invites, p) }),
  removeInvite: (id: string) => commit({ ...data, invites: data.invites.filter(p => p.id !== id) }),
  saveDemand: (d: Demand) => commit({ ...data, demands: upsert(data.demands, d) }),
  /** Muda a versão mais nova da demanda: serve para o que termina depois, como um envio. */
  editDemand: (id: string, change: (d: Demand) => Demand) => commit({ ...data, demands: data.demands.map(d => (d.id === id ? change(d) : d)) }),
  removeDemand: (id: string) => commit({ ...data, demands: data.demands.filter(d => d.id !== id), notes: data.notes.filter(n => n.demandId !== id) }),
  saveEvent: (e: EventItem, change: (d: Demand[]) => Demand[] = d => d) => commit({ ...data, events: upsert(data.events, e), demands: change(data.demands) }),
  removeEvent: (id: string) => commit({ ...data, events: data.events.filter(e => e.id !== id), shifts: data.shifts.filter(s => s.id !== id), answers: data.answers.filter(a => a.eventId !== id), demands: data.demands.filter(d => d.eventId !== id), notes: data.notes.filter(n => data.demands.some(d => d.id === n.demandId && d.eventId !== id)) }),
  addNote: (n: Note) => commit({ ...data, notes: [...data.notes, n] }),
  removeNote: (id: string) => commit({ ...data, notes: data.notes.filter(n => n.id !== id) }),
  addDemands: (list: Demand[]) => commit({ ...data, demands: [...data.demands, ...list] }),
  saveTable: (t: Table, rows: Row[] = []) => commit({ ...data, tables: upsert(data.tables, t), rows: [...data.rows, ...rows] }),
  removeTable: (id: string) => commit({ ...data, tables: data.tables.filter(t => t.id !== id), rows: data.rows.filter(r => r.tableId !== id) }),
  saveRow: (r: Row) => commit({ ...data, rows: upsert(data.rows, r) }),
  setCell: (id: string, column: string, value: Cell) => commit({ ...data, rows: data.rows.map(r => (r.id === id ? { ...r, cells: { ...r.cells, [column]: value } } : r)) }),
  removeRow: (id: string) => commit({ ...data, rows: data.rows.filter(r => r.id !== id) }),
  saveCrew: (c: CrewPerson) => commit({ ...data, crew: upsert(data.crew, c) }),
  /** Sai da equipe e das escalas em que estava. */
  removeCrew: (id: string) => commit({ ...data, crew: data.crew.filter(c => c.id !== id), shifts: data.shifts.map(s => (s.slots.some(x => x.who === id) ? { ...s, slots: s.slots.map(x => (x.who === id ? { ...x, who: '' } : x)) } : s)) }),
  saveShift: (s: Shift) => commit({ ...data, shifts: upsert(data.shifts, s) }),
  answer: (a: Answer) => commit({ ...data, answers: upsert(data.answers, a) }),
  setSignup: (closed: boolean) => commit({ ...data, signupClosed: closed }),
  refuse: (id: string) => commit({ ...data, requests: data.requests.filter(r => r.id !== id) }),
  /** O sim: a pessoa entra, ganha a ficha no time e o pedido some, tudo numa gravação só. */
  approve: (r: JoinRequest, name: string, role: Role, notify: boolean, card: CrewPerson | null) => commit({ ...data, requests: data.requests.filter(x => x.id !== r.id), people: upsert(data.people, { id: r.id, name, role, admin: false, notify }), crew: card ? upsert(data.crew, card) : data.crew }),
  reset: () => commit(sample()),
};
