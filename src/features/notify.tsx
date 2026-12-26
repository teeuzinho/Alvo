import { useState } from 'react';
import { INSTALLED, IOS, turnOff, turnOn, usePush } from '../data/push';
import { google, ics, pack, type Entry } from '../domain/calendar';
import { hour, longDate } from '../domain/dates';
import { Icon, Sheet, toast } from '../ui/kit';
import { Rise } from '../ui/rise';

/** Convite para ligar os avisos. `quiet`: some quando não há nada a fazer. */
export function Notify({ quiet, team }: { quiet?: boolean; team?: boolean }) {
  const [s, set] = usePush(), [busy, setBusy] = useState(false);
  if (!s || (quiet && s !== 'desligado' && s !== 'instalar')) return null;
  const run = async (job: typeof turnOn, done: string) => { setBusy(true); try { const next = await job(); set(next); if (next === 'ligado' || job === turnOff) toast(done); } catch { toast('Não consegui agora. Tente de novo'); } finally { setBusy(false); } };
  const what = team ? 'O celular avisa um dia antes e no dia da sua escala.' : 'O celular avisa da sua escala e das demandas para entregar no dia.';
  return (
    <section className="glass soon notify"><h2>{s === 'ligado' ? 'Avisos ligados' : 'Avisos no celular'}</h2>
      {s === 'ligado' && <><p>{what}</p><button type="button" className="btn" disabled={busy} onClick={() => void run(turnOff, 'Avisos desligados')}>Desligar neste celular</button></>}
      {s === 'desligado' && <><p>{what}</p><button type="button" className="btn solid" disabled={busy} onClick={() => void run(turnOn, 'Avisos ligados')}>{busy ? 'Ligando…' : 'Ligar avisos'}</button></>}
      {s === 'instalar' && <><p>No iPhone, primeiro coloque o Daybreak na Tela de Início:</p><ol><li>Abra este site no Safari</li><li>Toque em Compartilhar</li><li>Escolha Adicionar à Tela de Início</li><li>Abra pelo ícone novo, entre e ligue os avisos</li></ol></>}
      {s === 'bloqueado' && <p>Os avisos estão bloqueados. Abra os ajustes do celular, entre em Notificações, Daybreak, e permita.</p>}
      {s === 'indisponivel' && <p>Este navegador não recebe avisos. Use a agenda do celular para ser lembrado.</p>}
      {s === 'semchave' && <p>Os avisos ainda vão ser ligados pela organização. Até lá, use a agenda do celular.</p>}
    </section>);
}

function download(e: Entry) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics(e)], { type: 'text/calendar;charset=utf-8' })); a.download = 'escala.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
/** No iPhone com o app instalado, arquivo não baixa: abre no Safari uma página que só faz isso. */
function Phone({ e, main }: { e: Entry; main: boolean }) {
  const c = main ? 'btn solid' : 'btn', text = IOS ? 'Agenda do iPhone' : 'Agenda do celular';
  return IOS && INSTALLED ? <a className={c} style={{ textDecoration: 'none' }} href={`x-safari-${location.href.split(/[?#]/)[0]}${pack(e)}`}><Icon name="agenda" size={20} />{text}</a> : <button type="button" className={c} onClick={() => download(e)}><Icon name="agenda" size={20} />{text}</button>;
}
const Google = ({ e, main }: { e: Entry; main: boolean }) => <a className={main ? 'btn solid' : 'btn'} style={{ textDecoration: 'none' }} href={google(e)} target="_blank" rel="noopener noreferrer">Google Agenda</a>;
export function CalendarSheet({ e, fresh, onClose }: { e: Entry; fresh: boolean; onClose: () => void }) {
  return <Sheet title={fresh ? 'Presença confirmada' : 'Colocar na agenda'} onClose={onClose}><p style={{ marginBottom: 18 }}>{fresh && 'Agora coloque na sua agenda. '}{IOS ? 'A do iPhone' : 'A do celular'} avisa um dia antes e duas horas antes. No Google, vale o lembrete que você já usa.</p><div className="stack">{IOS ? <><Phone e={e} main /><Google e={e} main={false} /></> : <><Google e={e} main /><Phone e={e} main={false} /></>}</div>{fresh && <div style={{ marginTop: 18 }}><Notify quiet team /></div>}</Sheet>;
}
/** Página aberta pelo app instalado, fora do login. Mostra só o que veio no endereço, como texto. */
export function AgendaPage({ e }: { e: Entry }) {
  return <main className="hello wait"><Rise text="Agenda" /><p><b style={{ color: 'var(--ink)' }}>{e.title}</b><br />{longDate(e.date)}, {hour(e.time)}{e.place && `, ${e.place}`}</p><button type="button" className="btn solid" onClick={() => download(e)}>Colocar na agenda</button><p className="lb" style={{ marginTop: 14 }}>Depois é só voltar para o Daybreak.</p></main>;
}
