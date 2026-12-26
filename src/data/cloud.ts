import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteField, doc, getDocFromServer, getDocsFromServer, limit, orderBy, serverTimestamp, initializeFirestore, memoryLocalCache, onSnapshot, persistentLocalCache, persistentMultipleTabManager, query, Timestamp, where, writeBatch, clearIndexedDbPersistence, terminate, type Unsubscribe } from 'firebase/firestore';
import { notifies } from '../domain/invite';
import { unpackLinks } from '../domain/refs';
import type { Answer, AppData, CrewPerson, Demand, EventItem, JoinRequest, Note, Person, Role, Row, Shift, Table } from '../domain/types';
import { door, setAccount, setCrewOn, setExtras, setJoinOn } from './account';
import { turnOff } from './push';
import { media, type Art } from './media';
import { diff } from './diff';
import { firebaseConfig } from './firebase';
import { EMULATOR } from './mode';
import { receive, useBackend } from './store';

const DAYS = 7;
/** Enquanto a capa não chega. */
const BLANK = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="3" height="4"%3E%3Crect width="3" height="4" fill="%232a2333"/%3E%3C/svg%3E';

export function startCloud(onFail: (text: string) => void) {
  const app = initializeApp(EMULATOR === null ? firebaseConfig : { ...firebaseConfig, projectId: 'demo-daybreak' });
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
  const db = initializeFirestore(app, { localCache: EMULATOR === null ? persistentLocalCache({ tabManager: persistentMultipleTabManager() }) : memoryLocalCache() });
  if (EMULATOR !== null) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  auth.languageCode = 'pt-BR';

  let stops: Unsubscribe[] = [], inside = '', admin = false, crewSide = false, stopInvites: Unsubscribe | null = null;
  const leave = () => { stops.forEach(s => s()); stopInvites?.(); stops = []; stopInvites = null; inside = ''; admin = false; receive(null); };

  useBackend({
    save(was, now) {
      const ops = diff(was, now);
      if (!ops.length) return true;
      const batch = writeBatch(db);
      for (const op of ops) {
        const ref = doc(db, ...op.at);
        if (op.do === 'delete') batch.delete(ref);
        else if (op.do === 'update') batch.update(ref, Object.fromEntries(Object.entries(op.data).map(([k, v]) => [k, v === undefined ? deleteField() : v])));
        else if (op.at[0] === 'notes') batch.set(ref, { ...op.data, at: serverTimestamp() });
        else batch.set(ref, op.at[0] === 'invites' ? { ...op.data, by: inside, usedBy: null, expires: Timestamp.fromMillis(Date.now() + DAYS * 864e5) } : Object.fromEntries(Object.entries(op.data).filter(([, v]) => v !== undefined)));
      }
      // Sem internet a gravação espera e segue sozinha depois; recusada, o banco devolve a tela ao que era.
      batch.commit().catch((e: { code?: string }) => onFail(e.code === 'permission-denied' ? 'Você não tem permissão para isso' : 'Não consegui salvar. Tente de novo'));
      return true;
    },
  });

  function enter(uid: string, self: Person) {
    const crewOnly = self.role === 'equipe';
    if (inside === uid && crewSide === crewOnly) { if (crewOnly) receive({ people: [self] }); return; }
    leave(); inside = uid; crewSide = crewOnly;
    type Bare = Omit<EventItem, 'cover' | 'soft'>;
    let events: Bare[] = [], covers = new Map<string, { cover: string; soft: string }>();
    const missing = new Set(crewOnly ? ['events', 'covers', 'crew', 'shifts'] : ['members', 'events', 'covers', 'demands']);
    const listen = (name: string, take: (docs: { id: string; data: unknown }[]) => Partial<AppData>, from: Parameters<typeof query>[0] = collection(db, name)) => stops.push(onSnapshot(from, s => {
      receive(take(s.docs.map(d => ({ id: d.id, data: d.data() }))));
      if (missing.delete(name) && !missing.size) setAccount({ kind: 'dentro', uid });
    }, e => { if (inside === uid && e.code !== 'permission-denied') setAccount({ kind: 'erro', text: `Não consegui abrir os dados (${e.code}).` }); }));
    const merge = () => ({ events: events.map(e => ({ ...e, cover: BLANK, soft: BLANK, ...covers.get(e.id) })) });
    const crewDocs = (docs: { id: string; data: unknown }[]) => ({ crew: docs.map(d => ({ ...(d.data as CrewPerson), id: d.id })).sort((a, b) => a.name.localeCompare(b.name)) }), shiftDocs = (docs: { id: string; data: unknown }[]) => ({ shifts: docs.map(d => ({ ...(d.data as Shift), id: d.id })) });
    if (crewOnly) receive({ people: [self] });
    else listen('members', docs => ({ people: docs.map(d => { const { name, role, admin: a, notify } = d.data as Person; return { id: d.id, name, role, admin: a, notify }; }).sort((a, b) => Number(b.admin) - Number(a.admin) || a.name.localeCompare(b.name)) }));
    listen('events', docs => { events = docs.map(d => ({ ...(d.data as Bare), id: d.id })); return merge(); });
    listen('covers', docs => { covers = new Map(docs.map(d => [d.id, d.data as { cover: string; soft: string }])); return merge(); });
    stops.push(onSnapshot(crewOnly ? query(collection(db, 'answers'), where('uid', '==', uid)) : collection(db, 'answers'), s => { setJoinOn(true); receive({ answers: s.docs.map(d => ({ ...(d.data() as Answer), id: d.id })) }); }, e => { if (inside === uid && e.code === 'permission-denied') setJoinOn(false); }));
    if (crewOnly) { setCrewOn(true); setExtras(false); listen('crew', crewDocs); listen('shifts', shiftDocs, query(collection(db, 'shifts'), where('ready', '==', true))); return; }
    listen('demands', docs => ({ demands: docs.map(d => ({ ...(d.data as Demand), ...unpackLinks((d.data as Demand).link), id: d.id })) }));
    const extra = <T,>(q: Parameters<typeof query>[0], take: (docs: T[]) => Partial<AppData>) => stops.push(onSnapshot(q, s => { setExtras(true); receive(take(s.docs.map(d => ({ ...(d.data({ serverTimestamps: 'estimate' }) as object), id: d.id })) as T[])); }, e => { if (inside === uid && e.code === 'permission-denied') setExtras(false); }));
    extra<Omit<Note, 'at'> & { at: Timestamp }>(query(collection(db, 'notes'), orderBy('at', 'desc'), limit(300)), docs => ({ notes: docs.map(n => ({ ...n, at: n.at.toMillis() })) }));
    extra<Table>(collection(db, 'tables'), tables => ({ tables: tables.sort((a, b) => a.name.localeCompare(b.name)) }));
    extra<Row>(collection(db, 'rows'), rows => ({ rows }));
    for (const [name, take] of [['crew', crewDocs], ['shifts', shiftDocs]] as const) stops.push(onSnapshot(collection(db, name), s => { setCrewOn(true); receive(take(s.docs.map(d => ({ id: d.id, data: d.data() })))); }, e => { if (inside === uid && e.code === 'permission-denied') setCrewOn(false); }));
  }
  const arts = (id: string) => query(collection(db, 'arts'), where('demandId', '==', id));
  media.current = {
    watch: (d, cb) => onSnapshot(arts(d.id), s => cb(s.docs.map(x => ({ ...(x.data() as Omit<Art, 'id'>), id: x.id })).sort((a, b) => a.n - b.n)), () => cb([])),
    async save(d, list) {
      // Uma gravação por imagem: cada pedido ao banco tem limite de 10 MB.
      const old = (await getDocsFromServer(arts(d.id))).docs.map(x => x.id), stamp = Date.now().toString(36);
      for (const [n, a] of list.entries()) { const b = writeBatch(db); b.set(doc(db, 'arts', `${d.id}_${stamp}${n}`), { demandId: d.id, n, image: a.image, video: !!a.video, by: inside }); await b.commit(); }
      if (old.length) { const b = writeBatch(db); old.forEach(id => b.delete(doc(db, 'arts', id))); await b.commit(); }
    },
  };
  function watchInvites(on: boolean) {
    if (on === admin) return; admin = on; stopInvites?.(); stopInvites = null;
    if (on) { const stopPasses = onSnapshot(query(collection(db, 'requests'), orderBy('at')), s => receive({ requests: s.docs.map(d => { const r = d.data() as JoinRequest; return { id: d.id, name: r.name, email: r.email }; }) }), () => {}); const stopSignup = onSnapshot(doc(db, 'setup', 'signup'), s => receive({ signupClosed: s.data()?.closed === true }), () => {}); const stopList = onSnapshot(query(collection(db, 'invites'), where('usedBy', '==', null)), s => receive({ invites: s.docs.map(d => { const v = d.data() as { name: string; role: Role; expires: Timestamp }; return { id: d.id, name: v.name, role: v.role, admin: false, notify: notifies(v.role), ...(v.expires.toMillis() < Date.now() ? { expired: true } : {}) }; }) }), () => {}); stopInvites = () => { stopPasses(); stopSignup(); stopList(); }; }
  }

  /** Conta que ainda não é do time: acompanha o próprio pedido, para a porta abrir sozinha depois do sim. */
  function waiting(user: User): Unsubscribe {
    let asked: boolean | null = null, closed: boolean | null = null, invited = false;
    const tell = () => { if (invited || (asked !== null && closed !== null)) setAccount({ kind: 'semlugar', email: user.email ?? '', name: user.displayName?.split(' ')[0] ?? '', ask: invited ? 'convite' : asked ? 'esperando' : closed ? 'fechado' : 'aberto' }); };
    const old = () => { invited = true; tell(); };
    const a = onSnapshot(doc(db, 'requests', user.uid), s => { asked = s.exists(); tell(); }, old), b = onSnapshot(doc(db, 'setup', 'signup'), s => { closed = s.data()?.closed === true; tell(); }, old);
    return () => { a(); b(); };
  }

  let stopMe: Unsubscribe | null = null, stopAsk: Unsubscribe | null = null;
  onAuthStateChanged(auth, (user: User | null) => {
    stopMe?.(); stopMe = null; stopAsk?.(); stopAsk = null; leave();
    if (!user) { setAccount({ kind: 'fora' }); return; }
    setAccount({ kind: 'carregando' });
    const offline = setTimeout(() => setAccount({ kind: 'erro', text: 'Sem resposta do servidor. Confira a internet.' }), 12000);
    stopMe = onSnapshot(doc(db, 'members', user.uid), { includeMetadataChanges: true }, s => {
      if (s.exists()) { clearTimeout(offline); if (s.metadata.hasPendingWrites && inside !== user.uid) return; stopAsk?.(); stopAsk = null; const { name, role, admin: a, notify } = s.data() as Person; enter(user.uid, { id: user.uid, name, role, admin: a, notify }); watchInvites(a); }
      else if (!s.metadata.fromCache) { clearTimeout(offline); leave(); stopAsk?.(); stopAsk = waiting(user); }
    }, e => { clearTimeout(offline); setAccount({ kind: 'erro', text: e.code === 'permission-denied' ? 'O banco ainda não recebeu as regras do Daybreak.' : `Não consegui entrar (${e.code}).` }); });
  });

  door.current = {
    async signIn() {
      if (EMULATOR !== null) { await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: EMULATOR, email: `${EMULATOR}@exemplo.com`, email_verified: true, name: EMULATOR }))); return; }
      const google = new GoogleAuthProvider(); google.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, google);
    },
    async signOut() { await Promise.race([turnOff().catch(() => {}), new Promise(ok => setTimeout(ok, 3000))]); stopMe?.(); leave(); await signOut(auth); if (EMULATOR === null) { await terminate(db); await clearIndexedDbPersistence(db).catch(() => {}); } location.replace(location.pathname + location.search); },
    async token() { return auth.currentUser?.getIdToken(); },
    async look(code) {
      const s = await getDocFromServer(doc(db, 'invites', code));
      if (!s.exists()) return 'invalido';
      const v = s.data() as { name: string; usedBy: string | null; expires: Timestamp };
      return v.usedBy ? 'usado' : v.expires.toMillis() < Date.now() ? 'venceu' : { name: v.name };
    },
    async devices(edit) { const ref = doc(db, 'devices', auth.currentUser!.uid), was = ((await getDocFromServer(ref)).data()?.tokens ?? []) as string[], now = edit(was); if (now === was) return; const b = writeBatch(db); b.set(ref, { tokens: now, at: serverTimestamp() }); await b.commit(); },
    async ask(name) { const u = auth.currentUser!; const batch = writeBatch(db); batch.set(doc(db, 'requests', u.uid), { name, email: u.email ?? '', at: serverTimestamp() }); await batch.commit(); },
    async join(name, code, kind) {
      const uid = auth.currentUser!.uid, batch = writeBatch(db), me = doc(db, 'members', uid);
      if (kind === 'dono') { batch.set(me, { name, role: 'produz', admin: true, notify: true, invite: code }); batch.set(doc(db, 'setup', 'owner'), { uid }); }
      else { const role = (await getDocFromServer(doc(db, 'invites', code))).data()!.role as Role; batch.set(me, { name, role, admin: false, notify: notifies(role), invite: code }); batch.update(doc(db, 'invites', code), { usedBy: uid }); }
      await batch.commit();
    },
  };
}
