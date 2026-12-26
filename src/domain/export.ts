import { addDays, daysUntil } from './dates';
import type { Demand, EventItem, Person, Row, Table } from './types';
import { eventOf } from './solo';
import { byWhen, dueDate, isReady, STATUS_LABEL } from './workflow';
import { clock, serial, xlsx, type Tone, type XCell } from './xlsx';

/** Demandas no mesmo modelo da planilha "Agenda ministerial": Agenda e Próximos, com as mesmas colunas e cores. */
export function exportAgenda(demands: Demand[], events: EventItem[], people: Person[], today: string) {
  const ev = (d: Demand) => eventOf(d, events), who = (id: string) => people.find(p => p.id === id)?.name ?? '', list = [...demands].sort(byWhen);
  const tone = (d: Demand): Tone => { if (isReady(d)) return 'done'; const n = daysUntil(dueDate(d, ev(d)), today); return n < 0 ? 'late' : n <= 2 ? 'soon' : 'normal'; };
  const rows = list.map((d): XCell[] => { const t = tone(d); return [{ v: d.title, as: 'title', tone: t }, { v: d.link, as: 'link', tone: t }, { v: serial(d.date), as: 'date', tone: t }, { v: clock(d.time), as: 'time', tone: t }, { v: serial(dueDate(d, ev(d))), as: 'due', tone: t }, { v: who(d.ownerId), as: 'center', tone: t }, { v: isReady(d) ? 'Sim' : '', as: 'center', tone: t }, { v: ev(d)?.name ?? '', tone: t }, { v: STATUS_LABEL[d.status], as: 'center', tone: t }]; });
  const open = list.filter(d => !isReady(d)).sort((a, b) => dueDate(a, ev(a)).localeCompare(dueDate(b, ev(b)))), late = open.filter(d => tone(d) === 'late').length, week = open.filter(d => { const x = dueDate(d, ev(d)); return x >= today && x < addDays(today, 7); }).length;
  return xlsx([
    { name: 'Agenda', tab: 'E8571C', widths: [30, 22, 12, 8, 13, 14, 9, 22, 14], head: ['Título', 'Link', 'Dia', 'Hora', 'Entregar até', 'Quem', 'Pronto', 'Evento', 'Situação'], rows, filter: true },
    { name: 'Próximos', tab: '1A0F0A', widths: [32, 14, 14, 22], headAt: 6, heights: { 1: 44, 4: 46 }, head: ['Título', 'Entregar até', 'Quem', 'Evento'], rows: [[{ v: 'O que falta entregar', as: 'huge' }], [], [{ v: 'Pendentes', as: 'small' }, { v: 'Atrasados', as: 'small' }, { v: 'Esta semana', as: 'small' }], [{ v: open.length, as: 'big' }, { v: late, as: 'big', tone: 'late' }, { v: week, as: 'big' }], [], ...open.map((d): XCell[] => { const t = tone(d) === 'late' ? 'late' : 'normal'; return [{ v: d.title, as: 'title', tone: t }, { v: serial(dueDate(d, ev(d))), as: 'due', tone: t }, { v: who(d.ownerId), as: 'center', tone: t }, { v: ev(d)?.name ?? '', tone: t }]; })] },
  ]);
}
export function exportTable(t: Table, rows: Row[], people: Person[]) {
  const done = t.columns.find(c => c.type === 'feito');
  return xlsx([{ name: t.name, tab: 'E8571C', widths: t.columns.map((c, i) => (i === 0 ? 32 : c.type === 'texto' || c.type === 'link' ? 24 : 15)), head: t.columns.map(c => c.name), filter: true, rows: rows.map(r => { const tone: Tone = done && r.cells[done.id] === true ? 'done' : 'normal'; return t.columns.map((c, i): XCell => { const v = r.cells[c.id] ?? ''; if (v === '') return { v: '', tone }; if (c.type === 'feito') return { v: v === true ? 'Sim' : '', as: 'center', tone }; if (c.type === 'data' && typeof v === 'string') return { v: serial(v), as: 'date', tone }; if (c.type === 'numero' && typeof v === 'number') return { v, as: 'number', tone }; if (c.type === 'pessoa') return { v: people.find(p => p.id === v)?.name ?? '', as: 'center', tone }; return { v: String(v), as: i === 0 ? 'title' : c.type === 'link' ? 'link' : c.type === 'opcao' ? 'center' : 'text', tone }; }); }) }]);
}
/** No iPhone abre o compartilhar (Drive, Arquivos, WhatsApp); no resto, baixa. */
export async function hand(data: Uint8Array<ArrayBuffer>, name: string): Promise<boolean> {
  const file = new File([data], `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'planilha'}.xlsx`, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}
