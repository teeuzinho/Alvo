import { useState } from 'react';
import { useSession } from '../app/session';
import { door } from '../data/account';
import { CLOUD } from '../data/mode';
import { actions, useData } from '../data/store';
import { ROLE_LABEL } from '../domain/workflow';
import { Avatar, Danger, Icon, toast } from '../ui/kit';
import { playIntro } from './intro';
import { InviteSheet, MemberSheet } from './invite';

export function Profile({ onSwitch }: { onSwitch: (id: string) => void }) {
  const { me } = useSession(), { people, invites } = useData(), [name, setName] = useState(me.name), [invite, setInvite] = useState<string | null>(null), [member, setMember] = useState('');
  const picked = people.find(p => p.id === member);
  return (
    <main className="page"><div className="bar"><h1>Você</h1></div>
      <form style={{ marginTop: 18 }} onSubmit={e => { e.preventDefault(); if (name.trim()) { actions.savePerson({ ...me, name: name.trim() }); toast('Nome salvo'); } }}><label className="f">Seu nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label>{name.trim() !== me.name && <button className="btn solid" disabled={!name.trim()}>Salvar nome</button>}</form>
      <div className="glass soon"><h2>Avisos no celular</h2><p>{me.notify ? 'Você está na lista de avisos. Eles começam a chegar na última etapa.' : 'Você acompanha pelo app, sem avisos.'}</p></div>
      {(CLOUD || me.admin) && <div className="sec"><h2>Equipe</h2></div>}
      {CLOUD && people.map(p => { const row = <><Avatar person={p} /><div><b>{p.name}{p.id === me.id ? ' (você)' : ''}</b><small>{ROLE_LABEL[p.role]}{p.admin ? ', administra' : ''}</small></div></>; return me.admin ? <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={p.id} onClick={() => setMember(p.id)}>{row}<Icon name="next" size={18} /></button> : <div className="who" key={p.id}>{row}</div>; })}
      {me.admin && <>{invites.map(p => <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={p.id} onClick={() => setInvite(p.id)}><Avatar person={p} /><div><b>{p.name}</b><small>{ROLE_LABEL[p.role]}</small></div><span className="st">{p.expired ? 'Venceu' : 'Aguardando'}</span></button>)}
        <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => setInvite('')}>Convidar pessoa</button></>}
      {!matchMedia('(prefers-reduced-motion:reduce)').matches && <button type="button" className="btn" style={{ marginTop: 10 }} onClick={playIntro}>Rever a abertura</button>}
      {CLOUD ? <button type="button" className="btn" style={{ marginTop: 26 }} onClick={() => void door.current?.signOut()}>Sair da conta</button> : <>
      <div className="sec"><h2>Ver como outra pessoa</h2></div><p className="lb">Só nesta versão de teste, para conferir o que cada um enxerga.</p>
      {people.map(p => <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={p.id} onClick={() => onSwitch(p.id)} aria-current={p.id === me.id || undefined}><Avatar person={p} /><div><b>{p.name}</b><small>{ROLE_LABEL[p.role]}</small></div>{p.id === me.id && <span className="st pronto">Agora</span>}</button>)}
      <div style={{ marginTop: 26 }}><Danger onConfirm={() => { actions.reset(); toast('Exemplo restaurado'); }}>Apagar tudo e voltar ao exemplo</Danger></div></>}
      {invite !== null && <InviteSheet person={invites.find(p => p.id === invite)} onClose={() => setInvite(null)} />}
      {picked && <MemberSheet person={picked} onClose={() => setMember('')} />}
    </main>
  );
}
