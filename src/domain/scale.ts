import { daysUntil, hour, longDate } from './dates';
import type { Answer, CrewPerson, EventItem, Shift, Slot } from './types';

/** As duas funções do time e o que cada pessoa pode ficar responsável por fazer. */
export const TASKS = ['Mídia', 'Fotografia'];
export const JOBS = ['Edição', 'Captação', 'Carrossel'];
export const jobsOf = (s: Slot) => (s.jobs?.length ? s.jobs.join(' e ') : '');
export const answerOf = (event: EventItem, uid: string, answers: Answer[]) => (uid ? answers.find(a => a.eventId === event.id && a.uid === uid && a.date === event.date) : undefined);
export const blankShift = (id: string): Shift => ({ id, ready: false, call: '', note: '', slots: [] });
/** A escala anterior mais próxima deste evento, para repetir. */
export const previous = (event: EventItem, shifts: Shift[], events: EventItem[]) => shifts.filter(s => s.id !== event.id && s.slots.length).map(s => ({ s, e: events.find(e => e.id === s.id) })).filter((x): x is { s: Shift; e: EventItem } => !!x.e && x.e.date <= event.date).sort((a, b) => b.e.date.localeCompare(a.e.date))[0];
export const crewOf = (uid: string, crew: CrewPerson[]) => crew.filter(c => c.uid === uid);

export interface Duty { event: EventItem; shift: Shift; slots: Slot[] }
/** Onde a pessoa está escalada. Rascunho não aparece para ninguém. */
export function duties(uid: string, crew: CrewPerson[], shifts: Shift[], events: EventItem[]): Duty[] {
  const ids = new Set(crewOf(uid, crew).map(c => c.id));
  return shifts.filter(s => s.ready).flatMap(shift => { const event = events.find(e => e.id === shift.id), slots = shift.slots.filter(x => ids.has(x.who)); return event && slots.length ? [{ event, shift, slots }] : []; }).sort((a, b) => a.event.date.localeCompare(b.event.date));
}
export const coming = (list: Duty[], today: string) => list.filter(d => daysUntil(d.event.date, today) >= 0);
export const months = (events: EventItem[], year: string) => Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map(m => ({ month: m, events: events.filter(e => e.date.startsWith(m)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)) })).filter(m => m.events.length);
export const message = (e: EventItem, url: string) => `Escala definida! ${e.name}, ${longDate(e.date).toLowerCase()}, às ${hour(e.time)}. Olhem lá no aplicativo e confirmem: ${url}`;
