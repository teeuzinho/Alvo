import { addDays, daysUntil } from './dates';
import type { Demand, EventItem, Kind } from './types';

/** Pacote de comunicação: o que um evento costuma precisar além da contagem. `offset` são os dias antes; negativo é depois. */
export interface Piece { title: string; kind: Kind; offset: number; note: string }
export const KIT: Piece[] = [
  { title: 'Identidade visual', kind: 'arte', offset: 30, note: 'Cores, fontes, logo do evento e modelos para o resto das artes.' },
  { title: 'Cartaz oficial', kind: 'arte', offset: 25, note: 'Nome, dia, hora, local e quem ministra.' },
  { title: 'Vídeo de lançamento', kind: 'video', offset: 24, note: 'Até 30 segundos. O nome do evento aparece nos 3 primeiros.' },
  { title: 'Texto para o WhatsApp', kind: 'arte', offset: 21, note: 'Texto curto com dia, hora, local e link. Serve para grupos e líderes.' },
  { title: 'Carrossel com tudo que precisa saber', kind: 'carrossel', offset: 14, note: 'O que é, para quem, quando, onde, o que levar e como participar.' },
  { title: 'Convite em vídeo com a liderança', kind: 'video', offset: 10, note: 'Gravado em pé, com legenda.' },
  { title: 'Story com enquete', kind: 'arte', offset: 7, note: 'Pergunta simples: "Você vem?" ou "Quem você vai trazer?"' },
  { title: 'Arte para o telão', kind: 'arte', offset: 7, note: 'Deitada, 1920 x 1080, com letra grande.' },
  { title: 'Lembrete para a equipe e voluntários', kind: 'arte', offset: 3, note: 'Horário de chegada, função e contato de cada um.' },
  { title: 'Cobertura ao vivo nos Stories', kind: 'video', offset: 0, note: 'Chegada, louvor, palavra e bastidores.' },
  { title: 'Fotos do evento', kind: 'foto', offset: -1, note: 'Escolher as 10 melhores. Conferir autorização de imagem dos adolescentes.' },
  { title: 'Vídeo do que rolou', kind: 'video', offset: -2, note: 'Melhores momentos, até 45 segundos.' },
  { title: 'Agradecimento e próximo passo', kind: 'arte', offset: -3, note: 'Agradecer quem veio e convidar para o próximo encontro.' },
];
export const pieceDate = (p: Piece, e: EventItem) => addDays(e.date, -p.offset);
export const available = (e: EventItem, demands: Demand[], today: string) => KIT.map(p => ({ ...p, date: pieceDate(p, e), has: demands.some(d => d.eventId === e.id && d.title === p.title) })).map(p => ({ ...p, past: daysUntil(p.date, today) < 0 }));
export const buildKit = (pieces: Piece[], e: EventItem, owner: string, me: string, newId: () => string): Demand[] =>
  pieces.map(p => ({ id: newId(), eventId: e.id, title: p.title, kind: p.kind, date: pieceDate(p, e), time: '19:00', status: 'fazer', ownerId: owner, askedBy: me, note: p.note, link: '', offset: p.offset, kit: true }));
