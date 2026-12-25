import acampamento from '../assets/acampamento.jpg';
import acampamentoSoft from '../assets/acampamento-soft.jpg';
import congresso from '../assets/congresso.jpg';
import congressoSoft from '../assets/congresso-soft.jpg';
import vigilia from '../assets/vigilia.jpg';
import vigiliaSoft from '../assets/vigilia-soft.jpg';
import virada from '../assets/virada.jpg';
import viradaSoft from '../assets/virada-soft.jpg';
import { addDays, toIso } from '../domain/dates';
import { buildDemands, PATTERNS } from '../domain/patterns';
import type { AppData, EventItem, Status } from '../domain/types';

export const COVERS = [virada, congresso, vigilia];

/** Pessoas e eventos inventados, só para mostrar o app em uso. Nomes reais nunca entram no código. */
export function sample(now = new Date()): AppData {
  const today = toIso(now);
  const people: AppData['people'] = [
    { id: 'caio', name: 'Caio', role: 'produz', admin: true, notify: true },
    { id: 'livia', name: 'Lívia', role: 'pede', admin: false, notify: true },
    { id: 'otavio', name: 'Otávio', role: 'pede', admin: false, notify: true },
    { id: 'helena', name: 'Helena', role: 'acompanha', admin: false, notify: false },
    { id: 'marta', name: 'Marta', role: 'acompanha', admin: false, notify: false },
  ];
  const ev = (id: string, name: string, inDays: number, time: string, place: string, cover: string, soft: string, roles: EventItem['roles'] = {}): EventItem =>
    ({ id, name, date: addDays(today, inDays), time, place, cover, soft, lead: 2, roles });
  const events = [
    ev('virada', 'Culto da Virada', 7, '22:00', 'Templo principal', virada, viradaSoft),
    ev('congresso', 'Congresso Teen', 26, '19:00', 'Auditório', congresso, congressoSoft, { helena: 'aprova', marta: 'aprova' }),
    ev('vigilia', 'Noite de Vigília', 36, '23:00', 'Capela', vigilia, vigiliaSoft),
    ev('acampamento', 'Acampamento', 58, '08:00', 'Sítio Recanto', acampamento, acampamentoSoft),
  ];
  let n = 0;
  const id = () => `ex${n++}`;
  const progress: Record<string, Status[]> = { virada: ['pronto', 'pronto', 'fazendo', 'fazer'], congresso: ['aprovacao', 'aprovacao', 'fazendo'] };
  const demands = events.flatMap(e => {
    const list = buildDemands(e, PATTERNS[0]!, today, { ownerId: 'caio', askedBy: 'livia' }, '19:00', id);
    return list.map((d, i) => ({ ...d, status: progress[e.id]?.[i] ?? d.status }));
  });
  demands.push(
    { id: id(), eventId: 'virada', title: 'Carrossel do que levar', kind: 'carrossel', date: addDays(today, 3), time: '12:00', status: 'fazer', ownerId: 'otavio', askedBy: 'livia', note: 'Cinco telas: roupa branca, família, água, Bíblia e convidado.', link: '', refs: ['https://www.instagram.com/reel/exemplo/', 'https://www.youtube.com/watch?v=exemplo'] },
    { id: id(), eventId: 'congresso', title: 'Fotos do último congresso', kind: 'foto', date: addDays(today, 6), time: '18:00', status: 'fazendo', ownerId: 'otavio', askedBy: 'caio', note: '', link: '' },
  );
  return { people, invites: [], events, demands };
}
