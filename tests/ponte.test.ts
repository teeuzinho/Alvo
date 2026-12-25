import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

// O script da ponte rodando contra um Google de mentira, para provar quem pode o quê.
type F = { id: string; name: string; mimeType: string; parents: string[]; appProperties: Record<string, string>; trashed?: boolean; size?: number };
type Req = { method?: string; payload?: string | number[]; headers?: Record<string, string> };
const field = (v: unknown): object => (typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, field(x)])) } });
const TOKENS: Record<string, string> = { ['dona'.padEnd(24, '.')]: 'u1', ['bia'.padEnd(24, '.')]: 'u2', ['lider'.padEnd(24, '.')]: 'u3', ['estranho'.padEnd(24, '.')]: 'u9' }, tk = (n: string) => n.padEnd(24, '.');
const DOCS: Record<string, object> = { 'members/u1': { name: 'Dona', role: 'produz', admin: true }, 'members/u2': { name: 'Bia', role: 'pede', admin: false }, 'members/u3': { name: 'Líder', role: 'acompanha', admin: false }, 'events/ev': { name: 'Culto', roles: {} }, 'events/ev2': { name: 'Outro', roles: { u3: 'produz', u2: 'acompanha' } } };
let files: F[], shared: string[], sent: number[], total: number, meta: F, seen: string[], ask: (p: object) => Record<string, any>;

beforeEach(() => {
  files = []; shared = []; sent = []; seen = []; let n = 0;
  const reply = (code: number, body: unknown = '', headers = {}) => ({ getResponseCode: () => code, getContentText: () => (typeof body === 'string' ? body : JSON.stringify(body)), getHeaders: () => headers });
  const fetch = (url: string, o: Req = {}) => {
    seen.push(url); const u = new URL(url), json = () => JSON.parse(String(o.payload)), bearer = o.headers?.Authorization?.slice(7) ?? '', m = (o.method ?? 'get').toLowerCase();
    if (u.hostname === 'identitytoolkit.googleapis.com') { const id = TOKENS[json().idToken]; return id ? reply(200, { users: [{ localId: id }] }) : reply(400); }
    if (u.hostname === 'firestore.googleapis.com') { const path = u.pathname.split('/documents/')[1]!, uid = TOKENS[bearer]; if (!uid || !DOCS[`members/${uid}`]) return reply(403); return DOCS[path] ? reply(200, { fields: (field(DOCS[path]) as any).mapValue.fields }) : reply(404); }
    if (url.startsWith('https://www.googleapis.com/upload/')) {
      if (m === 'post') { meta = { ...json(), id: `arquivo-${++n}-0123` }; total = Number(o.headers!['X-Upload-Content-Length']); sent = []; return reply(200, '', { Location: 'https://www.googleapis.com/upload/drive/v3/files?upload_id=1' }); }
      const r = /bytes (\*|(\d+)-(\d+))\/(\d+)/.exec(o.headers!['Content-Range']!)!; if (r[1] !== '*') { if (Number(r[2]) !== sent.length) return reply(400, 'fora de ordem'); sent.push(...(o.payload as number[])); }
      if (sent.length === total) { if (!files.includes(meta)) files.push(Object.assign(meta, { size: total })); return reply(200, meta); } return reply(308, '', sent.length ? { Range: `bytes=0-${sent.length - 1}` } : {});
    }
    if (bearer !== 'dono-do-drive') return reply(401);
    const id = u.pathname.split('/files/')[1]?.split('/')[0];
    if (u.pathname.endsWith('/permissions')) { shared.push(id!); return reply(200, {}); }
    if (m === 'post') { const f = { ...json(), id: `pasta-${++n}-0123456` }; files.push(f); return reply(200, f); }
    if (id) { const f = files.find(x => x.id === id); if (!f) return reply(404); if (m === 'patch') Object.assign(f, json()); return reply(200, f); }
    const q = u.searchParams.get('q')!, prop = /key='(\w+)' and value='([\w-]+)'/.exec(q), parent = /^'([\w-]+)' in parents/.exec(q);
    return reply(200, { files: files.filter(f => !f.trashed && (prop ? f.appProperties?.[prop[1]!] === prop[2] : f.parents?.includes(parent![1]!))) });
  };
  const box: Record<string, any> = { UrlFetchApp: { fetch }, ScriptApp: { getOAuthToken: () => 'dono-do-drive' }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Utilities: { base64Decode: (s: string) => [...Buffer.from(s, 'base64')] }, console: { error() {} }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t: string) => ({ t, setMimeType() { return this; } }) } };
  vm.createContext(box); vm.runInContext(readFileSync('ponte/Code.gs', 'utf8'), box);
  ask = p => JSON.parse(box.doPost({ postData: { contents: JSON.stringify({ event: 'ev', ...p }) } }).t);
});
const send = (who: string, text = 'olá mundo', event = 'ev') => { const total = Buffer.byteLength(text), { session } = ask({ op: 'start', token: tk(who), event, name: '../a/b.mp4', mime: 'video/mp4', size: total }); return ask({ op: 'part', token: tk(who), event, session, total, start: 0, data: Buffer.from(text).toString('base64') }).file; };

