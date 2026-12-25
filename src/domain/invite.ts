import type { Person, Role } from './types';

/**
 * Convite por link. Nesta versão, nome e função viajam dentro do próprio link, sem segredo nenhum:
 * serve para testar o caminho. Na etapa 2 o link leva só um código de uso único e a função
 * é conferida no servidor, então mexer no link não dá acesso a ninguém.
 */
const ROLES: Role[] = ['produz', 'pede', 'aprova', 'acompanha'];
const KEY = 'convite=';
export const notifies = (r: Role) => r === 'produz' || r === 'pede';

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
