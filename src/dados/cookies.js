// Escolha de cookies. Nada opcional liga antes de a pessoa permitir.
import { useSyncExternalStore } from 'react';
import { VERSAO } from '../comum/privacidade.js';

const CHAVE = 'cm-cookies';
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());

function ler() {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE));
    return v?.versao === VERSAO && typeof v.estatisticas === 'boolean' ? v : null; // política nova, pergunta nova
  } catch { return null; }
}
let escolha = ler();
let aberto = !escolha;
let foto = { escolha, aberto };

function mudar(novo) { ({ escolha, aberto } = { escolha, aberto, ...novo }); foto = { escolha, aberto }; avisar(); }

export const permitiuEstatisticas = () => escolha?.estatisticas === true;
export const abrirCookies = () => mudar({ aberto: true });
export function escolherCookies(estatisticas) {
  const v = { versao: VERSAO, estatisticas, em: new Date().toISOString() };
  try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch { /* navegação privada: vale só nesta visita */ }
  mudar({ escolha: v, aberto: false });
}
export const observarCookies = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const useCookies = () => useSyncExternalStore(observarCookies, () => foto);
