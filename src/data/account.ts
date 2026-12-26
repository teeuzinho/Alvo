import { useSyncExternalStore } from 'react';
import { CLOUD } from './mode';

export type Account =
  | { kind: 'carregando' }
  | { kind: 'fora' }
  | { kind: 'semlugar'; email: string; name: string; ask: 'aberto' | 'fechado' | 'esperando' | 'convite' }
  | { kind: 'dentro'; uid: string }
  | { kind: 'erro'; text: string };
export type Pass = { name: string } | 'usado' | 'venceu' | 'invalido';

/** O que as telas de entrada precisam; quem cumpre é cloud.ts, carregado só no site publicado. */
export interface Door {
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  /** Credencial curta da pessoa, para a ponte do Drive conferir quem é. */
  token(): Promise<string | undefined>;
  /** Aparelhos da própria pessoa que recebem avisos. */
  devices(edit: (list: string[]) => string[]): Promise<void>;
  look(code: string): Promise<Pass>;
  /** Pede para entrar no time. Quem administra aprova. */
  ask(name: string): Promise<void>;
  join(name: string, code: string, kind: 'convite' | 'dono'): Promise<void>;
}
let account: Account = { kind: 'carregando' };
const listeners = new Set<() => void>();
export const setAccount = (a: Account) => { account = a; listeners.forEach(l => l()); };
export const useAccount = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => account);
/** Cada leva de telas novas só aparece quando as regras do banco que ela usa já foram publicadas. */
function flag(): [(on: boolean) => void, () => boolean | null] {
  let value: boolean | null = CLOUD ? null : true;
  return [on => { if (value !== on) { value = on; listeners.forEach(l => l()); } }, () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => value)];
}
/** Prévia, observações e planilhas. */
export const [setExtras, useExtras] = flag();
/** Time, escala e demanda avulsa. */
export const [setCrewOn, useCrewOn] = flag();
/** Cadastro com aprovação e confirmação de presença. */
export const [setJoinOn, useJoinOn] = flag();
export const door: { current: Door | null } = { current: null };
