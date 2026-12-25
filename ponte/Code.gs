/**
 * Ponte do Daybreak: guarda os arquivos da equipe no Drive de quem publicou este script.
 * Toda chamada traz a credencial de quem está no app; o Firebase confirma quem é e se está na equipe.
 */
var PROJETO = 'daybreak-4cff4', CHAVE = 'AIzaSyCMidPCHzW2973omrrRHwfRE6C_ZnlMXk8', SITE = 'https://teeuzinho.github.io', RAIZ = 'Daybreak';
var API = 'https://www.googleapis.com/drive/v3/files', ENVIO = 'https://www.googleapis.com/upload/drive/v3/files';
var CAMPOS = 'id,name,mimeType,size,createdTime,appProperties';

function doGet() { return ContentService.createTextOutput('Ponte do Daybreak ligada.'); }

/** Rode uma vez no editor para autorizar o Drive. */
function autorizar() { DriveApp.getRootFolder(); drive('get', API + '?pageSize=1&fields=files(id)'); Logger.log('Tudo certo. Agora publique.'); }

function doPost(e) {
  var saida;
  try { saida = atender(JSON.parse(e.postData.contents)); }
  catch (erro) { saida = { error: erro && erro.publico ? erro.message : 'A ponte do Drive falhou. Tente de novo.' }; if (!(erro && erro.publico)) console.error(erro && erro.stack || erro); }
  return ContentService.createTextOutput(JSON.stringify(saida)).setMimeType(ContentService.MimeType.JSON);
}
function negar(texto) { var e = new Error(texto); e.publico = true; throw e; }

function atender(p) {
  if (!/^[\w-]{1,60}$/.test(p.event || '')) negar('Evento inválido');
  var quem = conferir(p.token, p.event), pode = quem.admin || quem.papel === 'produz' || quem.papel === 'pede';
  if (p.op === 'list') {
    var id = pasta(p.event, quem.evento, pode);
    return id ? { folder: 'https://drive.google.com/drive/folders/' + id, files: listar(id).map(function (f) { return resumo(f, quem); }) } : { folder: '', files: [] };
  }
  if (!pode) negar('Você só acompanha este evento');
  if (p.op === 'start') return comecar(p, quem);
  if (p.op === 'part' || p.op === 'where') return parte(p, quem);
  if (p.op === 'trash') return apagar(p, quem);
  negar('Pedido desconhecido');
}

/** Quem é, e que papel tem neste evento. As regras do Firestore só deixam ler se a pessoa for da equipe. */
function conferir(token, evento) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 4096) negar('Entre de novo no app');
  var r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CHAVE, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) negar('Entre de novo no app');
  var uid = JSON.parse(r.getContentText()).users[0].localId, eu = ler('members/' + uid, token), ev = ler('events/' + evento, token);
  if (!eu) negar('Você não está na equipe'); if (!ev) negar('Este evento não existe mais');
  return { uid: uid, nome: eu.name, admin: eu.admin === true, papel: (ev.roles || {})[uid] || eu.role, evento: ev.name };
}
function ler(caminho, token) {
  var r = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + PROJETO + '/databases/(default)/documents/' + caminho, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  return simples({ mapValue: { fields: JSON.parse(r.getContentText()).fields || {} } });
}
function simples(v) {
  if (v.mapValue) { var o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = simples(f[k]); }); return o; }
  return v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : v.integerValue !== undefined ? Number(v.integerValue) : null;
}

