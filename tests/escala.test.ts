import { describe, expect, it } from 'vitest';
import { coming, duties, message, months, previous, answerOf } from '../src/domain/scale';
import { eventOf } from '../src/domain/solo';
import type { CrewPerson, Demand, EventItem, Person, Shift } from '../src/domain/types';
import { can, flow } from '../src/domain/workflow';

const ev = (id: string, date: string): EventItem => ({ id, name: id, date, time: '19:00', place: '', cover: '', soft: '', lead: 2, roles: {} });
const events = [ev('a', '2026-12-20'), ev('b', '2027-01-10'), ev('c', '2027-02-10')], crew: CrewPerson[] = [{ id: 'm1', name: 'Nina', tasks: [], uid: 'u1' }, { id: 'm2', name: 'Davi', tasks: [], uid: '' }];
const shift = (id: string, ready: boolean, who: string, todo = ''): Shift => ({ id, ready, call: '', note: '', slots: [{ id: id + who, task: 'Fotos', who, todo }] });
describe('escala', () => {
  it('mostra só o que é da pessoa e já foi definido', () => { const s = [shift('a', true, 'm1'), shift('b', true, 'm1'), shift('c', false, 'm1')]; expect(duties('u1', crew, s, events).map(d => d.event.id)).toEqual(['a', 'b']); expect(coming(duties('u1', crew, s, events), '2027-01-01').map(d => d.event.id)).toEqual(['b']); expect(duties('', crew, s, events).length).toBe(0); });
  it('repete a anterior; resposta vale só para aquele dia', () => { const s = [shift('a', true, 'm1', 'velho'), shift('b', true, 'm2', 'novo')]; expect(previous(events[2]!, s, events)!.e.id).toBe('b'); const a = [{ id: 'b_u1', eventId: 'b', uid: 'u1', ok: true, why: '', date: '2027-01-10' }]; expect(answerOf(events[1]!, 'u1', a)?.ok).toBe(true); expect(answerOf({ ...events[1]!, date: '2027-01-11' }, 'u1', a)).toBeUndefined(); expect(answerOf(events[1]!, '', a)).toBeUndefined(); });
  it('agenda por mês e aviso do grupo sem nome de ninguém', () => { expect(months(events, '2027').map(m => m.month)).toEqual(['2027-01', '2027-02']); expect(message(events[1]!, 'https://x')).toBe('Escala definida! b, domingo, 10 de janeiro, às 19h. Olhem lá no aplicativo e confirmem: https://x'); });
  it('avulsa só passa por aprovação quando alguém foi escolhido', () => {
    const people: Person[] = [{ id: 'p', name: 'P', role: 'produz', admin: false, notify: true }, { id: 'l', name: 'L', role: 'acompanha', admin: false, notify: false }], d: Demand = { id: 'd', eventId: '', title: 'x', kind: 'arte', date: '2027-01-05', time: '19:00', status: 'aprovacao', ownerId: 'p', askedBy: 'p', note: '', link: '' };
    expect(flow(eventOf(d, events)!, people)).not.toContain('aprovacao'); const e = eventOf({ ...d, approver: 'l' }, events)!; expect(can.approve(people[1]!, e)).toBe(true); expect(can.setStatus(people[0]!, e, d, 'pronto', people)).toBe(false);
  });
});
