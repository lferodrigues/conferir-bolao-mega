// Ligação com o Firebase (Auth + Realtime Database).
// Estes valores são públicos por natureza: quem protege os dados são as
// regras em database.rules.json, não o segredo da chave.
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail, signOut, deleteUser, connectAuthEmulator,
  EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup,
} from 'firebase/auth';
import {
  getDatabase, ref, get, set, update, push, remove, onValue, serverTimestamp, connectDatabaseEmulator,
} from 'firebase/database';
import { limparConversa } from './conversa.js';
import { paraWebp } from './imagem.js';
import { PRAZO, deTexto, paraTexto } from '../comum/conferencia.js';
import { VERSAO } from '../comum/privacidade.js';
import { observarCookies, permitiuEstatisticas } from './cookies.js';

const app = initializeApp({
  apiKey: 'AIzaSyC1XMMg4bzIoFl8X2k54d7VKDtgRlEcQQY',
  authDomain: 'confere-mega-sena.firebaseapp.com',
  databaseURL: 'https://confere-mega-sena-default-rtdb.firebaseio.com',
  projectId: 'confere-mega-sena',
  storageBucket: 'confere-mega-sena.firebasestorage.app',
  messagingSenderId: '59032914945',
  appId: '1:59032914945:web:6cf58d93d6f9417bbf8400',
  measurementId: 'G-M6MZGGWSMW',
});
const auth = getAuth(app);
auth.languageCode = 'pt-BR';
const db = getDatabase(app);

let estatisticas;
if (import.meta.env.VITE_EMULADOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
} else if (import.meta.env.PROD) {
  cuidarDasEstatisticas();
  observarCookies(cuidarDasEstatisticas);
}

/** O Google Analytics só é carregado com permissão, e sem os recursos de anúncio. */
function cuidarDasEstatisticas() {
  // O endereço do visitante é secreto: nessa página as estatísticas não ligam.
  const sim = permitiuEstatisticas() && !location.pathname.startsWith('/v/');
  window['ga-disable-G-M6MZGGWSMW'] = !sim;
  if (sim) {
    estatisticas ??= import('firebase/analytics').then(async ({ initializeAnalytics, isSupported }) => {
      if (await isSupported() && permitiuEstatisticas()) initializeAnalytics(app, { config: { allow_google_signals: false, allow_ad_personalization_signals: false } });
      else estatisticas = null;
    }).catch(() => { estatisticas = null; });
    return;
  }
  // Mudou de ideia: apaga o que as estatísticas deixaram neste navegador.
  for (const c of document.cookie.split('; ').map((x) => x.split('=')[0]).filter((n) => /^_ga/.test(n))) {
    const partes = location.hostname.split('.');
    for (let i = 0; i < partes.length; i++) document.cookie = `${c}=; path=/; domain=${partes.slice(i).join('.')}; max-age=0`;
    document.cookie = `${c}=; path=/; max-age=0`;
  }
  try { indexedDB.deleteDatabase('firebase-installations-database'); } catch { /* sem IndexedDB */ }
}

// O relógio do aparelho pode estar errado: usa a diferença para o servidor.
let atraso = 0;
onValue(ref(db, '.info/serverTimeOffset'), (s) => { atraso = s.val() || 0; }, () => {});
export const agora = () => Date.now() + atraso;

// --- conta -------------------------------------------------------------------
const pessoa = (u) => u && { uid: u.uid, nome: u.displayName || u.email?.split('@')[0] || 'Você', email: u.email, foto: u.photoURL };
let avisarPessoa = () => {};
let cadastrando = false; // o login automático chega antes do nome: espera os dois
export const observarPessoa = (f) => {
  avisarPessoa = () => f(pessoa(auth.currentUser));
  return onAuthStateChanged(auth, (u) => { if (!cadastrando) f(pessoa(u)); });
};

// Banco fora do ar não pode prender a pessoa na tela de cadastro.
const comLimite = (p, ms = 8000) => Promise.race([p, new Promise((_, nao) => { setTimeout(() => nao(new Error('demorou')), ms); })]);

async function garantirCadastro(u, nome) {
  const r = ref(db, `usuarios/${u.uid}`);
  if ((await get(r)).exists()) return;
  await set(r, { nome: (nome || u.displayName || u.email.split('@')[0]).slice(0, 120), email: u.email, criadoEm: serverTimestamp() });
}

