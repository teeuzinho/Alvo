import { useSyncExternalStore } from 'react';
import { CLOUD } from './mode';

export type Account =
  | { kind: 'carregando' }
  | { kind: 'fora' }
  | { kind: 'semlugar'; email: string; name: string }
  | { kind: 'dentro'; uid: string }
  | { kind: 'erro'; text: string };
export type Pass = { name: string } | 'usado' | 'venceu' | 'invalido';

/** O que as telas de entrada precisam; quem cumpre é cloud.ts, carregado só no site publicado. */
export interface Door {
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  /** Credencial curta da pessoa, para a ponte do Drive conferir quem é. */
  token(): Promise<string | undefined>;
  look(code: string, group?: boolean): Promise<Pass>;
  join(name: string, code: string, kind: 'convite' | 'dono' | 'equipe'): Promise<void>;
}
let account: Account = { kind: 'carregando' };
const listeners = new Set<() => void>();
export const setAccount = (a: Account) => { account = a; listeners.forEach(l => l()); };
export const useAccount = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => account);
/** As telas que dependem das regras novas do banco só aparecem quando elas já foram publicadas. */
let extras: boolean | null = CLOUD ? null : true;
export const setExtras = (on: boolean) => { if (extras === on) return; extras = on; listeners.forEach(l => l()); };
export const useExtras = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => extras);
/** O mesmo para a equipe de mídia, a escala e a demanda avulsa. */
let crewOn: boolean | null = CLOUD ? null : true;
export const setCrewOn = (on: boolean) => { if (crewOn === on) return; crewOn = on; listeners.forEach(l => l()); };
export const useCrewOn = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => crewOn);
export const door: { current: Door | null } = { current: null };
