import { addDays, daysUntil, hour, longDate } from './dates';
import type { CrewPerson, EventItem, Shift, Slot } from './types';

/** Funções mais comuns na mídia, com o que se espera de cada uma. O texto pode mudar em cada escala. */
export const TASKS: Record<string, string> = {
  Câmera: 'Chegar antes, conferir bateria e cartão, e combinar os enquadramentos.',
  Fotos: 'Registrar chegada, louvor, palavra e momentos da galera.',
  Stories: 'Postar durante o evento: chegada, louvor, palavra e bastidores.',
  Telão: 'Testar letras, vídeos e avisos antes de começar.',
  Transmissão: 'Testar internet, som e imagem 30 minutos antes.',
  Som: 'Ligar e testar os microfones, e acompanhar os volumes.',
  Luz: 'Testar as cenas e acompanhar os momentos do evento.',
  Edição: 'Separar os melhores momentos e entregar o vídeo do que rolou.',
};
/** Todas as funções conhecidas: as comuns, as da equipe e as que já entraram em alguma escala. */
export const allTasks = (crew: CrewPerson[], shifts: Shift[]) => [...new Set([...Object.keys(TASKS), ...crew.flatMap(c => c.tasks), ...shifts.flatMap(s => s.slots.map(x => x.task))])];
/** Reaproveita a última explicação escrita para a função. */
export function todoFor(task: string, shifts: Shift[], events: EventItem[]): string {
  const day = (s: Shift) => events.find(e => e.id === s.id)?.date ?? '';
  return [...shifts].sort((a, b) => day(b).localeCompare(day(a))).flatMap(s => s.slots).find(x => x.task === task && x.todo)?.todo ?? TASKS[task] ?? '';
}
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
export const message = (e: EventItem, url: string) => `Escala definida! ${e.name}, ${longDate(e.date).toLowerCase()}, às ${hour(e.time)}. Olhem lá no aplicativo: ${url}`;
export const PASS_DAYS = 90;
export const passEnd = (today: string) => addDays(today, PASS_DAYS);
