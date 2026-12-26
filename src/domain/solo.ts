import type { Demand, EventItem } from './types';

/** Demanda avulsa: arte ou vídeo que não pertence a evento nenhum. As telas a tratam como um evento sem data. */
export const SOLO_KINDS = ['arte', 'video'] as const;
export const isSolo = (d: Pick<Demand, 'eventId'>) => d.eventId === '';
const COVER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 40"><defs><linearGradient id="g" x2=".7" y2="1"><stop stop-color="#ff9a4d"/><stop offset=".5" stop-color="#ff6d29"/><stop offset="1" stop-color="#8f1f06"/></linearGradient></defs><path fill="url(#g)" d="M0 0h30v40H0z"/><circle cx="21" cy="13" r="6" fill="#ffd9b8"/></svg>')}`;
export const eventOf = (d: Demand, events: EventItem[]): EventItem | undefined => (isSolo(d) ? { id: '', name: 'Avulsa', date: d.date, time: d.time, place: '', cover: COVER, soft: COVER, lead: 0, roles: d.approver ? { [d.approver]: 'aprova' } : {} } : events.find(e => e.id === d.eventId));
