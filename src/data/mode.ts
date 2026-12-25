const q = new URLSearchParams(location.search), here = location.hostname;
/** Só no computador de quem desenvolve: usa o simulador do Firebase com uma conta de mentira. */
export const EMULATOR = here === 'localhost' ? q.get('emulador') : null;
/** No site publicado os dados são da equipe. Com ?demo, ou fora dele, roda o exemplo, só neste aparelho. */
export const CLOUD = EMULATOR !== null || (here.endsWith('.github.io') && !q.has('demo'));
