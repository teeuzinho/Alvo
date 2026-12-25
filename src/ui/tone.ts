import { useEffect, useState } from 'react';
import type { EventItem } from '../domain/types';

const BRASA = '#ff6d29', cache = new Map<string, string>();
/** Três cores a partir de uma: clara e quente em cima, a própria no meio, profunda embaixo. */
export function trio(hex: string): [string, string, string] {
  if (hex === BRASA) return ['#ffc247', BRASA, '#ff3d17'];
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number], M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = 60 * (!d ? 0 : M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4), o = (hue: number, sat: number, light: number) => `hsl(${(hue + 360) % 360} ${Math.min(1, sat) * 100}% ${Math.max(.08, Math.min(.94, light)) * 100}%)`;
  return [o(h + 26, s * 1.1, l + .2), hex, o(h - 24, s * 1.1, l - .17)];
}
export const vars = (hex: string) => { const [a, b, d] = trio(hex); return { ['--a' as string]: a, ['--b' as string]: b, ['--d' as string]: d }; };

/** A cor mais viva da capa, trazida para um brilho bom de vidro. Capa sem cor fica em brasa. */
function read(url: string): Promise<string> {
  return new Promise((ok, no) => {
    const i = new Image(); i.onerror = no; i.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 36; c.height = 48; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0, 36, 48);
        const px = g.getImageData(0, 0, 36, 48).data, bins = new Float64Array(24); let all = 0;
        for (let k = 0; k < px.length; k += 4) { const r = px[k]!, gr = px[k + 1]!, b = px[k + 2]!, M = Math.max(r, gr, b), d = M - Math.min(r, gr, b); if (d < 24) continue; const h = (60 * (M === r ? ((gr - b) / d) % 6 : M === gr ? (b - r) / d + 2 : (r - gr) / d + 4) + 360) % 360, w = d * d / 255; bins[Math.floor(h / 15) % 24]! += w; all += w; }
        if (all < 9000) { ok(BRASA); return; }
        let best = 0; bins.forEach((v, k) => { if (v > bins[best]!) best = k; });
        g.fillStyle = `hsl(${best * 15 + 7} 88% ${best > 14 && best < 20 ? 66 : 54}%)`; ok(g.fillStyle);
      } catch (e) { no(e); }
    }; i.src = url;
  });
}
export function useTone(event?: Pick<EventItem, 'soft'>): string {
  const url = event?.soft ?? '', [tone, set] = useState(cache.get(url) ?? BRASA);
  useEffect(() => { let on = true; const known = cache.get(url); if (known || !url) { set(known ?? BRASA); return; } read(url).then(c => { cache.set(url, c); if (on) set(c); }, () => on && set(BRASA)); return () => { on = false; }; }, [url]);
  return tone;
}