/** Guarda a versão dos Termos e a hora do servidor. */
export const registrarAceite = () => set(ref(db, `usuarios/${auth.currentUser.uid}/aceite`), { versao: VERSAO, em: serverTimestamp() });

/** true se a pessoa já aceitou a versão atual. */
export function observarAceite(f) {
  return onValue(ref(db, `usuarios/${auth.currentUser.uid}/aceite/versao`), (s) => f(s.val() === VERSAO), (e) => { console.warn('aceite', e.message); f(false); });
}
export async function aceitar() {
  await garantirCadastro(auth.currentUser);
  try { await registrarAceite(); } catch (e) {
    // Regras antigas no banco: não tranca a pessoa para fora. O site pergunta de novo no próximo acesso.
    if (!negado(e)) throw e;
    console.warn('aceite não registrado: publique o database.rules.json novo no Firebase');
  }
}

export async function cadastrar({ nome, email, senha }) {
  cadastrando = true;
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, senha);
    await updateProfile(user, { displayName: nome }).catch((e) => console.warn('nome', e.message));
    await comLimite(garantirCadastro(user, nome).then(registrarAceite)).catch((e) => console.warn('cadastro', e.message));
  } finally {
    cadastrando = false;
    if (auth.currentUser) avisarPessoa();
  }
}
export async function entrar({ email, senha }) {
  return pessoa((await signInWithEmailAndPassword(auth, email, senha)).user);
}
/** aceitou: veio da tela de cadastro, com as caixas marcadas. */
export async function entrarComGoogle(aceitou = false) {
  const provedor = new GoogleAuthProvider();
  provedor.setCustomParameters({ prompt: 'select_account' });
  cadastrando = true;
  try {
    const { user } = await signInWithPopup(auth, provedor);
    await comLimite(garantirCadastro(user).then(() => aceitou && registrarAceite())).catch((e) => console.warn('cadastro', e.message));
  } finally {
    cadastrando = false;
    if (auth.currentUser) avisarPessoa();
  }
}
export const esqueciSenha = (email) => sendPasswordResetEmail(auth, email);
export const sair = () => { limparConversa(); return signOut(auth); };
export const token = () => auth.currentUser?.getIdToken();

export const usaSenha = () => auth.currentUser.providerData.some((p) => p.providerId === 'password');

/** Apaga tudo o que o site guarda da pessoa. Confirma quem é antes de mexer nos dados. */
export async function apagarConta(senha) {
  const u = auth.currentUser;
  if (usaSenha()) await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, senha));
  else await reauthenticateWithPopup(u, new GoogleAuthProvider());
  const meus = (await get(ref(db, `boloes/${u.uid}`))).val() || {};
  for (const id of Object.keys(meus)) await apagarBolao(id);
  const recebidos = (await get(ref(db, `comigo/${u.uid}`)).catch(() => null))?.val() || {};
  for (const [id, dono] of Object.entries(recebidos)) await sairDoBolao({ id, dono: { uid: dono } });
  const meu = (await get(ref(db, `publico/${u.uid}`)).catch(() => null))?.val();
  if (meu) await update(ref(db), { [`publico/${u.uid}`]: null, [`arrobas/${meu.arroba}`]: null });
  await remove(ref(db, `usuarios/${u.uid}`));
  limparConversa();
  await deleteUser(u);
}

export async function apagarMeusJogos() {
  const meus = (await get(ref(db, `boloes/${auth.currentUser.uid}`))).val() || {};
  for (const id of Object.keys(meus)) await apagarBolao(id);
}

