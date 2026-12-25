import { useState } from 'react';
import { useSession } from '../app/session';
import { actions, newId } from '../data/store';
import { BRAND } from '../domain/brand';
import { inviteLink, notifies } from '../domain/invite';
import type { Person, Role } from '../domain/types';
import { Danger, Sheet, toast } from '../ui/kit';

export const WHAT: Record<Role, string> = { produz: 'Produz as artes e cria os eventos', pede: 'Cria as demandas', aprova: 'Aprova antes de postar', acompanha: 'Acompanha a programação' };
/** Fora do site publicado (visualização de teste), o link aponta para o site. */
const base = () => (/(^localhost|\.github\.io)$/.test(location.hostname) ? location.href : BRAND.url);

export function InviteSheet({ person, onClose }: { person?: Person; onClose: () => void }) {
  const { me } = useSession(), [made, setMade] = useState(person), [name, setName] = useState(''), [role, setRole] = useState<Role>('pede');
  if (made) {
    const link = inviteLink(made, base()), text = `Oi, ${made.name}! Seu convite para o ${BRAND.name}, o app do ${BRAND.team}:`;
    const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Link copiado'); } catch { toast('Toque e segure no link para copiar'); } };
    const send = async () => { if (!navigator.share) { await copy(); return; } try { await navigator.share({ text, url: link }); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(); } };
    return <Sheet title={`Convite de ${made.name}`} onClose={onClose}><p className="lb">{WHAT[made.role]}. Quem abrir o link já entra com esse nome e essa função.</p><p className="code">{link}</p><div className="stack"><button type="button" className="btn solid" onClick={send}>Enviar convite</button><button type="button" className="btn" onClick={copy}>Copiar link</button><Danger onConfirm={() => { actions.removeInvited(made.id, me.id); toast('Convite cancelado'); onClose(); }}>Cancelar convite</Danger></div></Sheet>;
  }
  return (
    <Sheet title="Convidar pessoa" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n) return; const p: Person = { id: newId(), name: n, role, admin: false, notify: notifies(role), invited: true }; actions.savePerson(p); setMade(p); }}>
        <label className="f">Nome da pessoa<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label>
        <label className="f">O que ela faz<select value={role} onChange={e => setRole(e.target.value as Role)}>{(Object.keys(WHAT) as Role[]).map(r => <option key={r} value={r}>{WHAT[r]}</option>)}</select></label>
        <button className="btn solid" disabled={!name.trim()}>Criar convite</button>
      </form>
    </Sheet>
  );
}
