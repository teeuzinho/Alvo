import { daysUntil, hour, relativeDay } from './dates';
import type { Demand, EventItem, Person, Status } from './types';
import { byWhen, can, dueDate, isLate, isReady } from './workflow';

export interface Summary {
  total: number;
  pending: number;
  late: number;
  counts: Record<Status, number>;
  /** Entregas por dia para não atrasar nada. */
  pace: number;
  next?: Demand;
  message: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Maior acúmulo do caminho: se 6 artes vencem em 2 dias, o ritmo é 3 por dia. */
export function requiredPace(dues: string[], today: string): number {
  const sorted = [...dues].sort();
  return sorted.reduce((max, due, i) => Math.max(max, Math.ceil((i + 1) / Math.max(1, daysUntil(due, today) + 1))), 0);
}

export function summarize(event: EventItem, all: Demand[], me: Person, today: string): Summary {
  const list = all.filter(d => d.eventId === event.id).sort(byWhen), open = list.filter(d => !isReady(d));
  const counts: Summary['counts'] = { fazer: 0, fazendo: 0, aprovacao: 0, pronto: 0, postado: 0 };
  list.forEach(d => { counts[d.status]++; });
  const late = list.filter(d => isLate(d, event, today)), pace = requiredPace(open.map(d => dueDate(d, event)), today);
  const viewer = !can.createDemand(me, event), airing = list.find(d => d.status !== 'postado' && daysUntil(d.date, today) >= 0), waiting = list.filter(d => d.status === 'aprovacao');
  const next = can.approve(me, event) && waiting[0] ? waiting[0] : viewer ? airing : late.find(d => d.status !== 'aprovacao') ?? open.find(d => d.status !== 'aprovacao') ?? airing;
  let message: string;
  if (!list.length) message = 'Nenhuma demanda por aqui ainda.';
  else if (counts.postado === list.length) message = 'Tudo no ar. Missão cumprida.';
  else if (can.approve(me, event) && waiting.length) message = `${plural(waiting.length, 'arte espera', 'artes esperam')} a sua aprovação.`;
  else if (viewer) message = airing ? `O próximo post sai ${relativeDay(airing.date, today)} às ${hour(airing.time)}.` : 'Nenhum post programado daqui para a frente.';
  else if (late.length) message = `${plural(late.length, 'demanda passou', 'demandas passaram')} do prazo. Comece por ela${late.length === 1 ? '' : 's'}.`;
  else if (!open.length) message = 'Artes prontas. Agora é só postar no dia.';
  else if (pace > 1) message = `Para chegar em dia, entregue ${pace} por dia.`;
  else message = `Você está no prazo. A próxima entrega é ${relativeDay(dueDate(open.reduce((a, b) => (dueDate(b, event) < dueDate(a, event) ? b : a)), event), today)}.`;
  return { total: list.length, pending: open.length, late: late.length, counts, pace, ...(next ? { next } : {}), message };
}
