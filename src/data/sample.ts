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
    { id: 'nina', name: 'Nina', role: 'equipe', admin: false, notify: false },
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
  const pick = demands.find(d => d.eventId === 'congresso' && d.status === 'aprovacao')!;
  const notes = [{ id: 'ob1', demandId: pick.id, by: 'livia', text: 'O horário mudou para 19h, já está certo na segunda tela.', at: now.getTime() - 54e5 }, { id: 'ob2', demandId: pick.id, by: 'caio', text: 'Troquei a foto da capa. Vê se ficou melhor.', at: now.getTime() - 18e5 }];
  const tables = [{ id: 'escala', name: 'Escala da Virada', by: 'caio', columns: [{ id: 'a', name: 'Função', type: 'texto' as const }, { id: 'b', name: 'Quem', type: 'pessoa' as const }, { id: 'c', name: 'Dia', type: 'data' as const }, { id: 'd', name: 'Situação', type: 'opcao' as const, options: ['Convidado', 'Confirmado', 'Não pode'] }] }, { id: 'gastos', name: 'Gastos do Congresso', by: 'caio', columns: [{ id: 'a', name: 'O quê', type: 'texto' as const }, { id: 'b', name: 'Valor', type: 'numero' as const }, { id: 'c', name: 'Pago', type: 'feito' as const }] }];
  const day = addDays(today, 7), row = (tableId: string, order: number, cells: AppData['rows'][number]['cells']) => ({ id: `${tableId}${order}`, tableId, order, cells });
  const rows = [row('escala', 1, { a: 'Mídia', b: 'caio', c: day, d: 'Confirmado' }), row('escala', 2, { a: 'Telão', b: 'otavio', c: day, d: 'Convidado' }), row('escala', 3, { a: 'Fotos', b: 'livia', c: day, d: 'Confirmado' }), row('escala', 4, { a: 'Som', b: '', c: day, d: 'Convidado' }), row('gastos', 1, { a: 'Banner de 2 metros', b: 180, c: true }), row('gastos', 2, { a: 'Pulseiras', b: 245.5, c: false }), row('gastos', 3, { a: 'Impressão dos crachás', b: 90, c: false })];
  demands.push({ id: id(), eventId: '', title: 'Arte de aniversariantes', kind: 'arte', date: addDays(today, 4), time: '09:00', status: 'fazer', ownerId: 'caio', askedBy: 'livia', note: 'Com os nomes do mês.', link: '', material: 'https://drive.google.com/drive/folders/exemplo' });
  const crew = [{ id: 'm1', name: 'Nina', tasks: ['Fotografia'], uid: 'nina' }, { id: 'm2', name: 'Davi', tasks: ['Mídia'], uid: 'davi' }, { id: 'm3', name: 'Ester', tasks: ['Mídia', 'Fotografia'], uid: '' }, { id: 'm4', name: 'Caio', tasks: ['Mídia'], uid: 'caio' }];
  const shifts = [{ id: 'virada', ready: true, call: '18:00', note: 'Todo mundo de camiseta preta.', slots: [{ id: 's1', task: 'Fotografia', who: 'm1', todo: 'Chegada, louvor e bastidores.', jobs: ['Captação'] }, { id: 's2', task: 'Mídia', who: 'm2', todo: '', jobs: ['Captação', 'Edição'] }, { id: 's3', task: 'Mídia', who: 'm3', todo: '', jobs: ['Carrossel'] }] }, { id: 'congresso', ready: false, call: '', note: '', slots: [{ id: 's4', task: 'Fotografia', who: 'm1', todo: '', jobs: ['Captação'] }, { id: 's5', task: 'Mídia', who: '', todo: '' }] }];
  const answers = [{ id: 'virada_davi', eventId: 'virada', uid: 'davi', ok: false, why: 'Vou viajar', date: events[0]!.date }];
  return { people, invites: [], events, demands, notes, tables, rows, crew, shifts, requests: [{ id: 'tito', name: 'Tito', email: 'tito@exemplo.com' }], signupClosed: false, answers };
}
