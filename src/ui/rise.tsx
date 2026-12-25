import { useLayoutEffect, useRef } from 'react';

/** A largura da letra muda com o aparelho e com o texto em negrito do iPhone: mede a palavra mais longa e encolhe até caber. */
function useFit(text: string) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = ref.current; if (!box) return;
    const fit = () => {
      box.style.setProperty('--fit', '1');
      const room = box.parentElement!.clientWidth, need = Math.max(...[...box.children].map(w => (w as HTMLElement).scrollWidth));
      if (room && need > room) box.style.setProperty('--fit', (room / need * .985).toFixed(4));
    };
    fit(); void document.fonts?.ready.then(fit); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
  }, [text]);
  return ref;
}

/** Título gigante com letras que sobem uma por uma. Com `glow`, a cor vai do branco ao laranja ao longo do nome. */
export function Rise({ text, as: Tag = 'h1', max = 17.5, glow, label, before }: { text: string; as?: 'h1' | 'h2' | 'p'; max?: number; glow?: boolean; label?: string; before?: string }) {
  const ref = useFit(text), words = text.trim().split(/\s+/), long = Math.max(...words.map(w => w.length)), total = words.join('').length; let n = 0;
  return (
    <Tag className="rise" aria-label={label ?? (before ? `${before} ${text}` : text)} key={text}>
      {before && <span className="lo" aria-hidden="true"><span>{before}</span></span>}
      <span className="hi" ref={ref} aria-hidden="true" style={{ ['--size' as string]: Math.min(max, 172 / long).toFixed(2) }}>{words.map((w, i) => <span className="w" key={i}>{[...w].map((c, j) => { const k = n++; return <span key={j}><b style={{ ['--i' as string]: Math.min(k, 26), color: glow ? `color-mix(in srgb,var(--tint) ${Math.round(k / Math.max(1, total - 1) * 100)}%,#fff)` : undefined }}>{c}</b></span>; })}</span>)}</span>
    </Tag>
  );
}
