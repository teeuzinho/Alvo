import { diff } from '../src/data/diff';
import { codeLink, inviteCode, inviteLink, readCode, readInvite } from '../src/domain/invite';
import { cleanLink, describe as about, packLinks, unpackLinks } from '../src/domain/refs';
import { describe, expect, it } from 'vitest';
import { addDays, countdown, hour, isIso, monthDays, relativeDay } from '../src/domain/dates';
import { applyCountdown, buildDemands, moveWithEvent, PATTERNS } from '../src/domain/patterns';
import type { Demand, EventItem, Person } from '../src/domain/types';
import { requiredPace, summarize } from '../src/domain/summary';
import { can, dueDate, flow, isLate, releaseStuck } from '../src/domain/workflow';

const today = '2026-12-24';
const caio: Person = { id: 's', name: 'Caio', role: 'produz', admin: true, notify: true };
const livia: Person = { id: 'l', name: 'Lívia', role: 'pede', admin: false, notify: true };
const helena: Person = { id: 'c', name: 'Helena', role: 'acompanha', admin: false, notify: false };
const people = [caio, livia, helena];
const ev: EventItem = { id: 'e', name: 'X', date: '2027-01-20', time: '19:00', place: '', cover: '', soft: '', lead: 2, roles: {} };
const evAprova = { ...ev, roles: { c: 'aprova' as const } };
const full = PATTERNS[0]!;
let n = 0;
const make = (e = ev) => buildDemands(e, full, today, { ownerId: 's', askedBy: 'l' }, '19:00', () => `d${n++}`);
const one = (over: Partial<Demand>): Demand => ({ ...make()[0]!, ...over });

