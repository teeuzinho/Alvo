/** Referências de uma demanda: links de vídeo, post, pasta ou imagem. */
const MAX = 2000, NONE = 'https://-';
/** Limpa o que foi colado (o Instagram manda texto junto) e devolve só um link seguro, ou null. */
export function cleanLink(text: string): string | null {
  const raw = (/https?:\/\/\S+/i.exec(text)?.[0] ?? text.trim()).replace(/[)\].,;]+$/, '');
  if (!raw || /\s/.test(raw)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); u.protocol = 'https:';
    if (u.protocol !== 'https:' || !u.hostname.includes('.') || u.username || u.password) return null;
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|igsh|igshid|fbclid|si$)/.test(k)) u.searchParams.delete(k);
    return u.href;
  } catch { return null; }
}
const NAMES: [RegExp, string, string][] = [[/(^|\.)instagram\.com$/, 'Instagram', '#d6409f'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', '#ff3b30'], [/(^|\.)tiktok\.com$/, 'TikTok', '#25c4c9'], [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, 'Pinterest', '#e0243c'], [/(^|\.)(drive|docs)\.google\.com$/, 'Google Drive', '#3b82f6'], [/(^|\.)(canva\.com|canva\.link)$/, 'Canva', '#8b5cf6'], [/(^|\.)(wa\.me|whatsapp\.com)$/, 'WhatsApp', '#22b35e'], [/(^|\.)(x|twitter)\.com$/, 'X', '#8a8a8a'], [/(^|\.)(vimeo|behance|spotify)\.(com|net)$/, '', '#1fa2e0']];
const safe = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
export function describe(link: string): { name: string; detail: string; color: string } {
  const u = new URL(link), host = u.hostname.replace(/^www\./, ''), hit = NAMES.find(([r]) => r.test(u.hostname));
  const kind = hit?.[1] === 'Instagram' ? (/^\/(reel|reels|tv)\//.test(u.pathname) ? 'Vídeo' : /^\/p\//.test(u.pathname) ? 'Post' : /^\/stories\//.test(u.pathname) ? 'Story' : 'Perfil') : '';
  return { name: hit?.[1] || host, detail: kind || (hit?.[1] === 'Google Drive' && u.hash.length > 1 ? safe(u.hash.slice(1)) : hit?.[1] ? host : u.pathname === '/' ? 'Site' : safe(u.pathname).slice(1, 60)), color: hit?.[2] ?? '#c2703d' };
}
/**
 * No banco, a arte e as referências moram juntas no campo `link`, separadas por espaço: a arte primeiro.
 * Assim as regras já publicadas continuam valendo. Um link nunca tem espaço, então a volta é exata.
 */
export const packLinks = (art: string, refs: string[] = []) => (refs.length ? [art || NONE, ...refs].join(' ') : art);
export function unpackLinks(value: string): { link: string; refs?: string[] } { const [art = '', ...refs] = value.split(' '); return refs.length ? { link: art === NONE ? '' : art, refs } : { link: art }; }
export const fits = (art: string, refs: string[]) => packLinks(art, refs).length <= MAX;
