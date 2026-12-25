import { useState, type ReactNode } from 'react';
import { actions, useData } from '../data/store';
import { COVERS } from '../data/sample';
import { BRAND } from '../domain/brand';
import type { Person } from '../domain/types';
import { Avatar } from '../ui/kit';
import { Mark } from './intro';
import { WHAT } from './invite';

const FAN = [{ x: '-46%', y: '6%', a: '-10deg', s: .84, d: '.1s', z: 1 }, { x: '46%', y: '6%', a: '10deg', s: .84, d: '.2s', z: 1 }, { x: '0%', y: '0%', a: '0deg', s: 1, d: '.32s', z: 2 }];
/** Primeira tela, igual no exemplo e no site da equipe. */
export const Hello = ({ children }: { children: ReactNode }) => <main className="hello"><div className="fan" aria-hidden="true">{FAN.map((p, i) => <img key={i} src={COVERS[i]} alt="" style={{ ['--x' as string]: p.x, ['--y' as string]: p.y, ['--a' as string]: p.a, ['--s' as string]: p.s, ['--d' as string]: p.d, zIndex: p.z }} />)}</div><h1 aria-label={BRAND.name}><Mark /></h1>{children}</main>;

export function Onboarding({ onDone, invite }: { onDone: (id: string) => void; invite: Person | 'invalido' | null }) {
  const { people } = useData(), [step, setStep] = useState<'oi' | 'quem' | 'nome' | 'aviso'>('oi'), [who, setWho] = useState<Person | null>(null), [name, setName] = useState('');
  const guest = invite === 'invalido' ? null : invite;
  if (step === 'oi') return <Hello>{guest ? <p><b style={{ color: 'var(--ink)' }}>Oi, {guest.name}!</b> Seu lugar na equipe do {BRAND.team} está pronto. {WHAT[guest.role]}.</p> : <p>Os eventos do {BRAND.team}, do primeiro pedido ao último post.</p>}{invite === 'invalido' && <p role="alert" className="lb bad">Este convite veio incompleto. Peça o link de novo.</p>}<button type="button" className="btn solid" onClick={() => { if (guest) { setWho(guest); setName(guest.name); setStep('nome'); } else setStep('quem'); }}>{guest ? 'Aceitar convite' : 'Começar'}</button><p className="demo" style={{ margin: "14px auto 0" }}>Versão de teste, com eventos inventados</p></Hello>;
  if (step === 'quem') return <main className="hello"><h1 style={{ marginTop: 30 }}>Quem é você?</h1><p>Na versão final, a sua conta do Google responde isso sozinha.</p><div className="stack">{people.map((p, i) => <button type="button" className="pick" key={p.id} style={{ ['--i' as string]: i }} onClick={() => { setWho(p); setName(p.name); setStep('nome'); }}><Avatar person={p} /><span><b>{p.name}</b><small>{WHAT[p.role]}</small></span></button>)}</div></main>;
  if (!who) return null;
  if (step === 'nome') return <main className="hello"><div style={{ display: 'grid', justifyItems: 'center', margin: '60px 0 22px' }}><Avatar person={{ ...who, name: name || '?' }} /></div><h1>Como te chamamos?</h1><p>É o nome que a equipe vai ver.</p><form onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n) return; const p: Person = { ...who, name: n }; actions.savePerson(p); actions.removeInvite(p.id); setWho(p); p.notify ? setStep('aviso') : onDone(p.id); }}><label className="f">Seu nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label><button className="btn solid" disabled={!name.trim()}>Continuar</button></form></main>;
  return <main className="hello"><h1 style={{ marginTop: 'auto' }}>Avisos no celular</h1><p>Você vai receber um aviso quando uma demanda chegar, atrasar ou voltar para ajuste.</p><p>Isso ainda não está ligado: entra na última etapa, com o app na Tela de Início.</p><button type="button" className="btn solid" style={{ marginBottom: 'auto' }} onClick={() => onDone(who.id)}>Entendi</button></main>;
}
