import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { notices, type World } from '../scripts/lembretes';
import { entryOf, google, ics, pack, unpack, type Entry } from '../src/domain/calendar';

const world = (o: Partial<World> = {}): World => ({ members: [{ id: 'u1', role: 'equipe' }, { id: 'u2', role: 'equipe' }, { id: 'p', role: 'produz', notify: true }], events: [{ id: 'e', name: 'Culto', date: '2027-01-10', time: '19:00', place: 'Sede', lead: 2 }], shifts: [{ id: 'e', ready: true, call: '17:30', slots: [{ task: 'Mídia', who: 'm1', jobs: ['Edição', 'Captação'] }, { task: 'Fotografia', who: 'm2' }, { task: 'Mídia', who: 'm3' }] }], crew: [{ id: 'm1', uid: 'u1' }, { id: 'm2', uid: 'u2' }, { id: 'm3', uid: 'saiu' }], answers: [{ eventId: 'e', uid: 'u1', ok: true, date: '2027-01-10' }], demands: [], ...o });
const at = (day: string, h: number, w = world()) => notices({ day, min: h * 60 }, w);
describe('lembretes', () => {
  it('avisa um dia antes e no dia, só quem está no time', () => { const l = at('2027-01-09', 12); expect(l.map(n => n.uid)).toEqual(['u1', 'u2']); expect(l[0]!.title).toBe('Amanhã você está na escala: Culto'); expect(l[0]!.body).toBe('Edição e Captação. Chegar às 17h30, Sede.'); expect(l[1]!.body).toContain('Confirme no app'); expect(at('2027-01-10', 9)[0]!.title).toContain('Hoje'); expect(at('2027-01-10', 9)[0]!.key).not.toBe(l[0]!.key); });
  it('cala fora de hora, depois do começo, no rascunho e para quem não pode', () => { expect(at('2027-01-09', 9)).toEqual([]); expect(at('2027-01-09', 22)).toEqual([]); expect(at('2027-01-10', 18)).toEqual([]); expect(at('2027-01-08', 12)).toEqual([]); const w = world(); w.shifts[0]!.ready = false; expect(at('2027-01-09', 12, w)).toEqual([]); expect(at('2027-01-09', 12, world({ answers: [{ eventId: 'e', uid: 'u1', ok: false, date: '2027-01-10' }] })).map(n => n.uid)).toEqual(['u2']); });
  it('demandas do dia num aviso só', () => { const d = (o = {}) => ({ eventId: 'e', title: 'Arte', date: '2027-01-08', status: 'fazer', ownerId: 'p', ...o }), l = at('2027-01-06', 10, world({ demands: [d(), d({ eventId: '', title: 'Avulsa', date: '2027-01-06' }), d({ status: 'pronto' }), d({ ownerId: 'u1' })] })); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ uid: 'p', title: '2 demandas para entregar hoje', body: 'Arte, Avulsa' }); });
});
describe('agenda do celular', () => {
  const e: Entry = { id: 'e1', title: 'Escala: Culto; a, b', date: '2026-12-31', time: '22:30', place: 'Sede', text: 'Captação\nCamiseta preta '.repeat(6) };
  it('tem os dois lembretes, vira o ano e respeita o formato', () => { const t = ics(e); expect(t).toContain('DTSTART:20261231T223000\r\nDTEND:20270101T013000'); expect(t).toContain('TRIGGER:-P1D'); expect(t).toContain('TRIGGER:-PT2H'); expect(t).toContain('SUMMARY:Escala: Culto\\; a\\, b'); for (const l of t.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75); expect(google(e)).toContain('dates=20261231T223000%2F20270101T013000'); });
  it('vai e volta pelo endereço e recusa lixo', () => { expect(unpack(pack(e))).toEqual({ ...e, text: e.text.slice(0, 900) }); for (const x of ['#agenda=', '#agenda=%7B%7D', '#agenda={"title":"x","date":"hoje","time":"19:00"}']) expect(unpack(x)).toBeNull(); });
  it('usa a hora de chegar', () => { expect(entryOf({ event: { id: 'e', name: 'Culto', date: '2027-01-10', time: '19:00', place: '', cover: '', soft: '', lead: 2, roles: {} }, shift: { id: 'e', ready: true, call: '17:30', note: 'Preto', slots: [] }, slots: [{ id: 's', task: 'Mídia', who: 'm', todo: '', jobs: ['Edição'] }] })).toMatchObject({ time: '17:30', text: 'Edição\nPreto' }); });
});
describe('chave dos avisos', () => {
  it('é sempre a mesma, e o segredo ruim não vaza no erro', () => {
    const key = JSON.stringify({ private_key: generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey, client_email: 'x@y', project_id: 'z' });
    const run = (s: string) => execFileSync('node', ['--input-type=module', '-e', "import { pushKeys } from './scripts/chave.mjs'; import w from 'web-push'; try { const k = pushKeys(process.env.K); w.setVapidDetails('https://x.y', k.publicKey, k.privateKey); console.log(k.publicKey); } catch (e) { console.log(e.message); }"], { env: { ...process.env, K: s } }).toString().trim();
    expect(run(key)).toMatch(/^[\w-]{87}$/); expect(run(key)).toBe(run(`\n${key} `)); expect(run('segredo-colado-errado')).not.toContain('segredo-colado');
  });
});
