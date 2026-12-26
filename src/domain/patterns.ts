import { addDays, daysUntil } from './dates';
import type { Demand, EventItem, Pattern } from './types';

export const countdownTitle = (n: number) => (n === 0 ? 'É hoje' : n === 1 ? 'É amanhã' : `Faltam ${n} dias`);
const count = (...days: number[]) => days.map(offset => ({ offset, title: countdownTitle(offset) }));

export const PATTERNS: Pattern[] = [
  { id: 'completa', name: 'Contagem completa', items: count(25, 20, 15, 10, 5, 4, 3, 2, 1, 0) },
  { id: 'semana', name: 'Só a semana', items: count(5, 4, 3, 2, 1, 0) },
  { id: 'rapida', name: 'Evento rápido', items: count(7, 3, 1, 0) },
  { id: 'vazio', name: 'Sem contagem', items: [] },
];

/** Itens do padrão que ainda cabem no calendário: datas que já passaram ficam de fora. */
export const usableItems = (pattern: Pattern, eventDate: string, today: string) =>
  pattern.items.filter(i => daysUntil(addDays(eventDate, -i.offset), today) >= 0);

export function buildDemands(event: EventItem, pattern: Pattern, today: string, who: { ownerId: string; askedBy: string }, time: string, newId: () => string): Demand[] {
  return usableItems(pattern, event.date, today).map(i => ({
    id: newId(), eventId: event.id, title: i.title, kind: 'arte', date: addDays(event.date, -i.offset), time,
    status: 'fazer', ownerId: who.ownerId, askedBy: who.askedBy, note: '', link: '', offset: i.offset,
  }));
}

/** Mudou o dia do evento: tudo que veio de padrão e ainda não saiu muda junto. */
export const moveWithEvent = (demands: Demand[], eventId: string, newDate: string): Demand[] =>
  demands.map(d => (d.eventId === eventId && d.offset !== undefined && d.status !== 'postado' ? { ...d, date: addDays(newDate, -d.offset) } : d));

/** Contagem personalizada: dias escolhidos, textos próprios e hora dos posts. */
export interface Plan { days: number[]; titles: Record<number, string>; time: string }
export const custom = (p: Plan): Pattern => ({ id: 'minha', name: 'Personalizada', items: [...new Set(p.days)].sort((a, b) => b - a).map(offset => ({ offset, title: p.titles[offset]?.trim() || countdownTitle(offset) })) });

/** Ajusta a contagem de um evento que já existe. O que já começou nunca é apagado nem renomeado. */
export function applyCountdown(demands: Demand[], event: EventItem, plan: Plan, today: string, me: string, newId: () => string): Demand[] {
  const want = new Map(custom(plan).items.map(i => [i.offset, i.title])), have = new Set<number>();
  const kept = demands.flatMap(d => {
    if (d.eventId !== event.id || d.offset === undefined || d.kit) return [d];
    if (d.status !== 'fazer') { have.add(d.offset); return [d]; }
    const title = want.get(d.offset);
    if (!title || have.has(d.offset)) return [];
    have.add(d.offset); return [title === d.title && plan.time === d.time ? d : { ...d, title, time: plan.time }];
  });
  const fresh = { ...custom(plan), items: custom(plan).items.filter(i => !have.has(i.offset)) };
  return [...kept, ...buildDemands(event, fresh, today, { ownerId: me, askedBy: me }, plan.time, newId)];
}
