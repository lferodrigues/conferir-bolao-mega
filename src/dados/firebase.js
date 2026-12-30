// Ligação com o Firebase (Auth + Realtime Database).
// Estes valores são públicos por natureza: quem protege os dados são as
// regras em database.rules.json, não o segredo da chave.
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail, signOut, deleteUser, connectAuthEmulator,
} from 'firebase/auth';
import {
  getDatabase, ref, get, set, update, push, remove, onValue, serverTimestamp, connectDatabaseEmulator,
} from 'firebase/database';
import { PRAZO, deTexto, paraTexto } from '../comum/conferencia.js';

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

if (import.meta.env.VITE_EMULADOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
} else if (import.meta.env.PROD) {
  import('firebase/analytics')
    .then(async ({ getAnalytics, isSupported }) => { if (await isSupported()) getAnalytics(app); })
    .catch(() => {});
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

async function garantirCadastro(u, nome) {
  const r = ref(db, `usuarios/${u.uid}`);
  if ((await get(r)).exists()) return;
  await set(r, { nome: (nome || u.displayName || u.email.split('@')[0]).slice(0, 120), email: u.email, criadoEm: serverTimestamp() });
}

export async function cadastrar({ nome, email, senha }) {
  cadastrando = true;
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, senha);
    await updateProfile(user, { displayName: nome }).catch((e) => console.warn('nome', e.message));
    garantirCadastro(user, nome).catch((e) => console.warn('cadastro', e.message));
  } finally {
    cadastrando = false;
    if (auth.currentUser) avisarPessoa();
  }
}
export async function entrar({ email, senha }) {
  return pessoa((await signInWithEmailAndPassword(auth, email, senha)).user);
}
export async function entrarComGoogle() {
  const provedor = new GoogleAuthProvider();
  provedor.setCustomParameters({ prompt: 'select_account' });
  const { user } = await signInWithPopup(auth, provedor);
  await garantirCadastro(user).catch((e) => console.warn('cadastro', e.message));
  return pessoa(user);
}
export const esqueciSenha = (email) => sendPasswordResetEmail(auth, email);
export const sair = () => signOut(auth);
export const token = () => auth.currentUser?.getIdToken();

