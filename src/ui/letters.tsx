const LIMIT = 3;
/** Quebra o nome em até três linhas equilibradas; palavras curtas ("da", "de") ficam com a anterior. */
export function lines(name: string): string[] {
  const parts = name.trim().split(/\s+/).reduce<string[]>((a, w) => { if (a.length && w.length <= 3) a[a.length - 1] += ` ${w}`; else a.push(w); return a; }, []);
  while (parts.length > LIMIT) { let best = 0; for (let i = 1; i < parts.length - 1; i++) if (parts[i]!.length + parts[i + 1]!.length < parts[best]!.length + parts[best + 1]!.length) best = i; parts.splice(best, 2, `${parts[best]} ${parts[best + 1]}`); }
  return parts;
}
/** Título gigante: a primeira linha em verde, letras subindo uma por uma. O tamanho nasce da linha mais longa. */
export function Letters({ text, as: Tag = 'h2', max = 25 }: { text: string; as?: 'h1' | 'h2'; max?: number }) {
  const rows = lines(text), long = Math.max(...rows.map(r => r.length)); let n = 0;
  return <Tag className="giant" aria-label={text} key={text} style={{ ['--size' as string]: `${Math.min(max, 172 / long).toFixed(2)}cqw` }}>{rows.map((r, i) => <span className="ln" key={i} aria-hidden="true">{[...r].map((c, j) => <span key={j}><b style={{ ['--i' as string]: Math.min(n++, 24) }}>{c}</b></span>)}</span>)}</Tag>;
}
