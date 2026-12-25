import { useState } from 'react';
import { useSession } from '../app/session';
import { CLOUD } from '../data/mode';
import { actions } from '../data/store';
import { BRAND } from '../domain/brand';
import { codeLink, inviteCode, inviteLink, notifies } from '../domain/invite';
import type { Person, Role } from '../domain/types';
import { ROLE_LABEL } from '../domain/workflow';
import { Danger, Sheet, toast } from '../ui/kit';

export const WHAT: Record<Role, string> = { produz: 'Produz as artes e cria os eventos', pede: 'Cria as demandas', aprova: 'Aprova antes de postar', acompanha: 'Acompanha a programação' };
/** Fora do site publicado (visualização de teste), o link aponta para o exemplo no site. */
const link = (p: Person) => (CLOUD ? codeLink(p.id, location.href) : inviteLink(p, /(^localhost|\.github\.io)$/.test(location.hostname) ? location.href : `${BRAND.url}?demo`));

export function InviteSheet({ person, onClose }: { person?: Person; onClose: () => void }) {
  const [made, setMade] = useState(person), [name, setName] = useState(''), [role, setRole] = useState<Role>('pede');
  if (made) {
    const url = link(made), text = `Oi, ${made.name}! Seu convite para o ${BRAND.name}, o app do ${BRAND.team}:`;
    const copy = async () => { try { await navigator.clipboard.writeText(url); toast('Link copiado'); } catch { toast('Toque e segure no link para copiar'); } };
    const send = async () => { if (!navigator.share) { await copy(); return; } try { await navigator.share({ text, url }); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(); } };
    return <Sheet title={`Convite de ${made.name}`} onClose={onClose}>{made.expired ? <p className="lb">Este convite venceu. Cancele e crie outro.</p> : <><p className="lb">{WHAT[made.role]}. {CLOUD ? 'O link serve para uma pessoa só e vale por 7 dias.' : 'Quem abrir o link já entra com esse nome e essa função.'}</p><p className="code">{url}</p></>}<div className="stack">{!made.expired && <><button type="button" className="btn solid" onClick={send}>Enviar convite</button><button type="button" className="btn" onClick={copy}>Copiar link</button></>}<Danger onConfirm={() => { actions.removeInvite(made.id); toast('Convite cancelado'); onClose(); }}>Cancelar convite</Danger></div></Sheet>;
  }
  return (
    <Sheet title="Convidar pessoa" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n) return; const p: Person = { id: inviteCode(), name: n, role, admin: false, notify: notifies(role) }; actions.saveInvite(p); setMade(p); }}>
        <label className="f">Nome da pessoa<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label>
        <label className="f">O que ela faz<select value={role} onChange={e => setRole(e.target.value as Role)}>{(Object.keys(WHAT) as Role[]).map(r => <option key={r} value={r}>{WHAT[r]}</option>)}</select></label>
        <button className="btn solid" disabled={!name.trim()}>Criar convite</button>
      </form>
    </Sheet>
  );
}

/** Para quem administra: mudar a função habitual ou tirar alguém da equipe. */
export function MemberSheet({ person, onClose }: { person: Person; onClose: () => void }) {
  const { me } = useSession();
  return (
    <Sheet title={person.name} onClose={onClose}>
      <label className="f">Função habitual<select value={person.role} onChange={e => { const role = e.target.value as Role; actions.savePerson({ ...person, role, notify: notifies(role) }); toast(`Agora: ${ROLE_LABEL[role].toLowerCase()}`); }}>{(Object.keys(WHAT) as Role[]).map(r => <option key={r} value={r}>{WHAT[r]}</option>)}</select></label>
      {person.id !== me.id && <Danger onConfirm={() => { actions.removePerson(person.id, me.id); toast(`${person.name} saiu da equipe`); onClose(); }}>Tirar da equipe</Danger>}
    </Sheet>
  );
}
