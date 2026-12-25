import { useState } from 'react';
import { useSession } from '../app/session';
import { actions, useData } from '../data/store';
import { ROLE_LABEL } from '../domain/workflow';
import { Avatar, Danger, toast } from '../ui/kit';
import { playIntro } from './intro';
import { InviteSheet } from './invite';

export function Profile({ onSwitch }: { onSwitch: (id: string) => void }) {
  const { me } = useSession(), { people } = useData(), [name, setName] = useState(me.name), [invite, setInvite] = useState<string | null>(null);
  const waiting = people.filter(p => p.invited), inside = people.filter(p => !p.invited);
  return (
    <main className="page"><div className="bar"><h1>Você</h1></div>
      <form style={{ marginTop: 18 }} onSubmit={e => { e.preventDefault(); if (name.trim()) { actions.savePerson({ ...me, name: name.trim() }); toast('Nome salvo'); } }}><label className="f">Seu nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label>{name.trim() !== me.name && <button className="btn solid" disabled={!name.trim()}>Salvar nome</button>}</form>
      <div className="glass soon"><h2>Avisos no celular</h2><p>{me.notify ? 'Você está na lista de avisos. Eles começam a chegar na última etapa.' : 'Você acompanha pelo app, sem avisos.'}</p></div>
      {me.admin && <><div className="sec"><h2>Convites</h2></div>
        {waiting.map(p => <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={p.id} onClick={() => setInvite(p.id)}><Avatar person={p} /><div><b>{p.name}</b><small>{ROLE_LABEL[p.role]}</small></div><span className="st">Aguardando</span></button>)}
        <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => setInvite('')}>Convidar pessoa</button></>}
      {!matchMedia('(prefers-reduced-motion:reduce)').matches && <button type="button" className="btn" style={{ marginTop: 10 }} onClick={playIntro}>Rever a abertura</button>}
      <div className="sec"><h2>Ver como outra pessoa</h2></div><p className="lb">Só nesta versão de teste, para conferir o que cada um enxerga.</p>
      {inside.map(p => <button type="button" className="who" style={{ width: '100%', textAlign: 'left' }} key={p.id} onClick={() => onSwitch(p.id)} aria-current={p.id === me.id || undefined}><Avatar person={p} /><div><b>{p.name}</b><small>{ROLE_LABEL[p.role]}</small></div>{p.id === me.id && <span className="st pronto">Agora</span>}</button>)}
      <div style={{ marginTop: 26 }}><Danger onConfirm={() => { actions.reset(); toast('Exemplo restaurado'); }}>Apagar tudo e voltar ao exemplo</Danger></div>
      {invite !== null && <InviteSheet person={people.find(p => p.id === invite)} onClose={() => setInvite(null)} />}
    </main>
  );
}
