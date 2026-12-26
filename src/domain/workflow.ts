import { addDays, daysUntil } from './dates';
import type { Demand, EventItem, Person, Role, Status } from './types';

export const ROLE_LABEL: Record<Role, string> = { produz: 'Produz', pede: 'Pede', aprova: 'Aprova', acompanha: 'Acompanha', equipe: 'Equipe de mídia' };
export const STAFF: Exclude<Role, 'equipe'>[] = ['produz', 'pede', 'aprova', 'acompanha'];
export const isStaff = (p: Person) => p.role !== 'equipe';
export const isMaker = (p: Person) => p.admin || p.role === 'produz' || p.role === 'pede';
export const STATUS_LABEL: Record<Status, string> = { fazer: 'A fazer', fazendo: 'Fazendo', aprovacao: 'Para aprovar', pronto: 'Pronto', postado: 'Postado' };
export const KIND_LABEL = { arte: 'Arte', video: 'Vídeo', carrossel: 'Carrossel', foto: 'Fotos' } as const;

export const roleIn = (p: Person, e?: EventItem): Role => (e && e.roles[p.id]) || p.role;
export const approvers = (e: EventItem, people: Person[]) => people.filter(p => roleIn(p, e) === 'aprova');
export const needsApproval = (e: EventItem, people: Person[]) => approvers(e, people).length > 0;

/** A etapa de aprovação só existe nos eventos em que alguém aprova. */
export const flow = (e: EventItem, people: Person[]): Status[] =>
  needsApproval(e, people) ? ['fazer', 'fazendo', 'aprovacao', 'pronto', 'postado'] : ['fazer', 'fazendo', 'pronto', 'postado'];

export const can = {
  createEvent: (p: Person) => p.admin,
  editEvent: (p: Person) => p.admin,
  createDemand: (p: Person, e?: EventItem) => p.admin || ['produz', 'pede'].includes(roleIn(p, e)),
  approve: (p: Person, e: EventItem) => roleIn(p, e) === 'aprova',
  /** Quem produz mexe em tudo; quem pede mexe no que é responsabilidade sua. */
  work: (p: Person, e: EventItem, d: Demand) => p.admin || roleIn(p, e) === 'produz' || (roleIn(p, e) === 'pede' && d.ownerId === p.id),
  setStatus(p: Person, e: EventItem, d: Demand, to: Status, people: Person[]): boolean {
    if (!flow(e, people).includes(to)) return false;
    if (can.approve(p, e) && d.status === 'aprovacao' && (to === 'pronto' || to === 'fazendo')) return true;
    if (!can.work(p, e, d)) return false;
    // Com aprovação ligada, ninguém pula a etapa: "pronto" e "postado" dependem do sim de quem aprova.
    if (needsApproval(e, people) && (to === 'pronto' || to === 'postado')) return d.status === 'pronto' || d.status === 'postado';
    return true;
  },
};

export const dueDate = (d: Demand, e?: EventItem) => addDays(d.date, -(e?.lead ?? 2));
export const isReady = (d: Demand) => d.status === 'pronto' || d.status === 'postado';
export const isLate = (d: Demand, e: EventItem | undefined, today: string) =>
  d.status !== 'postado' && (daysUntil(d.date, today) < 0 || (!isReady(d) && daysUntil(dueDate(d, e), today) < 0));

export const byWhen = (a: Demand, b: Demand) => (a.date + a.time).localeCompare(b.date + b.time);
export const upcoming = (events: EventItem[], today: string) =>
  events.filter(e => daysUntil(e.date, today) >= 0).sort((a, b) => a.date.localeCompare(b.date));

/** Se alguém deixa de aprovar, nada pode ficar preso esperando aprovação. */
export function releaseStuck(demands: Demand[], e: EventItem, people: Person[]): Demand[] {
  if (needsApproval(e, people)) return demands;
  return demands.map(d => (d.eventId === e.id && d.status === 'aprovacao' ? { ...d, status: 'fazendo' as const } : d));
}