/** Cópia de tudo o que o site guarda sobre a pessoa (LGPD, art. 18). */
export async function juntarMeusDados() {
  const u = auth.currentUser;
  const ler = async (c) => (await get(ref(db, `${c}/${u.uid}`)).catch(() => null))?.val() || null;
  const [cadastro, publico, boloes, membros, recebidos] = await Promise.all(['usuarios', 'publico', 'boloes', 'membros', 'comigo'].map(ler));
  const arquivos = Object.fromEntries(await Promise.all(Object.keys(boloes || {}).map(async (id) => [id, Object.values((await get(ref(db, `arquivos/${u.uid}/${id}`)).catch(() => null))?.val() || {})])));
  const data = (n) => (n ? new Date(n).toISOString() : null);
  const pessoas = Object.fromEntries(await Promise.all(
    [...new Set([...Object.values(membros || {}).flatMap(Object.keys), ...Object.values(recebidos || {})])].map(async (uid) => [uid, await lerPublico(uid)]),
  ));
  const quem = (uid) => ({ nome: pessoas[uid].nome, arroba: pessoas[uid].arroba });
  return {
    geradoEm: new Date().toISOString(),
    conta: {
      nome: cadastro?.nome || u.displayName, email: u.email, arroba: publico?.arroba || null, criadaEm: data(cadastro?.criadoEm) || u.metadata.creationTime,
      ultimoLogin: u.metadata.lastSignInTime, entraCom: u.providerData.map((p) => (p.providerId === 'password' ? 'e-mail e senha' : 'Google')), foto: publico?.foto || null, fotoDoGoogle: u.photoURL || null,
    },
    aceite: cadastro?.aceite ? { versao: cadastro.aceite.versao, em: data(cadastro.aceite.em) } : null,
    boloes: Object.entries(boloes || {}).map(([id, v]) => {
      const { criadoEm, expiraEm, visita, ...b } = abrirBolao(id, v);
      return { ...b, linkDeVisitante: visita ? linkDeVisita(visita) : null, criadoEm: data(criadoEm), apagadoEm: data(expiraEm), arquivos: arquivos[id].map((a) => ({ nome: a.nome, bytes: a.tamanho, enviadoEm: data(a.em) })), compartilhadoCom: Object.entries(membros?.[id] || {}).map(([uid, p]) => ({ ...quem(uid), pode: poder(p) })) };
    }),
    boloesRecebidos: Object.entries(recebidos || {}).map(([id, uid]) => ({ id, de: quem(uid) })),
  };
}

// --- perfil público: nome e @ -------------------------------------------------
export const ARROBA = /^[a-z0-9_]{3,20}$/;
const RESERVADOS = /^(admin|suporte|caixa|vandinho|conferemega|confere_mega)$/;
export const limparArroba = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);

/** "Maria de Souza Lima" vira "marialima". */
export function sugerirArroba(nome) {
  const p = nome.split(/\s+/).map(limparArroba).filter((x) => x && !/^(de|da|do|das|dos|e)$/.test(x));
  const base = (p.length > 1 ? p[0] + p.at(-1) : p[0] || '').slice(0, 16);
  return base.length >= 3 && !RESERVADOS.test(base) ? base : `${base}jogador`.slice(0, 16);
}

const negado = (e) => /permission.denied/i.test(`${e?.code} ${e?.message}`);
async function gravarPerfil(uid, { nome, arroba, antigo, foto }) {
  await update(ref(db), {
    ...(antigo && antigo !== arroba ? { [`arrobas/${antigo}`]: null } : {}),
    [`arrobas/${arroba}`]: uid,
    [`publico/${uid}`]: { nome, arroba, ...(foto ? { foto } : {}) },
  });
}

let criando;
async function criarArroba(u) {
  const nome = pessoa(u).nome.slice(0, 120).padEnd(2, '.');
  const base = sugerirArroba(nome);
  for (let i = 0; i < 8; i++) {
    const arroba = i ? base + Math.floor(Math.random() * (i < 4 ? 90 : 9000) + (i < 4 ? 10 : 1000)) : base;
    if ((await get(ref(db, `arrobas/${arroba}`))).exists()) continue;
    try { await gravarPerfil(u.uid, { nome, arroba }); return; } catch (e) { if (!negado(e)) throw e; } // alguém pegou antes
  }
  throw new Error('não consegui criar o @');
}

/** Acompanha o próprio @. Quem ainda não tem (contas antigas, Google) ganha um. */
export function observarPerfil(f) {
  const u = auth.currentUser;
  return onValue(ref(db, `publico/${u.uid}`), (s) => {
    if (s.exists()) { f(s.val()); return; }
    f(null);
    criando ??= criarArroba(u).catch((e) => console.warn('arroba', e.message)).finally(() => { criando = null; });
  }, (e) => { console.warn('perfil', e.message); f(null); });
}

export async function salvarPerfil({ nome, arroba, antigo, foto }) {
  const u = auth.currentUser;
  if (arroba !== antigo) {
    const dono = (await get(ref(db, `arrobas/${arroba}`))).val();
    if (RESERVADOS.test(arroba) || (dono && dono !== u.uid)) throw Object.assign(new Error(), { code: 'app/arroba-em-uso' });
  }
  await gravarPerfil(u.uid, { nome, arroba, antigo, foto });
  await set(ref(db, `usuarios/${u.uid}/nome`), nome).catch((e) => console.warn('nome', e.message));
  await updateProfile(u, { displayName: nome });
  avisarPessoa();
}

