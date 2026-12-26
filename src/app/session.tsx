import { createContext, useContext, useEffect, useState } from 'react';
import { toIso } from '../domain/dates';
import type { Demand, Person } from '../domain/types';

export interface Session { me: Person; today: string; openEvent: (id: string, art?: HTMLElement | null) => void; openDemand: (d: Demand) => void; review: (d: Demand) => void; newDemand: (eventId?: string, date?: string) => void }
export const SessionContext = createContext<Session | null>(null);
export function useSession(): Session { const s = useContext(SessionContext); if (!s) throw Error('Sessão ausente'); return s; }

/** O dia muda sozinho quando o app volta para a tela. */
export function useToday() {
  const [day, set] = useState(() => toIso(new Date()));
  useEffect(() => { const f = () => set(toIso(new Date())); document.addEventListener('visibilitychange', f); const t = setInterval(f, 60000); return () => { document.removeEventListener('visibilitychange', f); clearInterval(t); }; }, []);
  return day;
}
const KEY = 'daybreak-eu';
export const readMe = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const writeMe = (id: string | null) => { try { id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY); } catch { /* segue só nesta visita */ } };
