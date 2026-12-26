/** Quem deve ser avisado agora. Só conta, não envia nada: por isso dá para testar sem celular. */
export interface Now { day: string; min: number }
export interface Notice { key: string; uid: string; title: string; body: string }
interface Slot { task: string; who: string; jobs?: string[] }
export interface World {
  members: { id: string; notify?: boolean; role: string }[];
  events: { id: string; name: string; date: string; time: string; place?: string; lead?: number }[];
  shifts: { id: string; ready: boolean; call?: string; slots: Slot[] }[];
  crew: { id: string; uid?: string }[];
  answers: { eventId: string; uid: string; ok: boolean; date: string }[];
  demands: { eventId: string; title: string; date: string; status: string; ownerId: string }[];
}
const addDays = (iso: string, n: number) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y!, m! - 1, d! + n)).toISOString().slice(0, 10); };
const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const hour = (t: string) => t.replace(/^0/, '').replace(':00', 'h').replace(/:(\d\d)$/, 'h$1');

export function notices(now: Now, w: World): Notice[] {
  const out: Notice[] = [], inside = new Set(w.members.map(m => m.id)), between = (a: number, b: number) => now.min >= a && now.min < b;
  for (const s of w.shifts) {
    const e = w.events.find(x => x.id === s.id); if (!e || !s.ready) continue;
    const start = minutes(s.call || e.time), eve = now.day === addDays(e.date, -1) && between(600, 1290), day = now.day === e.date && between(Math.max(360, Math.min(480, start - 120)), start);
    if (!eve && !day) continue;
    const mine = new Map<string, Slot[]>();
    for (const x of s.slots) { const uid = w.crew.find(c => c.id === x.who)?.uid; if (uid && inside.has(uid)) mine.set(uid, [...(mine.get(uid) ?? []), x]); }
    for (const [uid, slots] of mine) {
      const said = w.answers.find(a => a.eventId === e.id && a.uid === uid && a.date === e.date); if (said && !said.ok) continue;
      const what = [...new Set(slots.map(x => x.jobs?.length ? x.jobs.join(' e ') : x.task))].join(', ');
      out.push({ key: `${e.id}_${uid}_${e.date}_${eve ? 'vespera' : 'dia'}`, uid, title: `${eve ? 'Amanhã' : 'Hoje'} você está na escala: ${e.name}`, body: `${what}. ${s.call ? `Chegar às ${hour(s.call)}` : `Começa às ${hour(e.time)}`}${e.place ? `, ${e.place}` : ''}.${said ? '' : ' Confirme no app.'}` });
    }
  }
  if (between(540, 1200)) for (const m of w.members.filter(x => x.notify && x.role !== 'equipe')) {
    const list = w.demands.filter(d => { if (d.ownerId !== m.id || !['fazer', 'fazendo'].includes(d.status)) return false; const e = w.events.find(x => x.id === d.eventId); return (d.eventId === '' || !!e) && addDays(d.date, -(e?.lead ?? 0)) === now.day; });
    if (list.length) out.push({ key: `${m.id}_${now.day}_demandas`, uid: m.id, title: list.length === 1 ? '1 demanda para entregar hoje' : `${list.length} demandas para entregar hoje`, body: list.slice(0, 3).map(d => d.title).join(', ') });
  }
  return out;
}