export async function acharPessoa(arroba) {
  const uid = (await get(ref(db, `arrobas/${arroba}`))).val();
  if (!uid) return null;
  const p = (await get(ref(db, `publico/${uid}`))).val();
  return p && { uid, ...p };
}

// --- bolões ------------------------------------------------------------------
// Bolões de Mega-Sena seguem o formato original (sem o campo loteria e com os
// prêmios em f6, f5 e f4), para funcionar também com as regras antigas do banco.
const MEGA = { f6: 'p1', f5: 'p2', f4: 'p3' };
const trocarChaves = (o, mapa) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [mapa[k] || k, v]));

function abrirBolao(id, v) {
  const lot = v.loteria || 'mega', r = v.resultado;
  return {
    id, loteria: lot, nome: v.nome, concurso: v.concurso || null, criadoEm: v.criadoEm, expiraEm: v.expiraEm, visita: v.visita || '',
    jogos: Object.entries(v.jogos || {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, j]) => ({ id: k, dezenas: deTexto(j.d, lot), extra: j.x || '', nome: j.p || '' })),
    resultado: r ? {
      fonte: r.fonte, em: r.em, concurso: r.concurso, data: r.data, dezenas: deTexto(r.d, lot),
      ...(r.d2 ? { dezenas2: deTexto(r.d2, lot) } : {}), extra: r.x || '', premios: trocarChaves(r.premios, MEGA),
    } : null,
  };
}
const guardarJogo = (j) => ({
  d: paraTexto(j.dezenas), ...(j.extra?.trim() ? { x: j.extra.trim().slice(0, 40) } : {}), ...(j.nome?.trim() ? { p: j.nome.trim().slice(0, 60) } : {}),
});
// A ordem vem do número; o fim sorteado evita que duas pessoas gravem no mesmo lugar.
const sorteio = () => Math.random().toString(36).slice(2, 6).padEnd(4, '0');
const guardarJogos = (jogos, inicio = 0) => Object.fromEntries(jogos.map((j, i) => [`j${String(inicio + i).padStart(5, '0')}${sorteio()}`, guardarJogo(j)]));
const caminho = (id = '') => ref(db, `boloes/${auth.currentUser.uid}/${id}`);
/** Lugar do bolão no banco: na minha conta ou na de quem compartilhou. */
const lugar = (b, resto = '') => ref(db, `boloes/${b.dono?.uid || auth.currentUser.uid}/${b.id}${resto}`);

/** Acompanha os bolões e apaga os que passaram de 90 dias. */
export function observarBoloes(f, falha) {
  const uid = auth.currentUser.uid;
  return onValue(ref(db, `boloes/${uid}`), (s) => {
    const vivos = [];
    for (const [id, v] of Object.entries(s.val() || {})) {
      if (v.expiraEm <= agora()) apagarBolao(id).catch(() => {});
      else vivos.push(abrirBolao(id, v));
    }
    f(vivos.sort((a, b) => b.criadoEm - a.criadoEm));
  }, falha);
}

export async function criarBolao({ loteria = 'mega', nome, concurso, jogos }) {
  const r = push(caminho());
  await set(r, {
    nome: nome.trim().slice(0, 80), ...(loteria === 'mega' ? {} : { loteria }), ...(concurso ? { concurso } : {}),
    criadoEm: serverTimestamp(), expiraEm: agora() + PRAZO, jogos: guardarJogos(jogos),
  });
  return r.key;
}
export async function somarJogos(bolao, jogos) {
  const ultimo = Math.max(-1, ...bolao.jogos.map((j) => Number(j.id.slice(1, 6)) || 0));
  const novos = guardarJogos(jogos, ultimo + 1);
  await update(lugar(bolao), Object.fromEntries(Object.entries(novos).map(([k, v]) => [`jogos/${k}`, v])));
}
export const mudarBolao = (id, dados) => update(caminho(id), dados);
export const mudarJogo = (b, jogo) => set(lugar(b, `/jogos/${jogo.id}`), guardarJogo(jogo));
export const removerJogo = (b, id) => remove(lugar(b, `/jogos/${id}`));
export async function apagarBolao(id) {
  const uid = auth.currentUser.uid;
  const quem = (await get(ref(db, `membros/${uid}/${id}`)).catch(() => null))?.val() || {};
  const caminhos = { [`boloes/${uid}/${id}`]: null };
  const visita = (await get(caminho(`${id}/visita`))).val();
  if (visita) caminhos[`visitas/${visita}`] = null;
  for (const m of Object.keys(quem)) { caminhos[`membros/${uid}/${id}/${m}`] = null; caminhos[`comigo/${m}/${id}`] = null; }
  await apagarArquivos(id);
  await update(ref(db), caminhos);
}