describe('datas', () => {
  it('atravessa mês e ano', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'));
  it('recusa dia que não existe', () => { expect(isIso('2027-02-30')).toBe(false); expect(isIso('2027-02-28')).toBe(true); });
  it('fala como gente', () => {
    expect([countdown('2026-12-29', today), countdown('2026-12-25', today), countdown(today, today)]).toEqual(['Faltam 5 dias', 'É amanhã', 'É hoje']);
    expect([hour('19:00'), hour('09:30'), relativeDay('2026-12-25', today)]).toEqual(['19h', '9h30', 'amanhã']);
  });
});

describe('contagem regressiva', () => {
  it('cria os 10 posts com as datas certas', () => {
    const d = make();
    expect(d.map(x => x.title)).toEqual(['Faltam 25 dias', 'Faltam 20 dias', 'Faltam 15 dias', 'Faltam 10 dias', 'Faltam 5 dias', 'Faltam 4 dias', 'Faltam 3 dias', 'Faltam 2 dias', 'É amanhã', 'É hoje']);
    expect([d[0]!.date, d[9]!.date]).toEqual(['2026-12-26', '2027-01-20']);
  });
  it('pula o que já passou', () => expect(make({ ...ev, date: '2026-12-28' }).map(x => x.title)).toEqual(['Faltam 4 dias', 'Faltam 3 dias', 'Faltam 2 dias', 'É amanhã', 'É hoje']));
  it('muda com o evento, menos o que já foi postado e o avulso', () => {
    const d = make(); d[0]!.status = 'postado'; delete d[1]!.offset;
    const m = moveWithEvent(d, 'e', '2027-01-23');
    expect([m[0]!.date, m[1]!.date, m[2]!.date]).toEqual([d[0]!.date, d[1]!.date, '2027-01-08']);
  });
});

describe('funções por evento', () => {
  it('só tem etapa de aprovação onde alguém aprova', () => { expect(flow(ev, people)).not.toContain('aprovacao'); expect(flow(evAprova, people)).toContain('aprovacao'); });
  it('quem acompanha só vê', () => {
    expect(can.createDemand(helena, ev)).toBe(false);
    for (const s of flow(ev, people)) expect(can.setStatus(helena, ev, one({}), s, people)).toBe(false);
  });
  it('quem aprova libera ou devolve, e só na hora de aprovar', () => {
    const d = one({ status: 'aprovacao' });
    expect(can.setStatus(helena, evAprova, d, 'pronto', people)).toBe(true);
    expect(can.setStatus(helena, evAprova, d, 'fazendo', people)).toBe(true);
    expect(can.setStatus(helena, evAprova, d, 'postado', people)).toBe(false);
    expect(can.setStatus(helena, evAprova, one({ status: 'fazer' }), 'pronto', people)).toBe(false);
  });
  it('nem quem produz pula a aprovação', () => {
    expect(can.setStatus(caio, evAprova, one({ status: 'fazendo' }), 'pronto', people)).toBe(false);
    expect(can.setStatus(caio, evAprova, one({ status: 'pronto' }), 'postado', people)).toBe(true);
    expect(can.setStatus(caio, ev, one({ status: 'fazendo' }), 'pronto', people)).toBe(true);
  });
  it('quem pede cria demanda e só avança o que é seu', () => {
    expect(can.createDemand(livia, ev)).toBe(true);
    expect(can.setStatus(livia, ev, one({ ownerId: 's' }), 'fazendo', people)).toBe(false);
    expect(can.setStatus(livia, ev, one({ ownerId: 'l' }), 'fazendo', people)).toBe(true);
  });
  it('desligar a aprovação não deixa nada preso', () => expect(releaseStuck([one({ status: 'aprovacao' })], ev, people)[0]!.status).toBe('fazendo'));
});

describe('prazos', () => {
  it('arte vence antes do post', () => expect(dueDate(one({ date: '2026-12-28' }), ev)).toBe('2026-12-26'));
  it('atrasa quando a arte não ficou pronta ou o post não saiu', () => {
    expect(isLate(one({ date: '2026-12-25' }), ev, today)).toBe(true);
    expect(isLate(one({ date: '2026-12-25', status: 'pronto' }), ev, today)).toBe(false);
    expect(isLate(one({ date: '2026-12-23', status: 'pronto' }), ev, today)).toBe(true);
    expect(isLate(one({ date: '2026-12-23', status: 'postado' }), ev, today)).toBe(false);
  });
});

describe('painel do evento', () => {
  it('calcula o ritmo pelo maior aperto', () => {
    expect(requiredPace([], today)).toBe(0);
    expect(requiredPace(['2026-12-25', '2026-12-25', '2026-12-25', '2026-12-25', '2027-01-30'], today)).toBe(2);
    expect(requiredPace(['2026-12-20', '2026-12-24'], today)).toBe(2);
  });
  it('conta pendências e fala com cada pessoa', () => {
    const d = make(); d[0]!.status = 'pronto'; d[1]!.status = 'fazendo';
    const s = summarize(ev, d, caio, today);
    expect([s.total, s.pending, s.late, s.counts.pronto]).toEqual([10, 9, 0, 1]); expect(s.message).toContain('no prazo'); expect(s.next?.title).toBe('Faltam 20 dias');
    expect(summarize(ev, d, helena, today).message).toBe('O próximo post sai sábado às 19h.');
    d[1]!.status = 'aprovacao'; const a = summarize(evAprova, d, helena, today); expect(a.message).toBe('1 arte espera a sua aprovação.'); expect(a.next?.id).toBe(d[1]!.id);
  });
  it('avisa atraso e comemora o fim', () => {
    const d = make(); d[0]!.date = today; expect(summarize(ev, d, caio, today).message).toBe('1 demanda passou do prazo. Comece por ela.');
    d.forEach(x => { x.status = 'postado'; }); expect(summarize(ev, d, caio, today).message).toContain('Tudo no ar'); expect(summarize(ev, [], caio, today).total).toBe(0);
  });
});

describe('convite', () => {
  const p: Person = { id: 'abc-1', name: 'Zoé Ção', role: 'pede', admin: true, notify: false };
  const hash = (x: unknown) => '#convite=' + btoa(JSON.stringify(x));
  it('leva nome e função e nunca cria administrador', () => expect(readInvite(new URL(inviteLink(p, 'https://x.io/a/#velho')).hash)).toEqual({ ...p, admin: false, notify: true }));
  it('recusa link cortado ou alterado', () => {
    expect(readInvite('')).toBeNull(); expect(readInvite('#intro')).toBeNull();
    for (const h of ['#convite=', '#convite=%%', hash(['a', 'Bia', 'dono']), hash(['a', ' ', 'pede']), hash(['../x', 'Bia', 'pede']), hash({})]) expect(readInvite(h)).toBe('invalido');
  });
});

describe('gravações no banco', () => {
  const ev1: EventItem = { id: 'e', name: 'A', date: '2027-01-01', time: '19:00', place: '', cover: 'c', soft: 's', lead: 2, roles: {} };
  const base = { people: [], invites: [], events: [ev1], demands: [{ ...one({}), id: 'd', adjust: 'x' }], notes: [], tables: [], rows: [], crew: [], shifts: [], requests: [], signupClosed: false, answers: [] };
  it('manda só o que mudou', () => {
    expect(diff(base, base)).toEqual([]);
    expect(diff(base, { ...base, events: [{ ...ev1, name: 'B' }] })).toEqual([{ do: 'update', at: ['events', 'e'], data: { name: 'B' } }]);
    expect(diff(base, { ...base, events: [{ ...ev1, cover: 'z' }] })).toEqual([{ do: 'update', at: ['covers', 'e'], data: { cover: 'z' } }]);
    const { adjust: _, ...d } = base.demands[0]!; expect(diff(base, { ...base, demands: [d], notes: [], tables: [], rows: [], crew: [], shifts: [], requests: [], signupClosed: false, answers: [] })).toEqual([{ do: 'update', at: ['demands', 'd'], data: { adjust: undefined } }]);
    expect(diff(base, { ...base, events: [], demands: [], notes: [], tables: [], rows: [], crew: [], shifts: [], requests: [], signupClosed: false, answers: [] }).map(o => o.do)).toEqual(['delete', 'delete', 'delete']);
  });
  it('código de convite é longo, único e lido de volta', () => {
    const a = inviteCode(); expect(a).toMatch(/^[\w-]{22}$/); expect(a).not.toBe(inviteCode());
    expect(readCode(new URL(codeLink(a, 'https://x.io/#velho')).hash)).toEqual({ code: a, kind: 'convite' }); expect(readCode('#dono=' + a)?.kind).toBe('dono'); expect(readCode('#equipe=' + a)).toBeNull(); expect(readCode('#convite=curto')).toBeNull();
  });
});

describe('contagem personalizada', () => {
  const plan = { days: [12, 5, 0], titles: { 5: ' Falta pouco ', 0: '' }, time: '12:30' };
  it('cria, renomeia e apaga só o que não começou', () => {
    const d = make(); d[0]!.status = 'pronto'; const extra = one({ id: 'solto', offset: undefined }), r = applyCountdown([...d, extra], ev, plan, today, 's', () => `n${n++}`);
    expect(r.map(x => [x.offset, x.title, x.time])).toEqual([[25, 'Faltam 25 dias', '19:00'], [5, 'Falta pouco', '12:30'], [0, 'É hoje', '12:30'], [undefined, extra.title, '19:00'], [12, 'Faltam 12 dias', '12:30']]);
    expect(applyCountdown(r, ev, plan, today, 's', () => 'x')).toEqual(r);
  });
});
describe('referências', () => {
  it('aproveita o link no meio do texto e recusa o resto', () => {
    expect(cleanLink('Olha isso! https://www.instagram.com/reel/AbC/?igsh=xyz')).toBe('https://www.instagram.com/reel/AbC/'); expect(cleanLink('youtu.be/abc?si=1&t=9')).toBe('https://youtu.be/abc?t=9'); expect(cleanLink('http://site.com/a')).toBe('https://site.com/a');
    for (const x of ['javascript:alert(1)', 'oi tudo bem', '', 'https://a@b.com/x', 'data:text/html,x']) expect(cleanLink(x)).toBeNull();
    expect([about('https://www.instagram.com/p/x/').detail, about('https://evilinstagram.com/').name]).toEqual(['Post', 'evilinstagram.com']);
  });
  it('vai e volta do banco sem perder nada', () => { for (const [a, r] of [['', ['https://a.com/']], ['https://arte.com/x', ['https://a.com/', 'https://b.com/']]] as const) expect(unpackLinks(packLinks(a, [...r]))).toEqual({ link: a, refs: r }); expect(unpackLinks(packLinks('https://a.com/'))).toEqual({ link: 'https://a.com/' }); expect(unpackLinks('')).toEqual({ link: '' }); });
});
describe('calendário', () => { it('fecha semanas de domingo a sábado', () => { const d = monthDays('2027-02'); expect([d.length, d[0], d.at(-1)]).toEqual([35, '2027-01-31', '2027-03-06']); expect(monthDays('2026-02')).toHaveLength(28); }); });
