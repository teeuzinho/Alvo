/** Envia os lembretes. Roda no GitHub Actions. O registro é público: nunca imprimir nome, evento nem erro cru. */
import { createSign } from 'node:crypto';
import webpush from 'web-push';
import { pushKeys } from './chave.mjs';
import { notices } from './lembretes.ts';

const SITE = 'https://teeuzinho.github.io/Alvo/', secret = process.env.FIREBASE_KEY, test = process.env.TESTE === 'true';
if (!secret) { console.log('Sem chave: nada a enviar.'); process.exit(0); }
const { account, publicKey, privateKey } = pushKeys(secret), base = `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents`;
webpush.setVapidDetails(SITE, publicKey, privateKey);

async function login() {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000), head = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3000 })}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${createSign('RSA-SHA256').update(head).sign(account.private_key, 'base64url')}` }) });
  if (!r.ok) throw Error(`login ${r.status}`); return (await r.json()).access_token;
}
const token = await login(), call = (path, init = {}) => fetch(base + path, { ...init, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' } });
const read = v => ('mapValue' in v ? fields(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values ?? []).map(read) : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : Object.values(v)[0]), fields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, read(v)]));
async function all(name) {
  const out = []; let page = '';
  do { const r = await call(`/${name}?pageSize=300${page && `&pageToken=${encodeURIComponent(page)}`}`); if (!r.ok) throw Error(`leitura ${r.status}`); const j = await r.json(); out.push(...(j.documents ?? []).map(d => ({ ...fields(d.fields), id: d.name.split('/').at(-1) }))); page = j.nextPageToken ?? ''; } while (page);
  return out;
}
const names = ['members', 'events', 'shifts', 'crew', 'answers', 'demands', 'devices'], world = Object.fromEntries(await Promise.all(names.map(async n => [n, await all(n)])));
const part = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
const list = test ? world.members.filter(m => m.admin).map(m => ({ key: `teste_${Date.now()}_${m.id}`, uid: m.id, title: 'Os avisos do Daybreak estão funcionando', body: 'Este é um teste. Você recebe assim um dia antes e no dia da escala.' })) : notices({ day: `${part.year}-${part.month}-${part.day}`, min: +part.hour * 60 + +part.minute }, world);

let sent = 0, off = 0, failed = 0, noDevice = 0;
for (const n of list) {
  const device = world.devices.find(d => d.id === n.uid), tokens = (device?.tokens ?? []).filter(t => typeof t === 'string');
  if (!tokens.length) { noDevice++; continue; }
  // Reserva antes de enviar: se duas rodadas se cruzarem, só uma envia.
  const claim = await call(`/sent?documentId=${encodeURIComponent(n.key)}`, { method: 'POST', body: JSON.stringify({ fields: { at: { timestampValue: new Date().toISOString() } } }) });
  if (claim.status === 409) continue; if (!claim.ok) { failed++; continue; }
  let ok = 0, broken = 0; const dead = [];
  for (const t of tokens) try { await webpush.sendNotification(JSON.parse(t), JSON.stringify({ title: n.title, body: n.body, tag: n.key }), { TTL: 6 * 3600, urgency: 'high', timeout: 15000 }); ok++; } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) dead.push(t); else broken++; }
  if (dead.length) { off += dead.length; await call(`/devices/${n.uid}?updateMask.fieldPaths=tokens&currentDocument.exists=true`, { method: 'PATCH', body: JSON.stringify({ fields: { tokens: { arrayValue: { values: tokens.filter(t => !dead.includes(t)).map(stringValue => ({ stringValue })) } } } }) }); }
  if (ok) sent++; else { if (broken) failed++; await call(`/sent/${encodeURIComponent(n.key)}`, { method: 'DELETE' }); }
}
console.log(`Avisos: ${sent} enviados, ${noDevice} sem aparelho, ${off} aparelhos antigos, ${failed} falhas.`);
if (failed) process.exitCode = 1;
