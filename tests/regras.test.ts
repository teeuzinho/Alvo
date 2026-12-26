import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, setDoc, serverTimestamp, Timestamp, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';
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
  it('quem sai da equipe perde o acesso na hora', async () => { await deleteDoc(doc(dona.db, 'members', bia.uid)); await no(getDocs(collection(bia.db, 'events'))); });
});
