import { useState } from 'react';
import { useSession } from '../app/session';
import { actions, newId, useData } from '../data/store';
import { dayMonth } from '../domain/dates';
import { available, buildKit } from '../domain/kit';
import type { EventItem } from '../domain/types';
import { Icon, Sheet, toast } from '../ui/kit';

export function KitSheet({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const { me, today } = useSession(), { demands, people } = useData(), list = available(event, demands, today), makers = people.filter(p => p.role === 'produz' || p.role === 'pede');
  const [picked, setPicked] = useState(() => list.filter(p => !p.has && !p.past).map(p => p.title)), [owner, setOwner] = useState(makers.find(p => p.role === 'produz')?.id ?? me.id);
  const add = () => { actions.addDemands(buildKit(list.filter(p => picked.includes(p.title)), event, owner, me.id, newId)); toast(picked.length === 1 ? '1 demanda criada' : `${picked.length} demandas criadas`); onClose(); };
  return (
    <Sheet title="Pacote de comunicação" onClose={onClose}><p className="lb">O que um evento costuma precisar. Desmarque o que não quiser.</p>
      <div className="kitl">{list.map(p => { const on = p.has || picked.includes(p.title); return <button type="button" key={p.title} role="checkbox" aria-checked={on} disabled={p.has} onClick={() => setPicked(x => (x.includes(p.title) ? x.filter(t => t !== p.title) : [...x, p.title]))}><i>{on && <Icon name="check" size={17} />}</i><span><b>{p.title}</b><small className={p.past && !p.has ? 'warn' : undefined}>{p.has ? 'Já está no evento' : `${dayMonth(p.date)}${p.past ? ', esse dia já passou' : ''}`}</small></span></button>; })}</div>
      <label className="f" style={{ marginTop: 16 }}>Quem faz<select value={owner} onChange={e => setOwner(e.target.value)}>{makers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <button type="button" className="btn solid" disabled={!picked.length} onClick={add}>{picked.length ? `Criar ${picked.length} ${picked.length === 1 ? 'demanda' : 'demandas'}` : 'Escolha pelo menos uma'}</button></Sheet>);
}
