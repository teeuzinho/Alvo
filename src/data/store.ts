import { useSyncExternalStore } from 'react';
import type { AppData, Demand, EventItem, Person } from '../domain/types';
import { sample } from './sample';

/** Contrato dos dados. Na etapa 2 o Firebase entra aqui, sem mexer nas telas. */
export interface Backend {
  load(): AppData;
  save(data: AppData): boolean;
}

const KEY = 'daybreak-1';
const local: Backend = {
  load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) return JSON.parse(saved) as AppData;
    } catch { /* sem armazenamento: segue com o exemplo */ }
    return sample();
  },
  save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
  },
};

let data = local.load();
const listeners = new Set<() => void>();
function commit(next: AppData): boolean {
  data = next;
  listeners.forEach(l => l());
  return local.save(next);
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const useData = () => useSyncExternalStore(subscribe, () => data);
export const newId = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

const upsert = <T extends { id: string }>(list: T[], item: T) => (list.some(x => x.id === item.id) ? list.map(x => (x.id === item.id ? item : x)) : [...list, item]);
export const actions = {
  savePerson: (p: Person) => commit({ ...data, people: upsert(data.people, p) }),
  saveDemand: (d: Demand) => commit({ ...data, demands: upsert(data.demands, d) }),
  removeDemand: (id: string) => commit({ ...data, demands: data.demands.filter(d => d.id !== id) }),
  saveEvent: (e: EventItem, change: (d: Demand[]) => Demand[] = d => d) => commit({ ...data, events: upsert(data.events, e), demands: change(data.demands) }),
  removeEvent: (id: string) => commit({ ...data, events: data.events.filter(e => e.id !== id), demands: data.demands.filter(d => d.eventId !== id) }),
  /** Cancela um convite que ninguém usou; o que estava com a pessoa volta para quem cancelou. */
  removeInvited: (id: string, heir: string) => { const own = (x: string) => (x === id ? heir : x); return commit({ people: data.people.filter(p => p.id !== id || !p.invited), events: data.events.map(e => { const { [id]: _gone, ...roles } = e.roles; return { ...e, roles }; }), demands: data.demands.map(d => ({ ...d, ownerId: own(d.ownerId), askedBy: own(d.askedBy) })) }); },
  reset: () => commit(sample()),
};
