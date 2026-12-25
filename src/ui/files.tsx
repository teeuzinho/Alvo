import { useCallback, useEffect, useState } from 'react';
import { fileLink, listFiles, sendFile, thumb, trashFile, type DriveFile, type EventFiles } from '../data/drive';
import { Icon, toast } from './kit';

const cache = new Map<string, EventFiles>();
const weight = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(1).replace('.', ',')} GB` : n > 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const short = (f: DriveFile) => (f.mime.startsWith('video/') ? 'Vídeo' : f.mime.startsWith('image/') ? 'Imagem' : f.mime.startsWith('font/') || /\.(ttf|otf|woff2?)$/i.test(f.name) ? 'Fonte' : f.mime === 'application/pdf' ? 'PDF' : f.name.split('.').at(-1)!.slice(0, 5).toUpperCase());
export const problem = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Não deu certo. Tente de novo');

/** Botão que envia para a pasta do evento e mostra o andamento. */
export function SendButton({ event, text, many, solid, accept, onSent }: { event: string; text: string; many?: boolean; solid?: boolean; accept?: string; onSent: (f: DriveFile) => void }) {
  const [now, setNow] = useState<{ name: string; done: number } | null>(null);
  async function send(files: File[]) {
    let ok = 0;
    for (const f of files) { setNow({ name: f.name, done: 0 }); try { onSent(await sendFile(event, f, done => setNow({ name: f.name, done }))); ok++; } catch (e) { toast(`${f.name.slice(0, 24)}: ${problem(e)}`); } }
    setNow(null); if (ok) toast(ok === 1 ? 'Arquivo enviado' : `${ok} arquivos enviados`);
  }
  if (now) return <div className="sending" role="status"><p><span>{now.name}</span><b>{Math.round(now.done * 100)}%</b></p><i><u style={{ transform: `scaleX(${Math.max(.02, now.done)})` }} /></i><small>Deixe o app aberto até terminar.</small></div>;
  return <label className={solid ? 'btn solid pickf' : 'btn pickf'}><Icon name="send" size={19} />{text}<input type="file" multiple={many} accept={accept} onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void send(f); }} /></label>;
}

export function EventFilesPanel({ event, canSend }: { event: string; canSend: boolean }) {
  const [data, setData] = useState<EventFiles | null>(cache.get(event) ?? null), [error, setError] = useState(''), [sure, setSure] = useState('');
  const put = useCallback((f: (d: EventFiles) => EventFiles) => setData(d => { const n = f(d ?? { folder: '', files: [] }); cache.set(event, n); return n; }), [event]);
  const load = useCallback(() => { setError(''); listFiles(event).then(d => put(() => d), e => setError(problem(e))); }, [event, put]);
  useEffect(load, [load]);
  return (
    <section aria-label="Arquivos do evento">
      {canSend && <SendButton event={event} text="Enviar arquivos" many solid onSent={f => { put(d => ({ ...d, files: [f, ...d.files.filter(x => x.id !== f.id)] })); load(); }} />}
      {error && <p className="note" role="alert" style={{ marginTop: 14 }}>{error}. <button type="button" className="again" onClick={load}>Tentar de novo</button></p>}
      {!data && !error && <p className="none" role="status">Abrindo a pasta…</p>}
      {data && !data.files.length && <p className="none">{canSend ? 'Coloque aqui logo, fontes, fotos e vídeos deste evento.' : 'Nenhum arquivo ainda.'}</p>}
      <div className="fileg">{data?.files.map(f => <div className="file" key={f.id}>
        <a href={fileLink(f)} target="_blank" rel="noopener noreferrer"><span className="pic"><em>{short(f)}</em><img src={thumb(f.id)} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; }} /></span><b>{f.name}</b><small>{f.size ? weight(f.size) : 'Google'}{f.by && `, ${f.by}`}</small></a>
        {f.mine && canSend && <button type="button" className={sure === f.id ? 'round sure' : 'round'} aria-label={sure === f.id ? `Confirmar: apagar ${f.name}` : `Apagar ${f.name}`} onClick={() => { if (sure !== f.id) { setSure(f.id); return; } setSure(''); trashFile(event, f.id).then(() => { put(d => ({ ...d, files: d.files.filter(x => x.id !== f.id) })); toast('Foi para a lixeira do Drive'); }, e => toast(problem(e))); }}><Icon name={sure === f.id ? 'check' : 'x'} size={17} /></button>}
      </div>)}</div>
      {data?.folder && <a className="btn" style={{ marginTop: 18, textDecoration: 'none' }} href={data.folder} target="_blank" rel="noopener noreferrer"><Icon name="folder" size={20} />Abrir no Drive</a>}
    </section>
  );
}
