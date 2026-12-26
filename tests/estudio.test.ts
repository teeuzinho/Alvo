import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diff } from '../src/data/diff';
import { exportAgenda, exportTable } from '../src/domain/export';
import { available, buildKit, KIT } from '../src/domain/kit';
import { applyCountdown } from '../src/domain/patterns';
import { footer, sortRows, toNumber } from '../src/domain/tables';
import type { AppData, Demand, EventItem, Person, Row, Table } from '../src/domain/types';
import { serial } from '../src/domain/xlsx';

const ev: EventItem = { id: 'e', name: 'Culto & <festa>', date: '2027-01-20', time: '19:00', place: '', cover: '', soft: '', lead: 2, roles: {} }, today = '2027-01-01';
const people: Person[] = [{ id: 'p', name: 'Caio', role: 'produz', admin: true, notify: true }];
let n = 0; const id = () => `k${n++}`;
const table: Table = { id: 't', name: 'Gastos: [2027]', by: 'p', columns: [{ id: 'a', name: 'O quê', type: 'texto' }, { id: 'b', name: 'Valor', type: 'numero' }, { id: 'c', name: 'Pago', type: 'feito' }, { id: 'd', name: 'Dia', type: 'data' }] };
const rows: Row[] = [{ id: 'r1', tableId: 't', order: 1, cells: { a: 'Banner "grande"', b: 180.5, c: true, d: '2027-01-10' } }, { id: 'r2', tableId: 't', order: 2, cells: { a: '=1+1', b: '', c: false, d: '' } }];

describe('pacote de comunicação', () => {
  it('datas seguem o evento e o que passou fica marcado', () => { const l = available(ev, [], today); expect(l.find(p => p.title === 'Cobertura ao vivo nos Stories')!.date).toBe('2027-01-20'); expect(l.find(p => p.title === 'Agradecimento e próximo passo')!.date).toBe('2027-01-23'); expect(l.find(p => p.title === 'Identidade visual')!.past).toBe(true); });
  it('não repete e a contagem não apaga o pacote', () => { const ds = buildKit(KIT.slice(5, 8), ev, 'p', 'p', id); expect(available(ev, ds, today).filter(p => p.has)).toHaveLength(3); const after = applyCountdown(ds, ev, { days: [1], titles: {}, time: '19:00' }, today, 'p', id); expect(after.filter(d => d.kit)).toHaveLength(3); });
});
describe('planilhas', () => {
  it('entende número do jeito brasileiro e soma', () => { expect(toNumber('R$ 1.234,50')).toBe(1234.5); expect(toNumber('12.5')).toBe(12.5); expect(toNumber('abc')).toBe(''); expect(footer(table.columns[1]!, rows)).toBe('Total 180,50'); expect(footer(table.columns[2]!, rows)).toBe('1 de 2'); });
  it('ordena deixando vazio no fim', () => { expect(sortRows(rows, table.columns[1]!, false).map(r => r.id)).toEqual(['r1', 'r2']); expect(sortRows(rows, table.columns[1]!, true).map(r => r.id)).toEqual(['r1', 'r2']); });
  it('grava só a célula que mudou', () => { const base: AppData = { people, invites: [], events: [], demands: [], notes: [], tables: [table], rows, crew: [], shifts: [], requests: [], signupClosed: false, answers: [] }; expect(diff(base, { ...base, rows: [rows[0]!, { ...rows[1]!, cells: { ...rows[1]!.cells, b: 9 } }] })).toEqual([{ do: 'update', at: ['rows', 'r2'], data: { 'cells.b': 9 } }]); });
});
describe('exportar', () => {
  it('dia vira número de planilha', () => { expect(serial('2027-01-01')).toBe(46388); expect(serial('1900-03-01')).toBe(61); });
  it('gera um .xlsx que abre', () => {
    const d = (o: Partial<Demand>): Demand => ({ id: id(), eventId: 'e', title: 'Arte', kind: 'arte', date: '2027-01-08', time: '19:30', status: 'fazer', ownerId: 'p', askedBy: 'p', note: '', link: '', ...o });
    mkdirSync('test-results', { recursive: true });
    writeFileSync('test-results/agenda.xlsx', exportAgenda([d({ title: 'Convite & cia' }), d({ status: 'pronto', link: 'https://a.b/c' }), d({ title: 'Atrasada', date: '2027-01-02' })], [ev], people, today)); writeFileSync('test-results/tabela.xlsx', exportTable(table, rows, people));
    for (const f of ['agenda', 'tabela']) expect(execFileSync('unzip', ['-t', `test-results/${f}.xlsx`]).toString()).toContain('No errors');
  });
});
