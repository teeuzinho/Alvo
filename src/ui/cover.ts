const load = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('Imagem inválida')); i.src = url; });
function paint(src: CanvasImageSource, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); return c;
}
/** Capa clara demais apagaria o texto branco: escurece só a versão desfocada, até um brilho seguro. */
function calm(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!, px = g.getImageData(0, 0, c.width, c.height).data; let sum = 0;
  for (let i = 0; i < px.length; i += 4) sum += .2126 * px[i]! + .7152 * px[i + 1]! + .0722 * px[i + 2]!;
  const light = sum / (px.length / 4), max = 92;
  if (light > max) { g.fillStyle = `rgba(0,0,0,${1 - max / light})`; g.fillRect(0, 0, c.width, c.height); }
}
/** Reduz a foto e cria a versão desfocada encolhendo e esticando, sem filtro pesado. */
export async function readCover(file: File): Promise<{ cover: string; soft: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await load(url), k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const big = paint(img, Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k)));
    const soft = [[72, 96], [36, 48], [18, 24], [9, 12], [18, 24], [36, 48], [72, 96]].reduce<HTMLCanvasElement>((c, [w = 1, h = 1]) => paint(c, w, h), big);
    calm(soft);
    // O banco aceita até 1 MB por documento.
    let cover = ''; for (const q of [.8, .65, .5, .35]) { cover = big.toDataURL('image/jpeg', q); if (cover.length < 850_000) break; }
    return { cover, soft: soft.toDataURL('image/jpeg', .8) };
  } finally { URL.revokeObjectURL(url); }
}
const LIGHTS = [['#ffb05c', '#e8401a', '#3a0d06'], ['#7fd0ff', '#2c5fd6', '#0b1238'], ['#c9a2ff', '#7a35d8', '#1f0a3d'], ['#7ff0c0', '#0f8f78', '#04251f'], ['#ffd37a', '#d2851c', '#331a03'], ['#ff9ab0', '#d32a5c', '#330617']];
/** Evento sem foto ganha uma capa de luz, para a agenda do ano ser rápida de montar. */
export function plainCover(): { cover: string; soft: string } {
  const [a, b, d] = LIGHTS[crypto.getRandomValues(new Uint8Array(1))[0]! % LIGHTS.length]!, c = document.createElement('canvas'); c.width = 600; c.height = 800;
  const g = c.getContext('2d')!, back = g.createLinearGradient(0, 0, 300, 800); back.addColorStop(0, b!); back.addColorStop(1, d!); g.fillStyle = back; g.fillRect(0, 0, 600, 800);
  const sun = g.createRadialGradient(410, 250, 10, 410, 250, 420); sun.addColorStop(0, a!); sun.addColorStop(.3, a + 'aa'); sun.addColorStop(1, a + '00'); g.fillStyle = sun; g.fillRect(0, 0, 600, 800);
  const small = paint(c, 72, 96); calm(small); return { cover: c.toDataURL('image/jpeg', .85), soft: small.toDataURL('image/jpeg', .8) };
}
/** Quadro de um vídeo, para a prévia. O arquivo inteiro nunca sai do aparelho por aqui. */
async function frame(url: string): Promise<{ src: HTMLVideoElement; w: number; h: number }> {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  const wait = (name: string) => new Promise<void>((ok, no) => { const t = setTimeout(() => no(Error('Vídeo demorou')), 12000); v.addEventListener(name, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(Error('Vídeo inválido')); }, { once: true }); });
  const ready = wait('loadeddata'); v.load(); await ready;
  const seek = wait('seeked'); v.currentTime = Math.min(1, (v.duration || 1) / 3); await seek;
  return { src: v, w: v.videoWidth, h: v.videoHeight };
}
export async function readArt(file: File): Promise<{ image: string; video?: boolean }> {
  const url = URL.createObjectURL(file), video = file.type.startsWith('video/');
  try {
    const { src, w, h } = video ? await frame(url) : await load(url).then(i => ({ src: i, w: i.naturalWidth, h: i.naturalHeight })), k = Math.min(1, 1080 / w, 1920 / h), c = paint(src, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    let image = ''; for (const q of [.86, .74, .6, .45, .3]) { image = c.toDataURL('image/jpeg', q); if (image.length < 850_000) break; }
    if (image.length >= 1_000_000) throw Error('Imagem pesada demais');
    return { image, ...(video ? { video } : {}) };
  } finally { URL.revokeObjectURL(url); }
}
/** Cinco cores que representam a capa, bem diferentes entre si. */
export async function palette(url: string): Promise<string[]> {
  const c = paint(await load(url), 48, 64), px = c.getContext('2d')!.getImageData(0, 0, 48, 64).data, bins = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i]!, g = px[i + 1]!, b = px[i + 2]!, k = (r >> 4 << 8) | (g >> 4 << 4) | (b >> 4), v = bins.get(k) ?? [0, 0, 0, 0];
    v[0] += r; v[1] += g; v[2] += b; v[3]++; bins.set(k, v);
  }
  const list = [...bins.values()].map(([r, g, b, n]) => { const c = [r / n, g / n, b / n] as const, sat = Math.max(...c) - Math.min(...c); return { c, w: Math.sqrt(n) * (30 + sat) }; }).sort((a, b) => b.w - a.w);
  const out: (typeof list)[number]['c'][] = [];
  for (const min of [70, 45, 25, 0]) for (const { c } of list) if (out.length < 5 && !out.includes(c) && out.every(o => Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) > min)) out.push(c);
  return out.map(c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase());
}