describe('ponte do Drive', () => {
  it('barra quem não é da equipe antes de tocar no Drive', () => {
    for (const token of ['', 'falso-falso-falso-falso', tk('estranho')]) for (const op of ['list', 'start', 'trash']) expect(ask({ op, token, name: 'a', size: 1, id: 'arquivo-1-0123' }).error).toMatch(/Entre de novo|não está na equipe/);
    expect(files).toEqual([]); expect(seen.some(u => u.includes('www.googleapis.com'))).toBe(false);
  });
  it('guarda na pasta certa, compartilha só a do evento e lembra quem enviou', () => {
    const f = send('bia'); expect(f).toMatchObject({ name: '.. a b.mp4', by: 'Bia', mine: true, size: 10 });
    const [root, folder] = files; expect([root!.name, folder!.name, folder!.parents, shared]).toEqual(['Daybreak', 'Culto', [root!.id], [folder!.id]]);
    expect(ask({ op: 'list', token: tk('lider') }).files).toMatchObject([{ id: f.id, by: 'Bia', mine: false }]); send('dona'); expect(files.filter(x => x.name === 'Culto')).toHaveLength(1);
  });
  it('quem só acompanha vê e não envia; o papel do evento manda', () => {
    expect(ask({ op: 'start', token: tk('lider'), name: 'a', size: 1 }).error).toMatch(/acompanha/); expect(ask({ op: 'list', token: tk('lider') })).toEqual({ folder: '', files: [] }); expect(files).toEqual([]);
    expect(send('lider', 'x', 'ev2').by).toBe('Líder'); expect(ask({ op: 'start', event: 'ev2', token: tk('bia'), name: 'a', size: 1 }).error).toMatch(/acompanha/);
  });
  it('retoma o envio de onde parou', () => {
    const { session } = ask({ op: 'start', token: tk('bia'), name: 'v', size: 6 }), p = { token: tk('bia'), session, total: 6 };
    expect(ask({ ...p, op: 'where' })).toEqual({ next: 0 }); expect(ask({ ...p, op: 'part', start: 0, data: 'YWJj' })).toEqual({ next: 3 }); expect(ask({ ...p, op: 'where' })).toEqual({ next: 3 }); expect(ask({ ...p, op: 'part', start: 3, data: 'ZGVm' }).file.name).toBe('v');
    expect(ask({ ...p, op: 'where', session: 'https://evil.com/?https://www.googleapis.com/upload/drive/v3/files?' }).error).toBe('Envio inválido');
  });
  it('apaga só o que é seu, e nunca fora da pasta do evento', () => {
    const a = send('dona'), b = send('bia'), other = send('dona', 'z', 'ev2'); expect(ask({ op: 'trash', token: tk('bia'), id: a.id }).error).toMatch(/Só quem enviou/); expect(ask({ op: 'trash', token: tk('dona'), id: other.id }).error).toMatch(/não é deste evento/);
    expect(ask({ op: 'trash', token: tk('bia'), id: b.id })).toEqual({ ok: true }); expect(ask({ op: 'trash', token: tk('dona'), id: a.id })).toEqual({ ok: true }); expect(files.find(f => f.id === a.id)!.trashed).toBe(true);
  });
  it('não vaza detalhes de erro', () => { const { session } = ask({ op: 'start', token: tk('bia'), name: 'v', size: 6 }); expect(ask({ op: 'part', token: tk('bia'), session, total: 6, start: 3, data: 'YWJj' }).error).toBe('A ponte do Drive falhou. Tente de novo.'); });
});
