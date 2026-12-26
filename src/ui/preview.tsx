import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { Art } from '../data/media';
import { BRAND } from '../domain/brand';

export type Look = 'feed' | 'story' | 'perfil';
export const LOOKS: { id: Look; text: string }[] = [{ id: 'feed', text: 'Feed' }, { id: 'story', text: 'Stories' }, { id: 'perfil', text: 'Perfil' }];

const Line = ({ d }: { d: string }) => <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const HEART = 'M12 20S3.800 15 3.800 9.200A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.200 2.500C20.200 15 12 20 12 20z', TALK = 'M20 11.500a8 8 0 0 1-11.700 7.100L4 20l1.400-4.300A8 8 0 1 1 20 11.500z', PLANE = 'M20.500 4 3.500 9.800l7 3.700 3.700 7z';
const play = <svg className="play" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="#0008" /><path d="M24 18l20 12-20 12z" fill="#fff" /></svg>;

/** Moldura neutra que imita as proporções da rede: o que ela corta aqui, corta lá. */
export function Preview({ arts, look, at, onAt, safe, title }: { arts: Art[]; look: Look; at: number; onAt: (n: number) => void; safe?: boolean; title: string }) {
  const i = Math.min(at, arts.length - 1), art = arts[i], name = BRAND.team, many = arts.length > 1;
  if (!art) return null;
  const go = (by: number) => onAt(Math.max(0, Math.min(arts.length - 1, i + by)));
  const tap = (e: MouseEvent<HTMLElement>) => { if (!many) return; const r = e.currentTarget.getBoundingClientRect(); go(e.clientX - r.left < r.width * .38 ? -1 : 1); };
  const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  const alt = many ? `${title}, tela ${i + 1} de ${arts.length}` : title, who = <span className="pw"><i>{name.charAt(0)}</i><b>{name}</b></span>;
  if (look === 'perfil') return <div className="pv perfil"><div className="pg">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => (n === 0 ? <span key={n}><img src={arts[0]!.image} alt={`${title} na grade do perfil`} draggable={false} /></span> : <span key={n} />))}</div></div>;
  if (look === 'story') return (
    <div className="pv story" onClick={tap} onKeyDown={key} tabIndex={many ? 0 : undefined} role="group" aria-label="Prévia nos Stories"><img className="bg" src={art.image} alt="" draggable={false} /><img className="im" src={art.image} alt={alt} draggable={false} />{art.video && play}
      {!safe && <><div className="pt"><span className="bars">{arts.map((a, n) => <u key={a.id} className={n <= i ? 'on' : ''} />)}</span>{who}</div><div className="pb"><span>Mensagem</span><Line d={HEART} /><Line d={PLANE} /></div></>}
      {safe && <><em className="cut top">Fica coberto pelo nome</em><em className="cut bot">Fica coberto pela resposta</em></>}</div>);
  return (
    <div className="pv feed"><div className="ph">{who}<span aria-hidden="true">•••</span></div>
      <div className="pi" onClick={tap} onKeyDown={key} tabIndex={many ? 0 : undefined} role="group" aria-label="Prévia no feed"><img src={art.image} alt={alt} draggable={false} />{art.video && play}{many && <em>{i + 1}/{arts.length}</em>}</div>
      <div className="pa"><Line d={HEART} /><Line d={TALK} /><Line d={PLANE} />{many && <span className="dots">{arts.map((a, n) => <u key={a.id} className={n === i ? 'on' : ''} />)}</span>}</div></div>);
}
