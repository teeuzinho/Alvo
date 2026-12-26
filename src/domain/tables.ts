import type { Cell, Column, Row, Table } from './types';

export const TYPE_LABEL: Record<Column['type'], string> = { texto: 'Texto', numero: 'Número', data: 'Data', pessoa: 'Pessoa', opcao: 'Opções', feito: 'Feito ou não', link: 'Link' };
const col = (name: string, type: Column['type'], options?: string[]) => ({ name, type, ...(options ? { options } : {}) });
export const TEMPLATES: { name: string; hint: string; columns: Omit<Column, 'id'>[]; first?: string[] }[] = [
  { name: 'Escala da equipe', hint: 'Quem serve onde, em cada culto', columns: [col('Função', 'texto'), col('Quem', 'pessoa'), col('Dia', 'data'), col('Situação', 'opcao', ['Convidado', 'Confirmado', 'Não pode'])], first: ['Mídia', 'Som', 'Louvor', 'Telão', 'Fotos'] },
  { name: 'Checklist do evento', hint: 'O que não pode faltar no dia', columns: [col('Item', 'texto'), col('Quem', 'pessoa'), col('Até', 'data'), col('Feito', 'feito')], first: ['Microfones e baterias', 'Projetor e cabos', 'Cartões de memória vazios', 'Celular carregado', 'Arte do telão testada'] },
  { name: 'Ideias de conteúdo', hint: 'Guardar antes que se percam', columns: [col('Ideia', 'texto'), col('Formato', 'opcao', ['Arte', 'Carrossel', 'Vídeo', 'Story']), col('Referência', 'link'), col('Etapa', 'opcao', ['Ideia', 'Vamos fazer', 'Feito'])] },
  { name: 'Compras e gastos', hint: 'Soma sozinha', columns: [col('O quê', 'texto'), col('Valor', 'numero'), col('Quem', 'pessoa'), col('Pago', 'feito')] },
  { name: 'Em branco', hint: 'Você monta do zero', columns: [col('Nome', 'texto'), col('Anotação', 'texto')] },
];
export const LIMITS = { rows: 300, columns: 12 };
export const empty = (c: Column): Cell => (c.type === 'feito' ? false : '');
export const rowsOf = (t: Table, rows: Row[]) => rows.filter(r => r.tableId === t.id).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
export const money = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
/** Aceita 1.234,50 e 1234.5. */
export function toNumber(text: string): number | '' {
  const t = text.trim().replace(/[R$\s]/g, ''), n = Number(/,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t);
  return t && Number.isFinite(n) ? n : '';
}
/** Resumo de uma coluna: soma dos números ou quantos estão feitos. */
export function footer(c: Column, rows: Row[]): string {
  if (c.type === 'numero') return `Total ${money(rows.reduce((s, r) => s + (typeof r.cells[c.id] === 'number' ? r.cells[c.id] as number : 0), 0))}`;
  if (c.type === 'feito') return `${rows.filter(r => r.cells[c.id] === true).length} de ${rows.length}`;
  return '';
}
export function sortRows(rows: Row[], c: Column, down: boolean): Row[] {
  const k = (r: Row) => { const v = r.cells[c.id]; return v === undefined || v === '' ? null : v; };
  return [...rows].sort((a, b) => { const x = k(a), y = k(b); if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true }); return down ? -d : d; });
}
