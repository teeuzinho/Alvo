import { createECDH, createHmac } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Um segredo só para cuidar: a chave dos avisos nasce da chave do Firebase, sempre a mesma. */
export function pushKeys(secret) {
  let key; try { key = JSON.parse(secret.trim()); } catch { throw Error('O segredo FIREBASE_KEY não é o arquivo inteiro da chave.'); }
  if (!key.private_key || !key.client_email || !key.project_id) throw Error('O segredo FIREBASE_KEY não é uma chave de conta de serviço.');
  const seed = createHmac('sha256', key.private_key).update('daybreak-avisos').digest(), ec = createECDH('prime256v1'); ec.setPrivateKey(seed);
  return { account: key, publicKey: ec.getPublicKey().toString('base64url'), privateKey: seed.toString('base64url') };
}
// No publicar: passa só a parte pública para o site.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = process.env.FIREBASE_KEY;
  if (!s) console.log('Avisos ainda sem chave: o site sai sem eles.');
  else { appendFileSync(process.env.GITHUB_ENV, `PUSH_KEY=${pushKeys(s).publicKey}\n`); console.log('Avisos com chave.'); }
}
