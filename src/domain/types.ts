export type Role = 'produz' | 'pede' | 'aprova' | 'acompanha';
export type Status = 'fazer' | 'fazendo' | 'aprovacao' | 'pronto' | 'postado';
export type Kind = 'arte' | 'video' | 'carrossel' | 'foto';

export interface Person {
  id: string;
  name: string;
  /** Função usada quando o evento não define outra. */
  role: Role;
  admin: boolean;
  notify: boolean;
  /** Só em convites: passou do prazo sem ser usado. */
  expired?: boolean;
}

export interface EventItem {
  id: string;
  name: string;
  /** AAAA-MM-DD, sempre no calendário local. */
  date: string;
  time: string;
  place: string;
  cover: string;
  /** Versão minúscula e já desfocada da capa: dá a cor da tela sem pesar. */
  soft: string;
  /** Dias antes do post em que a arte precisa estar pronta. */
  lead: number;
  /** Só guarda quem tem função diferente da habitual neste evento. */
  roles: Record<string, Role>;
}

export interface Demand {
  id: string;
  eventId: string;
  title: string;
  kind: Kind;
  date: string;
  time: string;
  status: Status;
  ownerId: string;
  askedBy: string;
  note: string;
  /** Link da arte pronta. */
  link: string;
  /** Links de inspiração: vídeos, posts, pastas. */
  refs?: string[];
  /** Dias antes do evento, quando veio de um padrão. Acompanha mudanças de data. */
  offset?: number;
  /** Veio do pacote de comunicação: não faz parte da contagem. */
  kit?: boolean;
  /** Último pedido de ajuste de quem aprova. */
  adjust?: string;
}

export interface Pattern {
  id: string;
  name: string;
  items: { offset: number; title: string }[];
}

/** Observação numa demanda: a conversa fica junto do trabalho. */
export interface Note { id: string; demandId: string; by: string; text: string; at: number }

export type Cell = string | number | boolean;
export interface Column { id: string; name: string; type: 'texto' | 'numero' | 'data' | 'pessoa' | 'opcao' | 'feito' | 'link'; options?: string[] }
export interface Table { id: string; name: string; columns: Column[]; by: string }
export interface Row { id: string; tableId: string; order: number; cells: Record<string, Cell> }

export interface AppData {
  people: Person[];
  /** Quem foi convidado e ainda não entrou. */
  invites: Person[];
  events: EventItem[];
  demands: Demand[];
  notes: Note[];
  tables: Table[];
  rows: Row[];
}
