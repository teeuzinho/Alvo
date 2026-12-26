const q = new URLSearchParams(location.search), local = location.hostname === 'localhost';
/** Só no computador de quem desenvolve: usa o simulador do Firebase com uma conta de mentira. */
export const EMULATOR = local ? q.get('emulador') : null;
/** O exemplo com pessoas inventadas só existe no computador de quem desenvolve e nos testes. No site, sempre a conta e o convite. */
export const CLOUD = EMULATOR !== null || !local;
// Quem guardou o antigo endereço de teste cai na entrada normal.
if (!local && q.has('demo')) history.replaceState(null, '', location.pathname + location.hash);
