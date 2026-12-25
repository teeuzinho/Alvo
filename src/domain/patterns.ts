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