function drive(metodo, url, corpo) {
  var r = UrlFetchApp.fetch(url, { method: metodo, contentType: 'application/json', payload: corpo ? JSON.stringify(corpo) : undefined, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('Drive ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 400));
  return r.getContentText() ? JSON.parse(r.getContentText()) : {};
}
function achar(chave, valor) { var q = "mimeType='application/vnd.google-apps.folder' and trashed=false and appProperties has { key='" + chave + "' and value='" + valor + "' }"; return drive('get', API + '?fields=files(id,name)&pageSize=1&q=' + encodeURIComponent(q)).files[0]; }
function criar(nome, pai, chave, valor) { var props = {}; props[chave] = valor; return drive('post', API + '?fields=id,name', { name: nome, mimeType: 'application/vnd.google-apps.folder', parents: pai ? [pai] : undefined, appProperties: props }); }
/** Pasta do evento: criada na primeira vez, acompanha o nome do evento, e quem tem o link consegue ver. */
function pasta(evento, nome, criarSeFaltar) {
  var p = achar('daybreakEvento', evento);
  if (!p) {
    if (!criarSeFaltar) return '';
    var trava = LockService.getScriptLock(); trava.waitLock(20000);
    try {
      p = achar('daybreakEvento', evento);
      if (!p) {
        var raiz = achar('daybreakRaiz', '1') || criar(RAIZ, null, 'daybreakRaiz', '1');
        p = criar(nome, raiz.id, 'daybreakEvento', evento); drive('post', API + '/' + p.id + '/permissions', { role: 'reader', type: 'anyone' });
      }
    } finally { trava.releaseLock(); }
  } else if (p.name !== nome) drive('patch', API + '/' + p.id, { name: nome });
  return p.id;
}
function listar(id) { return drive('get', API + '?pageSize=200&orderBy=createdTime desc&fields=files(' + CAMPOS + ')&q='.replace(/ /g, '%20') + encodeURIComponent("'" + id + "' in parents and trashed=false")).files; }
function resumo(f, quem) { var a = f.appProperties || {}; return { id: f.id, name: f.name, mime: f.mimeType, size: Number(f.size || 0), at: f.createdTime, by: a.nome || '', mine: quem.admin || a.uid === quem.uid }; }

/** Abre um envio que pode ser retomado. O arquivo vai direto do celular para o Google. */
function comecar(p, quem) {
  var nome = String(p.name || '').replace(/[\u0000-\u001f\/\\]/g, ' ').trim().slice(0, 150), tipo = /^[\w.+-]+\/[\w.+-]+$/.test(p.mime || '') ? p.mime : 'application/octet-stream', total = Number(p.size);
  if (!nome || !(total > 0) || total !== Math.floor(total)) negar('Este arquivo está vazio');
  var dados = { method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify({ name: nome, mimeType: tipo, parents: [pasta(p.event, quem.evento, true)], appProperties: { uid: quem.uid, nome: quem.nome.slice(0, 30) } }), muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': tipo, 'X-Upload-Content-Length': String(total), Origin: SITE } };
  var url = ENVIO + '?uploadType=resumable&fields=' + CAMPOS, r;
  try { r = UrlFetchApp.fetch(url, dados); } catch (e) { delete dados.headers.Origin; r = UrlFetchApp.fetch(url, dados); }
  if (r.getResponseCode() !== 200) throw new Error('Envio ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 400));
  var h = r.getHeaders(); return { session: h.Location || h.location };
}
/** Caminho reserva: se o celular não falar direto com o Google, as partes passam por aqui. */
function parte(p, quem) {
  if (typeof p.session !== 'string' || p.session.indexOf(ENVIO + '?') !== 0) negar('Envio inválido');
  var total = Number(p.total), dados = p.op === 'part' ? Utilities.base64Decode(p.data) : null, faixa = dados ? 'bytes ' + Number(p.start) + '-' + (Number(p.start) + dados.length - 1) + '/' + total : 'bytes */' + total;
  var r = UrlFetchApp.fetch(p.session, { method: 'put', contentType: 'application/octet-stream', payload: dados || '', headers: { 'Content-Range': faixa }, muteHttpExceptions: true, followRedirects: false }), c = r.getResponseCode();
  if (c === 200 || c === 201) return { file: resumo(JSON.parse(r.getContentText()), quem) };
  if (c !== 308) throw new Error('Parte ' + c + ': ' + r.getContentText().slice(0, 300));
  var h = r.getHeaders(), faixas = /-(\d+)$/.exec(h.Range || h.range || ''); return { next: faixas ? Number(faixas[1]) + 1 : 0 };
}
function apagar(p, quem) {
  if (!/^[\w-]{10,100}$/.test(p.id || '')) negar('Arquivo inválido');
  var f = drive('get', API + '/' + p.id + '?fields=' + CAMPOS + ',parents'), dono = (f.appProperties || {}).uid === quem.uid;
  if ((f.parents || []).indexOf(pasta(p.event, quem.evento, false)) < 0) negar('Este arquivo não é deste evento');
  if (!quem.admin && !dono) negar('Só quem enviou pode apagar');
  drive('patch', API + '/' + p.id, { trashed: true }); return { ok: true };
}
