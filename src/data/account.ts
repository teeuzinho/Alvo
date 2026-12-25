import { useSyncExternalStore } from 'react';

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
  look(code: string): Promise<Pass>;
  join(name: string, code: string, owner: boolean): Promise<void>;
}
let account: Account = { kind: 'carregando' };
const listeners = new Set<() => void>();
export const setAccount = (a: Account) => { account = a; listeners.forEach(l => l()); };
export const useAccount = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => account);
export const door: { current: Door | null } = { current: null };
