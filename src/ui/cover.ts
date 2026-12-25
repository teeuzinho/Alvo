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