// --- link de visitante -----------------------------------------------------------
// visitas/{token} aponta para o bolão. Quem tem o token lê sem login; sem ele, nada.
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const novoToken = () => [...crypto.getRandomValues(new Uint32Array(22))].map((n) => LETRAS[n % 62]).join('');
export const linkDeVisita = (token) => `${location.origin}/v/${token}`;

export async function ligarVisita(b) {
  const token = novoToken(), uid = auth.currentUser.uid;
  await update(ref(db), { [`visitas/${token}`]: { dono: uid, bolao: b.id }, [`boloes/${uid}/${b.id}/visita`]: token });
  return token;
}
export const desligarVisita = (b) => update(ref(db), { [`visitas/${b.visita}`]: null, [`boloes/${auth.currentUser.uid}/${b.id}/visita`]: null });

/** f recebe o bolão, null (link desligado ou vencido) ou 'erro' (sem conexão). */
export function observarVisita(token, f) {
  let pararBolao = () => {};
  if (!/^[A-Za-z0-9]{22}$/.test(token)) { f(null); return pararBolao; }
  const alvo = ref(db, `visitas/${token}`);
  // onValue espera calado quando não há internet: avisa, e segue tentando.
  const demora = setTimeout(() => f('erro'), 10000);
  // Acompanha o próprio link: quando o dono desliga, a página aberta fecha na hora.
  const pararLink = onValue(alvo, (s) => {
    const v = s.val();
    clearTimeout(demora);
    pararBolao(); pararBolao = () => {};
    if (!v) { f(null); return; }
    pararBolao = onValue(ref(db, `boloes/${v.dono}/${v.bolao}`), (x) => f(x.exists() ? abrirBolao(v.bolao, x.val()) : null), () => f(null));
  }, () => { clearTimeout(demora); f(null); });
  return () => { clearTimeout(demora); pararLink(); pararBolao(); };
}

// --- arquivos dos recibos --------------------------------------------------------
// arquivos/ guarda a ficha e conteudos/ guarda o arquivo em pedaços de texto. Ficam
// fora de boloes/ para a lista de jogos não baixar os arquivos junto.
export const LIMITE_ARQUIVO = 12 * 1024 * 1024;
const PEDACO = 750000; // múltiplo de 3: cada pedaço vira texto sozinho, sem sobra
const donoDe = (b) => b.dono?.uid || auth.currentUser.uid;
const nomeLimpo = (n) => n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(-90) || 'recibo';

const emTexto = (blob) => new Promise((ok, falha) => {
  const l = new FileReader();
  l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1));
  l.onerror = () => falha(l.error);
  l.readAsDataURL(blob);
});

