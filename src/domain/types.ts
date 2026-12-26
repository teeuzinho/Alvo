export type Role = 'produz' | 'pede' | 'aprova' | 'acompanha' | 'equipe';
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
  /** Pasta ou arquivo no Drive com o que ajuda a fazer. */
  material?: string;
  /** Só na avulsa: quem precisa aprovar. No evento, isso vem do evento. */
  approver?: string;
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

/** Alguém da equipe de mídia. `uid` liga ao login, quando a pessoa já entrou pelo convite da equipe. */
export interface CrewPerson { id: string; name: string; tasks: string[]; uid: string }
export interface Slot { id: string; task: string; who: string; todo: string; /** Edição, captação ou carrossel: muda a cada escala. */ jobs?: string[] }
/** Escala de um evento; o id é o do evento. Só aparece para a equipe quando `ready`. */
export interface Shift { id: string; ready: boolean; call: string; note: string; slots: Slot[] }
/** Cadastro esperando o sim de quem administra. O id é o da conta. */
export interface JoinRequest { id: string; name: string; email: string }
/** Resposta de quem foi escalado. Vale para aquele dia: se a data mudar, a pessoa responde de novo. */
export interface Answer { id: string; eventId: string; uid: string; ok: boolean; why: string; date: string }

export interface AppData {
  people: Person[];
  /** Quem foi convidado e ainda não entrou. */
  invites: Person[];
  events: EventItem[];
  demands: Demand[];
  notes: Note[];
  tables: Table[];
  rows: Row[];
  crew: CrewPerson[];
  shifts: Shift[];
  requests: JoinRequest[];
  signupClosed: boolean;
  answers: Answer[];
}
