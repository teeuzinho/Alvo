import { useEffect, useState } from 'react';
import { door, useAccount, type Pass } from '../data/account';
import { BRAND } from '../domain/brand';
import { readCode } from '../domain/invite';
import { Rise } from '../ui/rise';
import { Hello } from './onboarding';

const PASS = { usado: 'Este convite já foi usado. Se você já entrou antes, use a mesma conta.', venceu: 'Este convite venceu. Peça outro link.', invalido: 'Este convite não existe mais. Peça outro link.' };
const why = (e: unknown) => {
  const code = (e as { code?: string }).code ?? '';
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return '';
  if (/popup-blocked/.test(code)) return 'O navegador bloqueou a janela do Google. Toque de novo e permita.';
  if (/network|unavailable/.test(code)) return 'Sem internet. Tente de novo.';
  if (/unauthorized-domain/.test(code)) return 'Falta autorizar este site no Firebase (domínios autorizados).';
  if (/operation-not-allowed|configuration-not-found/.test(code)) return 'Falta ligar o Google no Firebase (Authentication).';
  if (/permission-denied/.test(code)) return 'Este link não vale mais. Peça outro.';
  return `Não deu certo${code ? ` (${code})` : ''}. Tente de novo.`;
};

/** Porta do site da equipe: conta do Google, depois convite. Só passa quem está na equipe. */
export function Gate() {
  const account = useAccount(), [key, setKey] = useState(() => readCode(location.hash)), [pass, setPass] = useState<Pass | null>(null), [name, setName] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { const f = () => { const k = readCode(location.hash); if (k) { setPass(null); setKey(k); } }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const ready = account.kind === 'fora' || account.kind === 'semlugar', guest = pass && typeof pass === 'object' ? pass.name : '';
  useEffect(() => { if (!ready || !key || key.kind === 'dono' || pass) return; let on = true; door.current?.look(key.code).then(p => on && setPass(p), e => on && setError(why(e))); return () => { on = false; }; }, [ready, key, pass]);
  useEffect(() => { if (account.kind === 'semlugar') setName(n => n || guest || account.name); }, [account, guest]);
  const run = async (f?: () => Promise<void>) => { if (!f) return; setBusy(true); setError(''); try { await f(); } catch (e) { setError(why(e)); } finally { setBusy(false); } };
  const alert = error || (typeof pass === 'string' ? PASS[pass] : ''), note = alert && <p role="alert" className="lb bad">{alert}</p>;

  if (account.kind === 'carregando') return <main className="hello wait" aria-busy="true"><Rise text={BRAND.name} max={19} glow /><p role="status">Abrindo…</p></main>;
  if (account.kind === 'erro') return <main className="hello wait"><h1>Quase lá</h1><p role="alert">{account.text}</p><button type="button" className="btn solid" onClick={() => location.reload()}>Tentar de novo</button></main>;
  if (account.kind === 'fora') return (
    <Hello>{guest ? <p><b style={{ color: 'var(--ink)' }}>Oi, {guest}!</b> Seu lugar na equipe do {BRAND.team} está pronto. Entre com a sua conta do Google.</p> : <p>Os eventos do {BRAND.team}, do primeiro pedido ao último post. Entre com o Google para fazer o seu cadastro no time.</p>}{note}
      <button type="button" className="btn solid" disabled={busy} onClick={() => run(door.current?.signIn)}>{busy ? 'Entrando…' : 'Entrar com o Google'}</button></Hello>
  );
  if (account.kind === 'semlugar' && key && (key.kind === 'dono' || (pass && typeof pass === 'object'))) return (
    <main className="hello wait"><h1>Como te chamamos?</h1><p>É o nome que a equipe vai ver.</p>
      <form onSubmit={e => { e.preventDefault(); const n = name.trim(); if (n) void run(() => door.current!.join(n, key.code, key.kind)); }}><label className="f">Seu nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="off" /></label>{note}<button className="btn solid" disabled={busy || !name.trim()}>{busy ? 'Entrando…' : 'Entrar na equipe'}</button></form>
    </main>
  );
  if (account.kind !== 'semlugar') return null;
  const other = <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => void door.current?.signOut()}>Usar outra conta</button>;
  if (account.ask === 'esperando') return <main className="hello wait"><h1>Cadastro enviado</h1><p role="status">Agora é só esperar a liderança aprovar. Quando aprovarem, esta tela abre sozinha.</p><p className="lb">{account.email}</p>{other}</main>;
  if (account.ask === 'aberto') return (
    <main className="hello wait"><h1>Entre para o time</h1><p>Coloque o seu nome. A liderança aprova e você entra.</p>
      <form onSubmit={e => { e.preventDefault(); const n = name.trim(); if (n) void run(() => door.current!.ask(n)); }}><label className="f">Seu nome<input value={name} maxLength={30} onChange={e => setName(e.target.value)} autoComplete="name" /></label><p className="lb">E-mail: {account.email}</p>{note}<button className="btn solid" disabled={busy || !name.trim()}>{busy ? 'Enviando…' : 'Fazer cadastro'}</button></form>{other}</main>
  );
  return (
    <main className="hello wait"><h1>{account.ask === 'fechado' ? 'Cadastro fechado' : 'Falta o convite'}</h1><p>{account.email ? `${account.email} ainda não está no time.` : 'Esta conta ainda não está no time.'} {account.ask === 'fechado' ? 'Fale com a liderança para abrir o cadastro.' : 'Peça o link de convite a quem administra e abra neste aparelho.'}</p>{note}{other}</main>
  );
}
