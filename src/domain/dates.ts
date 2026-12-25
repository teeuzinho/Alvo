const pad = (n: number) => String(n).padStart(2, '0');
export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Meio-dia local: evita que fuso ou horário de verão troquem o dia. */
export function parse(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export const isIso = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && toIso(parse(s)) === s;
export function addDays(iso: string, n: number): string {
  const d = parse(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}
export const daysUntil = (iso: string, today: string) => Math.round((parse(iso).getTime() - parse(today).getTime()) / 864e5);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const longDate = (iso: string) => cap(parse(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
export const dayMonth = (iso: string) => parse(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
export const weekday = (iso: string) => parse(iso).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
export const dayNumber = (iso: string) => parse(iso).getDate();
export const hour = (time: string) => time.replace(/^0/, '').replace(':00', 'h').replace(/:(\d\d)$/, 'h$1');

export function countdown(iso: string, today: string): string {
  const n = daysUntil(iso, today);
  if (n > 1) return `Faltam ${n} dias`;
  if (n === 1) return 'É amanhã';
  if (n === 0) return 'É hoje';
  return n === -1 ? 'Foi ontem' : `Foi há ${-n} dias`;
}
export function relativeDay(iso: string, today: string): string {
  const n = daysUntil(iso, today);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return n > 1 && n < 7 ? parse(iso).toLocaleDateString('pt-BR', { weekday: 'long' }) : dayMonth(iso);
}

/** Semanas completas do mês, começando no domingo. */
export function monthDays(month: string): string[] {
  const first = `${month}-01`, start = addDays(first, -parse(first).getDay()), last = parse(first); last.setMonth(last.getMonth() + 1, 0);
  return Array.from({ length: Math.ceil((parse(first).getDay() + last.getDate()) / 7) * 7 }, (_, i) => addDays(start, i));
}
