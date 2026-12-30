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
export const observarPessoa = (f) => { avisarPessoa = () => f(pessoa(auth.currentUser)); return onAuthStateChanged(auth, (u) => f(pessoa(u))); };

async function garantirCadastro(u, nome) {
  const r = ref(db, `usuarios/${u.uid}`);
  if ((await get(r)).exists()) return;
  await set(r, { nome: (nome || u.displayName || u.email.split('@')[0]).slice(0, 120), email: u.email, criadoEm: serverTimestamp() });
}

export async function cadastrar({ nome, email, senha }) {
  const { user } = await createUserWithEmailAndPassword(auth, email, senha);
  await updateProfile(user, { displayName: nome });
  avisarPessoa(); // o nome chega depois do login automático
  await garantirCadastro(user, nome).catch((e) => console.warn('cadastro', e.message));
  return pessoa(user);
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
  await Promise.all(Object.keys(meus).map((id) => remove(ref(db, `boloes/${u.uid}/${id}`))));
  await remove(ref(db, `usuarios/${u.uid}`));
  await deleteUser(u);
}

// --- bolões ------------------------------------------------------------------
const abrirBolao = (id, v) => ({
  id, nome: v.nome, concurso: v.concurso || null, criadoEm: v.criadoEm, expiraEm: v.expiraEm,
  jogos: Object.entries(v.jogos || {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, j]) => ({ id: k, dezenas: deTexto(j.d), nome: j.p || '' })),
  resultado: v.resultado ? { ...v.resultado, dezenas: deTexto(v.resultado.d) } : null,
});
const guardarJogos = (jogos, inicio = 0) => Object.fromEntries(jogos.map((j, i) => [
  'j' + String(inicio + i).padStart(5, '0'),
  { d: paraTexto(j.dezenas), ...(j.nome?.trim() ? { p: j.nome.trim().slice(0, 60) } : {}) },
]));
const caminho = (id = '') => ref(db, `boloes/${auth.currentUser.uid}/${id}`);

/** Acompanha os bolões e apaga os que passaram de 90 dias. */
export function observarBoloes(f, falha) {
  const uid = auth.currentUser.uid;
  return onValue(ref(db, `boloes/${uid}`), (s) => {
    const vivos = [];
    for (const [id, v] of Object.entries(s.val() || {})) {
      if (v.expiraEm <= agora()) remove(ref(db, `boloes/${uid}/${id}`)).catch(() => {});
      else vivos.push(abrirBolao(id, v));
    }
    f(vivos.sort((a, b) => b.criadoEm - a.criadoEm));
  }, falha);
}

export async function criarBolao({ nome, concurso, jogos }) {
  const r = push(caminho());
  await set(r, {
    nome: nome.trim().slice(0, 80), ...(concurso ? { concurso } : {}),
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
export const mudarJogo = (id, jogo) => set(caminho(`${id}/jogos/${jogo.id}`), { d: paraTexto(jogo.dezenas), ...(jogo.nome?.trim() ? { p: jogo.nome.trim().slice(0, 60) } : {}) });
export const apagarBolao = (id) => remove(caminho(id));
export const guardarResultado = (id, r) => update(caminho(id), {
  resultado: r && {
    d: paraTexto(r.dezenas), fonte: r.fonte, em: agora(),
    ...(r.concurso ? { concurso: r.concurso } : {}), ...(r.data ? { data: r.data } : {}),
    ...(r.premios && Object.keys(r.premios).length ? { premios: r.premios } : {}),
  },
});

const ERROS = {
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
  if (/permission.denied/i.test(e?.code + e?.message)) return 'O banco recusou a operação. Confira se as regras de database.rules.json foram publicadas no Firebase.';
  console.error(e);
  return 'Algo deu errado. Verifique a conexão e tente de novo.';
}
