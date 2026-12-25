import { useSyncExternalStore } from 'react';
import type { AppData, Demand, EventItem, Person } from '../domain/types';
import { CLOUD } from './mode';
import { sample } from './sample';

/** Quem guarda as mudanças: o aparelho no exemplo, o Firebase no site publicado. As telas não sabem a diferença. */
export interface Backend { save(was: AppData, now: AppData): boolean }

const KEY = 'daybreak-3', EMPTY: AppData = { people: [], invites: [], events: [], demands: [] };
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
    demands: data.demands.map(d => (d.ownerId === id && d.status !== 'postado' ? { ...d, ownerId: heir } : d)),
  }),
  saveInvite: (p: Person) => commit({ ...data, invites: upsert(data.invites, p) }),
  removeInvite: (id: string) => commit({ ...data, invites: data.invites.filter(p => p.id !== id) }),
  saveDemand: (d: Demand) => commit({ ...data, demands: upsert(data.demands, d) }),
  /** Muda a versão mais nova da demanda: serve para o que termina depois, como um envio. */
  editDemand: (id: string, change: (d: Demand) => Demand) => commit({ ...data, demands: data.demands.map(d => (d.id === id ? change(d) : d)) }),
  removeDemand: (id: string) => commit({ ...data, demands: data.demands.filter(d => d.id !== id) }),
  saveEvent: (e: EventItem, change: (d: Demand[]) => Demand[] = d => d) => commit({ ...data, events: upsert(data.events, e), demands: change(data.demands) }),
  removeEvent: (id: string) => commit({ ...data, events: data.events.filter(e => e.id !== id), demands: data.demands.filter(d => d.eventId !== id) }),
  reset: () => commit(sample()),
};