/** Guarda o PDF como veio; foto vira WebP para ocupar menos espaço. */
export async function guardarArquivo(b, arquivo) {
  const pdf = arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name || '');
  const corpo = pdf ? arquivo : await paraWebp(arquivo, { lado: 2400, qualidade: 0.82 });
  if (corpo.size > LIMITE_ARQUIVO) throw Object.assign(new Error(), { code: 'app/arquivo-grande' });
  const nome = nomeLimpo(arquivo.name || 'Foto.webp');
  const pai = `${donoDe(b)}/${b.id}`, id = push(ref(db, `arquivos/${pai}`)).key;
  const partes = Math.ceil(corpo.size / PEDACO);
  for (let i = 0; i < partes; i++) {
    await set(ref(db, `conteudos/${pai}/${id}/p${String(i).padStart(2, '0')}`), await emTexto(corpo.slice(i * PEDACO, (i + 1) * PEDACO)));
  }
  // A ficha vai por último: só aparece na lista o que chegou inteiro.
  await set(ref(db, `arquivos/${pai}/${id}`), {
    nome: pdf ? nome : `${nome.replace(/\.[a-z0-9]{2,5}$/i, '')}.webp`, tipo: pdf ? 'application/pdf' : 'image/webp', tamanho: corpo.size, partes, em: serverTimestamp(),
  });
}
export function observarArquivos(b, f) {
  return onValue(ref(db, `arquivos/${donoDe(b)}/${b.id}`), (s) => f(Object.entries(s.val() || {}).map(([id, a]) => ({ id, ...a })).sort((x, y) => x.em - y.em)), () => f([]));
}
export async function baixarArquivo(b, a) {
  const pedacos = [];
  for (let i = 0; i < a.partes; i++) {
    const t = (await get(ref(db, `conteudos/${donoDe(b)}/${b.id}/${a.id}/p${String(i).padStart(2, '0')}`))).val();
    if (!t) throw Object.assign(new Error(), { code: 'app/arquivo-sumiu' });
    pedacos.push(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)));
  }
  return new Blob(pedacos, { type: a.tipo === 'application/pdf' ? 'application/pdf' : 'image/webp' });
}
export async function apagarArquivo(b, id) {
  await remove(ref(db, `arquivos/${donoDe(b)}/${b.id}/${id}`));
  await remove(ref(db, `conteudos/${donoDe(b)}/${b.id}/${id}`));
}
async function apagarArquivos(id) {
  const uid = auth.currentUser.uid;
  for (const c of ['arquivos', 'conteudos']) {
    // Com as regras antigas não existe arquivo guardado, e a recusa não pode impedir de apagar os jogos.
    await remove(ref(db, `${c}/${uid}/${id}`)).catch((e) => { if (!negado(e)) throw e; });
  }
}

export const guardarResultado = (b, r) => update(lugar(b), {
  resultado: r && {
    d: paraTexto(r.dezenas), fonte: r.fonte, em: agora(),
    ...(r.dezenas2 ? { d2: paraTexto(r.dezenas2) } : {}), ...(r.extra ? { x: r.extra.slice(0, 40) } : {}),
    ...(r.concurso ? { concurso: r.concurso } : {}), ...(r.data ? { data: r.data } : {}),
    ...(r.premios && Object.keys(r.premios).length ? { premios: b.loteria === 'mega' ? trocarChaves(r.premios, { p1: 'f6', p2: 'f5', p3: 'f4' }) : r.premios } : {}),
  },
});

// --- compartilhamento ----------------------------------------------------------
// membros/{dono}/{bolao}/{convidado} dá o acesso; comigo/{convidado}/{bolao} é o atalho.
// Quem recebe sempre vê e confere; o dono escolhe o que mais essa pessoa pode fazer.
export const PODERES = ['adicionar', 'editar', 'remover', 'baixar'];
export const poder = (v) => Object.fromEntries(PODERES.map((p) => [p, v?.[p] === true]));
const guardarPoder = (p) => (PODERES.some((k) => p[k]) ? { em: serverTimestamp(), ...poder(p) } : serverTimestamp());
export const compartilhar = (id, uid, pode) => update(ref(db), { [`membros/${auth.currentUser.uid}/${id}/${uid}`]: guardarPoder(pode), [`comigo/${uid}/${id}`]: auth.currentUser.uid });
export const mudarPoder = (id, uid, pode) => set(ref(db, `membros/${auth.currentUser.uid}/${id}/${uid}`), guardarPoder(pode));
export const descompartilhar = (id, uid) => update(ref(db), { [`membros/${auth.currentUser.uid}/${id}/${uid}`]: null, [`comigo/${uid}/${id}`]: null });
export const sairDoBolao = (b) => update(ref(db), { [`membros/${b.dono.uid}/${b.id}/${auth.currentUser.uid}`]: null, [`comigo/${auth.currentUser.uid}/${b.id}`]: null });

const lerPublico = async (uid) => ({ uid, ...((await get(ref(db, `publico/${uid}`)).catch(() => null))?.val() || { nome: 'Conta apagada', arroba: '' }) });

const abrirMembros = async (v) => (await Promise.all(Object.entries(v || {}).map(async ([uid, p]) => ({ ...await lerPublico(uid), pode: poder(p) })))).sort((a, b) => a.nome.localeCompare(b.nome));

export function observarMembros(id, f, falha) {
  return onValue(ref(db, `membros/${auth.currentUser.uid}/${id}`), async (s) => f(await abrirMembros(s.val())), falha);
}

