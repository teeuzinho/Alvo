import { useState } from 'react';
import { cleanLink, describe, fits } from '../domain/refs';
import { Icon, toast } from './kit';

/** Lista de referências. Colar um link já adiciona; o texto que vem junto do Instagram é descartado. */
export function Refs({ refs, art = '', onChange }: { refs: string[]; art?: string; onChange?: (r: string[]) => void }) {
  const [text, setText] = useState('');
  const add = (raw: string) => {
    const link = cleanLink(raw);
    if (!link) { toast('Isso não parece um link'); return; }
    if (refs.includes(link)) { toast('Essa referência já está aqui'); setText(''); return; }
    if (!fits(art, [...refs, link])) { toast('Cabem mais ou menos 20 links por demanda'); return; }
    onChange?.([...refs, link]); setText('');
  };
  return (
    <div className="refs">
      {refs.map(r => { const d = describe(r); return <div className="ref" key={r}><a href={r} target="_blank" rel="noopener noreferrer"><i style={{ ['--c' as string]: d.color }}>{d.name.charAt(0).toUpperCase()}</i><span><b>{d.name}</b><small>{d.detail}</small></span></a>{onChange && <button type="button" className="round" aria-label={`Tirar referência ${d.name}`} onClick={() => onChange(refs.filter(x => x !== r))}><Icon name="x" size={17} /></button>}</div>; })}
      {onChange && <div className="paste"><input aria-label="Colar link de referência" inputMode="url" placeholder="Cole o link de um vídeo ou post" value={text} autoComplete="off" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (text.trim()) add(text); } }} onPaste={e => { const t = e.clipboardData.getData('text'); if (cleanLink(t)) { e.preventDefault(); add(t); } }} /><button type="button" className="round solid" aria-label="Adicionar referência" disabled={!text.trim()} onClick={() => add(text)}><Icon name="plus" /></button></div>}
    </div>
  );
}
