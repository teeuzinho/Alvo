import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, query, setDoc, serverTimestamp, Timestamp, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Roda no simulador oficial: npm run test:nuvem
const OWNER = 'TROQUE-PELO-CODIGO-DE-DONO', apps: FirebaseApp[] = [], soon = (days: number) => Timestamp.fromMillis(Date.now() + days * 864e5);
const no = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: 'permission-denied' });
const code = (n: string) => n.padEnd(22, 'x');
type Who = { db: Firestore; uid: string };
async function as(name: string, signed = true): Promise<Who> {
  const app = initializeApp({ projectId: 'demo-daybreak', apiKey: 'x' }, `${name}-${apps.length}`), db = getFirestore(app); apps.push(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8080); if (!signed) return { db, uid: '' };
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  return { db, uid: (await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: name, email: `${name}@exemplo.com`, email_verified: true })))).user.uid };
}
const claimOwner = (w: Who, invite: string) => { const b = writeBatch(w.db); b.set(doc(w.db, 'members', w.uid), { name: 'Dona', role: 'produz', admin: true, notify: true, invite }); b.set(doc(w.db, 'setup', 'owner'), { uid: w.uid }); return b.commit(); };
const invite = (w: Who, c: string, role: string, days = 7) => setDoc(doc(w.db, 'invites', c), { name: 'Bia', role, by: w.uid, usedBy: null, expires: soon(days) });
const accept = (w: Who, c: string, role: string, admin = false) => { const b = writeBatch(w.db); b.set(doc(w.db, 'members', w.uid), { name: 'Bia', role, admin, notify: true, invite: c }); b.update(doc(w.db, 'invites', c), { usedBy: w.uid }); return b.commit(); };

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('regras do banco', () => {
  let dona: Who, bia: Who, lider: Who, produtor: Who, estranho: Who, anonimo: Who;
  const event = { name: 'Culto', date: '2027-01-10', time: '19:00', place: 'Templo', lead: 2, roles: {} as Record<string, string> };
  const demand = (askedBy: string, ownerId: string, eventId = 'ev') => ({ eventId, title: 'Arte', kind: 'arte', date: '2027-01-08', time: '19:00', status: 'fazer', ownerId, askedBy, note: '', link: '' });
  beforeAll(async () => { [dona, bia, lider, produtor, estranho, anonimo] = await Promise.all([as('dona'), as('bia'), as('lider'), as('produtor'), as('estranho'), as('anonimo', false)]); }, 30000);
  afterAll(() => Promise.all(apps.map(deleteApp)));

  it('só uma pessoa vira dona, e só com o código', async () => {
    await no(claimOwner(estranho, 'chute')); await claimOwner(dona, OWNER); await no(claimOwner(estranho, OWNER));
  });
  it('sem convite ninguém lê nada nem entra', async () => {
    for (const w of [estranho, anonimo]) for (const c of ['members', 'events', 'covers', 'demands', 'invites']) await no(getDocs(collection(w.db, c)));
    await no(setDoc(doc(estranho.db, 'members', estranho.uid), { name: 'X', role: 'pede', admin: false, notify: false, invite: code('nada') }));
    await no(invite(estranho, code('falso'), 'produz'));
  });
  it('convite vale uma vez, com a função escolhida e sem virar administrador', async () => {
    await invite(dona, code('bia'), 'pede'); await no(accept(bia, code('bia'), 'produz')); await no(accept(bia, code('bia'), 'pede', true));
    await accept(bia, code('bia'), 'pede'); await no(accept(estranho, code('bia'), 'pede'));
    await no(updateDoc(doc(dona.db, 'invites', code('bia')), { usedBy: null }));
    await invite(dona, code('lider'), 'acompanha'); await accept(lider, code('lider'), 'acompanha'); await invite(dona, code('prod'), 'produz'); await accept(produtor, code('prod'), 'produz');
    await no(invite(dona, code('eterno'), 'pede', 30)); await invite(dona, code('vencido'), 'pede', -1); await no(accept(estranho, code('vencido'), 'pede'));
    await invite(dona, code('solto'), 'pede'); await no(updateDoc(doc(estranho.db, 'invites', code('solto')), { usedBy: estranho.uid }));
  });
  it('cada um muda só o próprio nome', async () => {
    await updateDoc(doc(bia.db, 'members', bia.uid), { name: 'Bia Lima' }); await no(updateDoc(doc(bia.db, 'members', bia.uid), { admin: true })); await no(updateDoc(doc(bia.db, 'members', bia.uid), { role: 'produz' }));
    await no(updateDoc(doc(bia.db, 'members', lider.uid), { name: 'X' })); await no(deleteDoc(doc(bia.db, 'members', lider.uid))); await no(deleteDoc(doc(dona.db, 'members', dona.uid)));
  });
  it('só quem administra cria evento; todos da equipe leem', async () => {
    const b = writeBatch(dona.db); b.set(doc(dona.db, 'events', 'ev'), event); b.set(doc(dona.db, 'covers', 'ev'), { cover: 'data:image/jpeg;base64,AA', soft: 'data:image/jpeg;base64,AA' });
    for (let i = 0; i < 10; i++) b.set(doc(dona.db, 'demands', `c${i}`), demand(dona.uid, dona.uid)); await b.commit();
    await setDoc(doc(dona.db, 'events', 'ap'), { ...event, roles: { [lider.uid]: 'aprova' } });
    await no(setDoc(doc(bia.db, 'events', 'x'), event)); await no(updateDoc(doc(produtor.db, 'events', 'ev'), { name: 'X' })); expect((await getDocs(collection(lider.db, 'demands'))).size).toBe(10);
    await no(setDoc(doc(dona.db, 'covers', 'x'), { cover: 'https://rastreador.exemplo/a.png', soft: 'data:image/png,' }));
  });
  it('quem pede cria e avança só o que é seu; quem acompanha não mexe', async () => {
    await setDoc(doc(bia.db, 'demands', 'b1'), { ...demand(bia.uid, bia.uid), link: 'https://- https://www.instagram.com/reel/a/ https://youtu.be/b' }); await updateDoc(doc(bia.db, 'demands', 'b1'), { status: 'fazendo' });
    await setDoc(doc(bia.db, 'demands', 'b2'), demand(bia.uid, dona.uid)); await updateDoc(doc(bia.db, 'demands', 'b2'), { title: 'Arte nova' }); await no(updateDoc(doc(bia.db, 'demands', 'b2'), { status: 'pronto' }));
    await no(updateDoc(doc(bia.db, 'demands', 'c0'), { title: 'X' })); await no(setDoc(doc(bia.db, 'demands', 'b3'), demand(dona.uid, bia.uid))); await no(setDoc(doc(lider.db, 'demands', 'l1'), demand(lider.uid, lider.uid)));
    await no(updateDoc(doc(lider.db, 'demands', 'c0'), { status: 'fazendo' })); await no(deleteDoc(doc(lider.db, 'demands', 'c0'))); await no(updateDoc(doc(bia.db, 'demands', 'b1'), { link: 'javascript:alert(1)' }));
    await updateDoc(doc(produtor.db, 'demands', 'c0'), { status: 'pronto' });
  });
  it('com aprovação, ninguém pula o sim da liderança', async () => {
    await setDoc(doc(dona.db, 'demands', 'a1'), demand(dona.uid, dona.uid, 'ap')); const d = (w: Who) => doc(w.db, 'demands', 'a1');
    await no(updateDoc(d(dona), { status: 'pronto' })); await no(updateDoc(d(produtor), { status: 'postado' })); await no(updateDoc(d(lider), { status: 'pronto' }));
    await updateDoc(d(dona), { status: 'aprovacao' }); await no(updateDoc(d(lider), { title: 'X', status: 'pronto' })); await updateDoc(d(lider), { status: 'fazendo', adjust: 'Trocar a data' });
    await updateDoc(d(produtor), { status: 'aprovacao' }); await updateDoc(d(lider), { status: 'pronto' }); await updateDoc(d(dona), { status: 'postado' }); expect((await getDoc(d(bia))).data()!.status).toBe('postado');
  });
  it('prévia, observações e planilhas respeitam a função de cada um', async () => {
    const art = (w: Who, demandId: string, image = 'data:image/jpeg;base64,AA') => ({ demandId, n: 0, image, video: false, by: w.uid }), note = (w: Who, by = w.uid) => ({ demandId: 'a1', by, text: 'Oi', at: serverTimestamp() });
    for (const c of ['arts', 'notes', 'tables', 'rows']) { await no(getDocs(collection(estranho.db, c))); await getDocs(collection(lider.db, c)); }
    await setDoc(doc(produtor.db, 'arts', 'x1'), art(produtor, 'a1')); await setDoc(doc(bia.db, 'arts', 'x2'), art(bia, 'b1')); await no(setDoc(doc(bia.db, 'arts', 'x3'), art(bia, 'a1'))); await no(setDoc(doc(lider.db, 'arts', 'x4'), art(lider, 'a1'))); await no(setDoc(doc(produtor.db, 'arts', 'x5'), art(produtor, 'a1', 'https://fora.exemplo/a.jpg'))); await no(deleteDoc(doc(lider.db, 'arts', 'x1'))); await deleteDoc(doc(dona.db, 'arts', 'x1'));
    await setDoc(doc(lider.db, 'notes', 'n1'), note(lider)); await no(setDoc(doc(bia.db, 'notes', 'n2'), note(bia, lider.uid))); await no(updateDoc(doc(lider.db, 'notes', 'n1'), { text: 'X' })); await no(deleteDoc(doc(bia.db, 'notes', 'n1'))); await no(setDoc(doc(estranho.db, 'notes', 'n3'), note(estranho)));
    const table = (w: Who) => ({ name: 'Escala', columns: [{ id: 'a', name: 'Quem', type: 'texto' }], by: w.uid }), b = writeBatch(bia.db); b.set(doc(bia.db, 'tables', 't1'), table(bia)); for (let i = 0; i < 12; i++) b.set(doc(bia.db, 'rows', `r${i}`), { tableId: 't1', order: i, cells: { a: 'x' } }); await b.commit();
    await updateDoc(doc(produtor.db, 'rows', 'r1'), { 'cells.a': 'y' }); await no(updateDoc(doc(lider.db, 'rows', 'r1'), { 'cells.a': 'z' })); await no(setDoc(doc(bia.db, 'rows', 'solta'), { tableId: 'nada', order: 1, cells: {} })); await no(setDoc(doc(lider.db, 'tables', 't2'), table(lider))); await no(deleteDoc(doc(produtor.db, 'tables', 't1')));
    const d = writeBatch(bia.db); d.delete(doc(bia.db, 'tables', 't1')); for (let i = 0; i < 12; i++) d.delete(doc(bia.db, 'rows', `r${i}`)); await d.commit();
    await setDoc(doc(bia.db, 'devices', bia.uid), { tokens: ['t'], at: serverTimestamp() }); await no(getDoc(doc(dona.db, 'devices', bia.uid)));
  });
  it('time: pede o cadastro, só entra com o sim e só enxerga a escala definida', async () => {
    const nina = await as('nina'), davi = await as('davi'), ask = (w: Who, name = 'Nina', email = `${name.toLowerCase()}@exemplo.com`) => setDoc(doc(w.db, 'requests', w.uid), { name, email, at: serverTimestamp() }), entry = { name: 'Nina', role: 'equipe', admin: false, notify: false }, open = (w: Who, closed: boolean) => setDoc(doc(w.db, 'setup', 'signup'), { closed });
    await no(setDoc(doc(dona.db, 'members', nina.uid), entry)); await no(ask(nina, 'Nina', 'outra@exemplo.com')); await no(setDoc(doc(nina.db, 'requests', davi.uid), { name: 'X', email: 'nina@exemplo.com', at: serverTimestamp() })); await no(setDoc(doc(anonimo.db, 'requests', 'x'), { name: 'X', email: 'x@exemplo.com', at: serverTimestamp() })); await no(open(nina, false)); await open(dona, true); await no(ask(nina)); await open(dona, false); await ask(nina); await ask(davi, 'Davi');
    for (const c of ['events', 'crew', 'shifts', 'answers', 'requests']) await no(getDocs(collection(nina.db, c))); await getDoc(doc(nina.db, 'requests', nina.uid)); await no(getDoc(doc(nina.db, 'requests', davi.uid))); await no(getDocs(collection(produtor.db, 'requests')));
    await no(setDoc(doc(nina.db, 'members', nina.uid), entry)); await no(setDoc(doc(produtor.db, 'members', nina.uid), entry)); await no(setDoc(doc(dona.db, 'members', nina.uid), { ...entry, admin: true }));
    for (const w of [nina, davi]) { const b = writeBatch(dona.db); b.set(doc(dona.db, 'members', w.uid), entry); b.delete(doc(dona.db, 'requests', w.uid)); await b.commit(); } await no(ask(nina));
    for (const c of ['demands', 'arts', 'notes', 'tables', 'rows', 'members', 'invites', 'shifts', 'answers', 'requests']) await no(getDocs(collection(nina.db, c))); await getDocs(collection(nina.db, 'events')); await getDocs(collection(nina.db, 'covers')); await no(getDoc(doc(nina.db, 'demands', 'c0'))); await no(getDoc(doc(nina.db, 'members', dona.uid)));
    const pessoa = (name: string) => ({ name, tasks: ['Fotografia'], uid: '' }); await setDoc(doc(produtor.db, 'crew', 'm1'), pessoa('Nina')); await setDoc(doc(dona.db, 'crew', 'm2'), pessoa('Davi')); await no(setDoc(doc(lider.db, 'crew', 'm3'), pessoa('X')));
    await no(updateDoc(doc(nina.db, 'crew', 'm1'), { uid: nina.uid })); await no(setDoc(doc(davi.db, 'crew', davi.uid), { name: 'Davi', tasks: [], uid: davi.uid })); await updateDoc(doc(produtor.db, 'crew', 'm1'), { uid: nina.uid });
    const shift = { ready: false, call: '18:00', note: '', slots: [{ id: 's', task: 'Fotos', who: 'm1', todo: '' }] }, seen = () => getDocs(query(collection(nina.db, 'shifts'), where('ready', '==', true)));
    await setDoc(doc(produtor.db, 'shifts', 'ev'), shift); await no(setDoc(doc(nina.db, 'shifts', 'ap'), shift)); await no(setDoc(doc(dona.db, 'shifts', 'nada'), shift)); expect((await seen()).size).toBe(0); await no(getDoc(doc(nina.db, 'shifts', 'ev'))); await updateDoc(doc(dona.db, 'shifts', 'ev'), { ready: true }); expect((await seen()).size).toBe(1); await getDocs(collection(lider.db, 'shifts'));
    const reply = (w: Who, uid = w.uid, eventId = 'ev') => setDoc(doc(w.db, 'answers', `${eventId}_${uid}`), { eventId, uid, ok: false, why: 'Viagem', date: '2027-01-10' });
    await reply(nina); await reply(nina); await no(reply(nina, davi.uid)); await no(reply(nina, nina.uid, 'nada')); await no(reply(estranho)); expect((await getDocs(query(collection(nina.db, 'answers'), where('uid', '==', nina.uid)))).size).toBe(1); await no(getDoc(doc(davi.db, 'answers', `ev_${nina.uid}`))); expect((await getDocs(collection(lider.db, 'answers'))).size).toBe(1);
    await no(setDoc(doc(nina.db, 'notes', 'nx'), { demandId: 'a1', by: nina.uid, text: 'Oi', at: serverTimestamp() })); await no(setDoc(doc(nina.db, 'demands', 'nd'), demand(nina.uid, nina.uid)));
  });
  it('demanda avulsa: só arte ou vídeo, e respeita quem aprova', async () => {
    const solo = (o = {}) => ({ ...demand(bia.uid, bia.uid, ''), ...o }), d = (w: Who) => doc(w.db, 'demands', 'so1');
    await no(setDoc(d(bia), solo({ kind: 'carrossel' }))); await no(setDoc(d(bia), solo({ material: 'http://x' }))); await no(setDoc(doc(lider.db, 'demands', 'so9'), { ...solo(), askedBy: lider.uid })); await no(setDoc(doc(bia.db, 'demands', 'so8'), { ...demand(bia.uid, bia.uid), approver: lider.uid }));
    await setDoc(d(bia), solo({ material: 'https://drive.google.com/x', approver: lider.uid })); await no(updateDoc(d(bia), { status: 'pronto' })); await no(updateDoc(d(produtor), { approver: '' })); await updateDoc(d(produtor), { status: 'aprovacao' }); await no(updateDoc(d(produtor), { status: 'postado' })); await updateDoc(d(lider), { status: 'pronto' });
    await setDoc(doc(bia.db, 'demands', 'so2'), solo()); await updateDoc(doc(bia.db, 'demands', 'so2'), { status: 'pronto' }); await setDoc(doc(bia.db, 'arts', 'sx'), { demandId: 'so2', n: 0, image: 'data:image/jpeg;base64,AA', video: false, by: bia.uid });
  });
  it('quem sai da equipe perde o acesso na hora', async () => { await deleteDoc(doc(dona.db, 'members', bia.uid)); await no(getDocs(collection(bia.db, 'events'))); });
});