/** Com quem compartilhei cada bolão: { bolao: [pessoas] }. */
export function observarCompartilhados(f) {
  return onValue(ref(db, `membros/${auth.currentUser.uid}`), async (s) => {
    f(Object.fromEntries(await Promise.all(Object.entries(s.val() || {}).map(async ([id, v]) => [id, await abrirMembros(v)]))));
  }, (e) => { console.warn('membros', e.message); f({}); });
}

/** Bolões que outras pessoas compartilharam comigo, atualizados ao vivo. */
export function observarRecebidos(f) {
  const abertos = new Map(); // id -> { dono, parar, bolao }
  const publicar = () => {
    if ([...abertos.values()].some((x) => x.bolao === undefined || (x.bolao && x.pode === undefined))) return; // espera todos responderem
    f([...abertos.values()].filter((x) => x.bolao).map((x) => ({ ...x.bolao, pode: x.pode })));
  };
  const parar = onValue(ref(db, `comigo/${auth.currentUser.uid}`), (s) => {
    const agoraTem = s.val() || {};
    for (const [id, x] of abertos) if (agoraTem[id] !== x.dono) { x.parar(); abertos.delete(id); }
    for (const [id, dono] of Object.entries(agoraTem)) {
      if (abertos.has(id)) continue;
      const x = { dono, bolao: undefined, pode: undefined, parar: () => {} };
      abertos.set(id, x);
      const quem = lerPublico(dono);
      const pararPoder = onValue(ref(db, `membros/${dono}/${id}/${auth.currentUser.uid}`), (v) => { x.pode = poder(v.val()); publicar(); }, () => { x.pode = poder(null); publicar(); });
      const pararBolao = onValue(ref(db, `boloes/${dono}/${id}`), async (v) => {
        const valor = v.val(), d = await quem;
        if (abertos.get(id) !== x) return;
        x.bolao = valor && valor.expiraEm > agora() ? { ...abrirBolao(id, valor), dono: d } : null;
        publicar();
      }, () => { x.bolao = null; publicar(); }); // vencido ou acesso retirado
      x.parar = () => { pararPoder(); pararBolao(); };
    }
    publicar();
  }, (e) => { console.warn('compartilhados', e.message); f([]); });
  return () => { parar(); for (const x of abertos.values()) x.parar(); };
}

const ERROS = {
  'app/arquivo-grande': 'O arquivo passa de 12 MB.',
  'app/arquivo-sumiu': 'Este arquivo não está mais completo no sistema.',
  'app/imagem-ruim': 'Não consegui abrir esta imagem. Use JPG, PNG ou WebP.',
  'app/arroba-em-uso': 'Este @ já é de outra pessoa. Escolha outro.',
  'auth/invalid-credential': 'E-mail ou senha não conferem.',
  'auth/wrong-password': 'E-mail ou senha não conferem.',
  'auth/user-not-found': 'E-mail ou senha não conferem.',
  'auth/invalid-email': 'Este e-mail não parece válido.',
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Entre com ela ou recupere a senha.',
  'auth/weak-password': 'Use uma senha com pelo menos 8 caracteres.',
  'auth/password-does-not-meet-requirements': 'A senha é fraca demais. Misture letras e números.',
  'auth/too-many-requests': 'Muitas tentativas seguidas. Espere alguns minutos.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups para este site.',
  'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar.',
  'auth/cancelled-popup-request': 'A janela do Google foi fechada antes de terminar.',
  'auth/account-exists-with-different-credential': 'Este e-mail já tem conta com senha. Entre com e-mail e senha.',
  'auth/unauthorized-domain': 'Este endereço ainda não está liberado no Firebase (Authentication > Configurações > Domínios autorizados).',
  'auth/operation-not-allowed': 'Este tipo de login ainda não foi ativado no Firebase (Authentication > Método de login).',
  'auth/configuration-not-found': 'O login ainda não foi ativado no Firebase (Authentication > Começar).',
  'auth/requires-recent-login': 'Por segurança, saia, entre de novo e repita a exclusão.',
  'auth/user-mismatch': 'Escolha a mesma conta Google com que você entrou.',
};
export function explicar(e) {
  if (ERROS[e?.code]) return ERROS[e.code];
  if (/permission.denied/i.test(e?.code + e?.message)) return 'O banco recusou a operação. Confira se a versão mais nova de database.rules.json foi publicada no Firebase.';
  console.error(e);
  return 'Algo deu errado. Verifique a conexão e tente de novo.';
}
