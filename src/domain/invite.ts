import type { Person, Role } from './types';

/**
 * Convite por link. No site da equipe o link leva só um código de uso único; nome e função ficam no banco,
 * e as regras conferem tudo. No exemplo (localhost) não há banco: nome e função viajam dentro do próprio link.
 */
const ROLES: Role[] = ['produz', 'pede', 'aprova', 'acompanha'];
const KEY = 'convite=';
export const notifies = (r: Role) => r === 'produz' || r === 'pede';

/** Código impossível de adivinhar: 128 bits sorteados pelo aparelho. */
export const inviteCode = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const codeLink = (code: string, base: string) => `${base.split('#')[0]}#${KEY}${code}`;
/** Link da equipe de mídia: um só para o grupo, abre apenas a parte da escala. */
export const groupLink = (code: string, base: string) => `${base.split('#')[0]}#equipe=${code}`;
/** Lê #convite=codigo, #equipe=codigo ou #dono=codigo (só na primeira configuração). */
export function readCode(hash: string): { code: string; kind: 'convite' | 'dono' | 'equipe' } | null {
  const m = /^#(convite|dono|equipe)=([\w-]{20,60})$/.exec(hash);
  return m ? { code: m[2]!, kind: m[1] as 'convite' | 'dono' | 'equipe' } : null;
}

export function inviteLink(p: Person, base: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify([p.id, p.name, p.role]));
  return `${base.split('#')[0]}#${KEY}${btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

/** null: não há convite. 'invalido': o link veio cortado ou alterado. Nunca devolve um administrador. */
export function readInvite(hash: string): Person | 'invalido' | null {
  const raw = hash.replace(/^#/, '');
  if (!raw.startsWith(KEY)) return null;
  try {
    const text = atob(raw.slice(KEY.length).replace(/-/g, '+').replace(/_/g, '/'));
    const [id, name, role] = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(text, c => c.charCodeAt(0)))) as unknown[];
    if (typeof id !== 'string' || !/^[\w-]{1,60}$/.test(id) || typeof name !== 'string' || !name.trim() || name.length > 30 || !ROLES.includes(role as Role)) return 'invalido';
    return { id, name: name.trim(), role: role as Role, admin: false, notify: notifies(role as Role) };
  } catch { return 'invalido'; }
}
