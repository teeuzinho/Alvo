import { door } from './account';
import { CLOUD, EMULATOR } from './mode';

/** Endereço da ponte publicada no Google Apps Script (código em `ponte/`). Não é segredo: ela confere quem chama. */
const PUBLISHED = '';
const BRIDGE = EMULATOR !== null ? 'https://ponte.exemplo/exec' : PUBLISHED;
export const driveOn = CLOUD && BRIDGE !== '';
export interface DriveFile { id: string; name: string; mime: string; size: number; at: string; by: string; mine: boolean }
export interface EventFiles { folder: string; files: DriveFile[] }

async function call<T>(op: string, event: string, data: object = {}): Promise<T> {
  const token = await door.current?.token(); if (!token) throw Error('Entre de novo no app');
  let r: T & { error?: string };
  // Texto simples: o navegador não faz a consulta prévia, que o Apps Script não responde.
  try { r = await (await fetch(BRIDGE, { method: 'POST', body: JSON.stringify({ op, event, token, ...data }) })).json(); } catch { throw Error('O Drive não respondeu. Confira a internet'); }
  if (r.error) throw Error(r.error);
  return r;
}
export const listFiles = (event: string) => call<EventFiles>('list', event);
export const trashFile = (event: string, id: string) => call<{ ok: true }>('trash', event, { id });
export const thumb = (id: string) => `https://drive.google.com/thumbnail?id=${id}&sz=w500`;
/** O nome vai depois do # só para aparecer bonito na lista de referências. */
export const fileLink = (f: DriveFile) => `https://drive.google.com/file/d/${f.id}/view#${encodeURIComponent(f.name.slice(0, 40)).replace(/[()]/g, '')}`;

const PART = 4 * 1024 * 1024;
const encode = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => no(Error('Não consegui ler o arquivo')); r.readAsDataURL(b); });
const straight = (session: string, file: File, onProgress: (n: number) => void) => new Promise<DriveFile & { mimeType?: string }>((ok, no) => {
  const x = new XMLHttpRequest(); x.open('PUT', session); x.upload.onprogress = e => onProgress(e.loaded / file.size);
  x.onload = () => { try { if (x.status < 300) { ok(JSON.parse(x.responseText)); return; } } catch { /* cai no reserva */ } no(Error()); }; x.onerror = () => no(Error()); x.send(file);
});
/** Envia direto ao Google; se o navegador barrar ou a rede cair no meio, continua de onde parou pela ponte. */
export async function sendFile(event: string, file: File, onProgress: (n: number) => void): Promise<DriveFile> {
  const { session } = await call<{ session: string }>('start', event, { name: file.name, mime: file.type, size: file.size });
  try { const f = await straight(session, file, onProgress); return { ...f, mime: f.mimeType ?? file.type, size: file.size, by: '', mine: true }; } catch { /* reserva abaixo */ }
  type Step = { next?: number; file?: DriveFile };
  let step = await call<Step>('where', event, { session, total: file.size }), misses = 0;
  while (!step.file) {
    const start = step.next ?? 0; onProgress(start / file.size);
    try { step = await call<Step>('part', event, { session, total: file.size, start, data: await encode(file.slice(start, start + PART)) }); misses = 0; }
    catch (e) { if (++misses > 3) throw e; await new Promise(r => setTimeout(r, 1500 * misses)); step = await call<Step>('where', event, { session, total: file.size }).catch(() => ({ next: start })); }
  }
  onProgress(1); return step.file;
}
