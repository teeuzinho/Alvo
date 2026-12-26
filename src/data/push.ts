import { useEffect, useSyncExternalStore } from 'react';
import { door } from './account';
import { CLOUD } from './mode';

/** Parte pública da chave dos avisos, colocada na hora de publicar. Vazia: os avisos ainda não foram ligados. */
declare const __PUSH_KEY__: string;
const KEY = CLOUD ? __PUSH_KEY__ : 'exemplo';
export type PushState = 'semchave' | 'instalar' | 'indisponivel' | 'bloqueado' | 'desligado' | 'ligado';

export const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const INSTALLED = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const memo = { get: () => { try { return localStorage.getItem('daybreak-avisos') === 'sim'; } catch { return false; } }, set: (on: boolean) => { try { if (on) localStorage.setItem('daybreak-avisos', 'sim'); else localStorage.removeItem('daybreak-avisos'); } catch { /* segue sem lembrar */ } } };
let sample: PushState = 'desligado';

const current = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
export async function pushState(): Promise<PushState> {
  if (!CLOUD) return sample;
  if (!KEY) return 'semchave';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return IOS && !INSTALLED ? 'instalar' : 'indisponivel';
  if (Notification.permission === 'denied') return 'bloqueado';
  return Notification.permission === 'granted' && memo.get() && (await current()) ? 'ligado' : 'desligado';
}
const same = (s: PushSubscription) => { const k = s.options.applicationServerKey; return !!k && btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === KEY; };
/** Guarda este aparelho no nome da pessoa. Cada conta fica com os 6 mais recentes. */
async function subscribe() {
  await navigator.serviceWorker.register('./sw.js'); const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (sub && !same(sub)) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY });
  const mine = JSON.stringify(sub); await door.current!.devices(list => (list.includes(mine) ? list : [...list.filter(t => !t.includes(sub.endpoint)), mine].slice(-6)));
}
export async function turnOn(): Promise<PushState> {
  if (!CLOUD) return (sample = 'ligado');
  if ((await Notification.requestPermission()) !== 'granted') return pushState();
  await subscribe(); memo.set(true); return 'ligado';
}
/** Ao sair da conta ou desligar: o próximo a usar o aparelho não recebe avisos de outra pessoa. */
export async function turnOff(): Promise<PushState> {
  if (!CLOUD) return (sample = 'desligado');
  memo.set(false); if (!('serviceWorker' in navigator)) return pushState();
  const sub = await current(); if (sub) { await door.current?.devices(list => list.filter(t => !t.includes(sub.endpoint))).catch(() => {}); await sub.unsubscribe(); }
  return pushState();
}
/** A cada abertura confere se o endereço do aparelho mudou. */
export const refresh = async () => { if (CLOUD && KEY && memo.get() && 'PushManager' in window && Notification.permission === 'granted') await subscribe().catch(() => {}); };
export async function tell(title: string, body: string) { if (CLOUD && (await pushState()) === 'ligado') await (await navigator.serviceWorker.ready).showNotification(title, { body, icon: 'icone-192.png', tag: 'agenda' }); }
/** Um estado só para todas as telas: ligou em uma, some o convite nas outras. */
let shown: PushState | null = null;
const ears = new Set<() => void>(), show = (s: PushState) => { shown = s; ears.forEach(f => f()); };
export function usePush(): [PushState | null, (s: PushState) => void] {
  const s = useSyncExternalStore(f => { ears.add(f); return () => { ears.delete(f); }; }, () => shown);
  useEffect(() => { void pushState().then(show, () => show('indisponivel')); }, []);
  return [s, show];
}
