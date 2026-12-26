import type { Duty } from './scale';
import { jobsOf } from './scale';

/** O que vai para a agenda do celular. Chega também pelo endereço, então tudo é conferido antes de usar. */
export interface Entry { id: string; title: string; date: string; time: string; place: string; text: string }
const pad = (n: number) => String(n).padStart(2, '0');

export function entryOf(d: Duty): Entry {
  const what = [...new Set(d.slots.map(s => jobsOf(s) || s.task))].join(' e ');
  return { id: d.event.id, title: `Escala: ${d.event.name}`, date: d.event.date, time: d.shift.call || d.event.time, place: d.event.place, text: [what, ...d.slots.map(s => s.todo), d.shift.note].filter(Boolean).join('\n') };
}
export const pack = (e: Entry) => `#agenda=${encodeURIComponent(JSON.stringify(e))}`;
export function unpack(hash: string): Entry | null {
  try {
    const v = JSON.parse(decodeURIComponent(hash.replace(/^#agenda=/, ''))) as Record<string, unknown>, t = (k: string, n: number) => (typeof v[k] === 'string' ? (v[k] as string).slice(0, n) : '');
    const e = { id: t('id', 80), title: t('title', 120), date: t('date', 10), time: t('time', 5), place: t('place', 120), text: t('text', 900) };
    return e.title && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && /^\d{2}:\d{2}$/.test(e.time) ? e : null;
  } catch { return null; }
}
/** Início e fim no horário do lugar, sem fuso: 18h é 18h no celular da pessoa. */
function span(e: Entry): [string, string] {
  const [y, m, d] = e.date.split('-').map(Number), [h, min] = e.time.split(':').map(Number), f = (x: Date) => `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00`, at = Date.UTC(y!, m! - 1, d!, h!, min!);
  return [f(new Date(at)), f(new Date(at + 3 * 36e5))];
}
const esc = (s: string) => s.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
/** O formato pede linhas de até 75 bytes. */
function fold(line: string): string {
  const out: string[] = []; let now = '', size = 0;
  for (const c of line) { const n = new TextEncoder().encode(c).length; if (size + n > 73) { out.push(now); now = ' '; size = 1; } now += c; size += n; }
  return [...out, now].join('\r\n');
}
/** Compromisso com dois lembretes: um dia antes e duas horas antes. */
export function ics(e: Entry, stamp = new Date()): string {
  const [from, to] = span(e), alarm = (t: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-${t}`, 'END:VALARM'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daybreak//Escala//PT', 'BEGIN:VEVENT', `UID:${esc(e.id)}@daybreak`, `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${esc(e.title)}`, ...(e.place ? [`LOCATION:${esc(e.place)}`] : []), ...(e.text ? [`DESCRIPTION:${esc(e.text)}`] : []), ...alarm('P1D'), ...alarm('PT2H'), 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
export const google = (e: Entry) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: span(e).join('/'), ctz: 'America/Sao_Paulo', location: e.place, details: e.text })}`;
