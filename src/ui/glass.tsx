import { useTone, trio, vars } from './tone';
import type { EventItem } from '../domain/types';

/** Pasta de vidro: fundo colorido, folhas com imagem e uma frente que desfoca o que está atrás. */
export function Folder({ pages, tone, mode = '' }: { pages: (string | undefined)[]; tone: string; mode?: string }) {
  const back = <i className="bk" />, sheets = pages.map((p, i) => <i className="pp" key={i}>{p && <img src={p} alt="" decoding="async" />}</i>);
  return <span className={`gf ${mode}`} style={vars(tone)} aria-hidden="true">{back}{sheets}<i className="fr"><i className="bl">{back}{sheets}</i></i><i className="ed" /></span>;
}
export const EventFolder = ({ event, mode }: { event: EventItem; mode?: string }) => <Folder pages={[event.soft, event.cover]} tone={useTone(event)} mode={mode} />;

const hour = new Date().getHours(), DAY = hour >= 5 && hour < 12 ? ['#ff9a3d', '#d2571a'] : hour >= 18 || hour < 5 ? ['#f2561d', '#7d1f1c'] : ['#ff6d29', '#b3380c'];
/** Luz de fundo: brasa que muda com a hora; dentro de um evento, a cor vem da capa. */
export function Glow({ event, place }: { event?: EventItem; place: string }) {
  const tone = useTone(event), [, b, d] = trio(tone);
  return <div className={`glow ${place}`} aria-hidden="true" style={{ ['--g1' as string]: event ? b : DAY[0], ['--g2' as string]: event ? d : DAY[1] }}><div><i /><i /></div></div>;
}
