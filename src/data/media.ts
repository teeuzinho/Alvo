import { useEffect, useState } from 'react';
import type { Demand } from '../domain/types';
import { CLOUD } from './mode';
import { COVERS } from './sample';

/** Imagem da prévia. Vídeo guarda só um quadro; o arquivo de verdade fica no Drive. */
export interface Art { id: string; n: number; image: string; video?: boolean }
export interface Media { watch(d: Demand, cb: (a: Art[]) => void): () => void; save(d: Demand, arts: Omit<Art, 'id' | 'n'>[]): Promise<void> }

const box = new Map<string, Art[]>(), ears = new Set<() => void>();
/** No exemplo as imagens ficam só na memória; o que está para aprovar já vem com capa para mostrar. */
const demo: Media = {
  watch(d, cb) { const seed = d.status === 'aprovacao' ? (d.offset === 25 ? [COVERS[1]!, COVERS[0]!, COVERS[2]!] : [COVERS[1]!]) : [], f = () => cb(box.get(d.id) ?? seed.map((image, n) => ({ id: `${d.id}-${n}`, n, image }))); f(); ears.add(f); return () => { ears.delete(f); }; },
  async save(d, arts) { box.set(d.id, arts.map((a, n) => ({ ...a, id: `${d.id}-${n}`, n }))); ears.forEach(f => f()); },
};
export const media: { current: Media } = { current: CLOUD ? { watch: () => () => {}, save: async () => { throw Error(); } } : demo };
export function useArts(d: Demand, on = true): Art[] | null {
  const [arts, set] = useState<Art[] | null>(null), wait = d.status === 'aprovacao';
  useEffect(() => { set(null); return on ? media.current.watch(d, set) : undefined; }, [d.id, on, wait]); // eslint-disable-line
  return arts;
}