export async function apagarConta() {
  const u = auth.currentUser;
  // O Firebase só apaga a conta com login recente: verifica antes de mexer nos dados.
  const login = Date.parse(u.metadata.lastSignInTime);
  if (agora() - login > 4 * 60 * 1000) throw Object.assign(new Error(), { code: 'auth/requires-recent-login' });
  const meus = (await get(ref(db, `boloes/${u.uid}`))).val() || {};
  for (const id of Object.keys(meus)) await apagarBolao(id);
  const recebidos = (await get(ref(db, `comigo/${u.uid}`)).catch(() => null))?.val() || {};
  for (const [id, dono] of Object.entries(recebidos)) await sairDoBolao({ id, dono: { uid: dono } });
  const meu = (await get(ref(db, `publico/${u.uid}`)).catch(() => null))?.val();
  if (meu) await update(ref(db), { [`publico/${u.uid}`]: null, [`arrobas/${meu.arroba}`]: null });
  await remove(ref(db, `usuarios/${u.uid}`));
  await deleteUser(u);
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
async function gravarPerfil(uid, { nome, arroba, antigo }) {
  await update(ref(db), {
    ...(antigo && antigo !== arroba ? { [`arrobas/${antigo}`]: null } : {}),
    [`arrobas/${arroba}`]: uid,
    [`publico/${uid}`]: { nome, arroba },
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

export async function salvarPerfil({ nome, arroba, antigo }) {
  const u = auth.currentUser;
  if (arroba !== antigo) {
    const dono = (await get(ref(db, `arrobas/${arroba}`))).val();
    if (RESERVADOS.test(arroba) || (dono && dono !== u.uid)) throw Object.assign(new Error(), { code: 'app/arroba-em-uso' });
  }
  await gravarPerfil(u.uid, { nome, arroba, antigo });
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
    id, loteria: lot, nome: v.nome, concurso: v.concurso || null, criadoEm: v.criadoEm, expiraEm: v.expiraEm,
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
const guardarJogos = (jogos, inicio = 0) => Object.fromEntries(jogos.map((j, i) => ['j' + String(inicio + i).padStart(5, '0'), guardarJogo(j)]));
const caminho = (id = '') => ref(db, `boloes/${auth.currentUser.uid}/${id}`);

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
  const ultimo = Math.max(-1, ...bolao.jogos.map((j) => Number(j.id.slice(1)) || 0));
  const novos = guardarJogos(jogos, ultimo + 1);
  await update(caminho(bolao.id), Object.fromEntries(Object.entries(novos).map(([k, v]) => [`jogos/${k}`, v])));
}
export const mudarBolao = (id, dados) => update(caminho(id), dados);
export const mudarJogo = (id, jogo) => set(caminho(`${id}/jogos/${jogo.id}`), guardarJogo(jogo));
export async function apagarBolao(id) {
  const uid = auth.currentUser.uid;
  const quem = (await get(ref(db, `membros/${uid}/${id}`)).catch(() => null))?.val() || {};
  const caminhos = { [`boloes/${uid}/${id}`]: null };
  for (const m of Object.keys(quem)) { caminhos[`membros/${uid}/${id}/${m}`] = null; caminhos[`comigo/${m}/${id}`] = null; }
  await update(ref(db), caminhos);
}
export const guardarResultado = (id, r, lot = 'mega') => update(caminho(id), {
  resultado: r && {
    d: paraTexto(r.dezenas), fonte: r.fonte, em: agora(),
    ...(r.dezenas2 ? { d2: paraTexto(r.dezenas2) } : {}), ...(r.extra ? { x: r.extra.slice(0, 40) } : {}),
    ...(r.concurso ? { concurso: r.concurso } : {}), ...(r.data ? { data: r.data } : {}),
    ...(r.premios && Object.keys(r.premios).length ? { premios: lot === 'mega' ? trocarChaves(r.premios, { p1: 'f6', p2: 'f5', p3: 'f4' }) : r.premios } : {}),
  },
});

// --- compartilhamento ----------------------------------------------------------
// membros/{dono}/{bolao}/{convidado} dá o acesso; comigo/{convidado}/{bolao} é o atalho.
export const compartilhar = (id, uid) => update(ref(db), { [`membros/${auth.currentUser.uid}/${id}/${uid}`]: serverTimestamp(), [`comigo/${uid}/${id}`]: auth.currentUser.uid });
export const descompartilhar = (id, uid) => update(ref(db), { [`membros/${auth.currentUser.uid}/${id}/${uid}`]: null, [`comigo/${uid}/${id}`]: null });
export const sairDoBolao = (b) => update(ref(db), { [`membros/${b.dono.uid}/${b.id}/${auth.currentUser.uid}`]: null, [`comigo/${auth.currentUser.uid}/${b.id}`]: null });

const lerPublico = async (uid) => ({ uid, ...((await get(ref(db, `publico/${uid}`)).catch(() => null))?.val() || { nome: 'Conta apagada', arroba: '' }) });

export function observarMembros(id, f, falha) {
  return onValue(ref(db, `membros/${auth.currentUser.uid}/${id}`), async (s) => {
    f((await Promise.all(Object.keys(s.val() || {}).map(lerPublico))).sort((a, b) => a.nome.localeCompare(b.nome)));
  }, falha);
}

/** Bolões que outras pessoas compartilharam comigo, atualizados ao vivo. */
export function observarRecebidos(f) {
  const abertos = new Map(); // id -> { dono, parar, bolao }
  const publicar = () => {
    if ([...abertos.values()].some((x) => x.bolao === undefined)) return; // espera todos responderem
    f([...abertos.values()].map((x) => x.bolao).filter(Boolean));
  };
  const parar = onValue(ref(db, `comigo/${auth.currentUser.uid}`), (s) => {
    const agoraTem = s.val() || {};
    for (const [id, x] of abertos) if (agoraTem[id] !== x.dono) { x.parar(); abertos.delete(id); }
    for (const [id, dono] of Object.entries(agoraTem)) {
      if (abertos.has(id)) continue;
      const x = { dono, bolao: undefined, parar: () => {} };
      abertos.set(id, x);
      const quem = lerPublico(dono);
      x.parar = onValue(ref(db, `boloes/${dono}/${id}`), async (v) => {
        const valor = v.val(), d = await quem;
        if (abertos.get(id) !== x) return;
        x.bolao = valor && valor.expiraEm > agora() ? { ...abrirBolao(id, valor), dono: d } : null;
        publicar();
      }, () => { x.bolao = null; publicar(); }); // vencido ou acesso retirado
    }
    publicar();
  }, (e) => { console.warn('compartilhados', e.message); f([]); });
  return () => { parar(); for (const x of abertos.values()) x.parar(); };
}

const ERROS = {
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
  'auth/requires-recent-login': 'Por segurança, saia, entre de novo e repita a exclusão em até 4 minutos.',
};
export function explicar(e) {
  if (ERROS[e?.code]) return ERROS[e.code];
  if (/permission.denied/i.test(e?.code + e?.message)) return 'O banco recusou a operação. Confira se a versão mais nova de database.rules.json foi publicada no Firebase.';
  console.error(e);
  return 'Algo deu errado. Verifique a conexão e tente de novo.';
}
