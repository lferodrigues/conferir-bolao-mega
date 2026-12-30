import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icone from './Icone.jsx';
import { TELAS, telaDe } from '../comum/ajuda.js';
import { perguntar, useConversa } from '../dados/conversa.js';

/** Personagem original: uma bolinha de sorteio de boné. */
function Boneco({ mudo = false }) {
  return (
    <svg viewBox="0 0 240 220" {...(mudo ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Vandinho, uma bolinha de loteria sorridente, de bigode e boné amarelo' })}>
      <ellipse cx="120" cy="206" rx="66" ry="9" fill="#041e7c" opacity=".55" />
      <path d="M44 128c-16 4-26 16-25 31M196 128c14-6 22-20 19-36" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <circle cx="19" cy="163" r="10" fill="#fff" /><circle cx="214" cy="86" r="10" fill="#fff" />
      <circle cx="120" cy="124" r="78" fill="#0a8f2c" stroke="#fff" strokeWidth="7" />
      <path d="M52 146a72 72 0 0 0 136 0 76 76 0 0 1-136 0Z" fill="#056a1e" />
      <ellipse cx="120" cy="132" rx="54" ry="46" fill="#fff" />
      <ellipse cx="101" cy="120" rx="7" ry="10" fill="#050b33" /><ellipse cx="139" cy="120" rx="7" ry="10" fill="#050b33" />
      <circle cx="103.500" cy="116" r="2.600" fill="#fff" /><circle cx="141.500" cy="116" r="2.600" fill="#fff" />
      <path d="M90 104q10-7 20-2M130 102q10-5 20 2" fill="none" stroke="#050b33" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M120 139c-8-8-24-6-29 6 10 4 22 4 29-2 7 6 19 6 29 2-5-12-21-14-29-6Z" fill="#050b33" />
      <path d="M106 154q14 12 28 0" fill="none" stroke="#050b33" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M58 88c4-38 32-60 64-60s58 22 62 60c-40-14-86-14-126 0Z" fill="#ffc814" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
      <path d="M170 78c26 0 46 6 52 14-14 6-38 4-56-4Z" fill="#e0a800" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
      <text x="120" y="72" textAnchor="middle" fontSize="30" fontWeight="900" fill="#050b33" fontFamily="Archivo Variable, sans-serif">60</text>
    </svg>
  );
}

const SAUDACAO = {
  inicio: 'Oi, eu sou o Vandinho. Posso explicar como o Confere-Mega funciona ou calcular a sua chance em qualquer loteria da CAIXA. O que você quer saber?',
  outras: 'Oi, eu sou o Vandinho. Está com dúvida nesta tela ou sobre algum jogo? Pergunte.',
};

/** Atalho útil a partir da tela atual: nunca leva para onde a pessoa já está. */
function atalho(ir, tela, caminho) {
  if (!ir || ir[1] === caminho || (tela === 'bolao' && ir[1] === '/painel')) return null;
  return tela === 'inicio' && ir[1] === '/novo' ? ['Criar conta', '/cadastro'] : ir;
}

function Conversa({ tela, campo, aoSair }) {
  const { falas, pensando } = useConversa();
  const { pathname } = useLocation();
  const [texto, setTexto] = useState('');
  const rolagem = useRef(null);
  useEffect(() => { if (falas.length) rolagem.current.scrollTop = rolagem.current.scrollHeight; }, [falas, pensando]);

  const mandar = (q) => { if (q.trim() && !pensando) { setTexto(''); perguntar(q, tela); } };
  const usadas = new Set(falas.map((f) => f.content));
  const sugestoes = TELAS[tela].sugestoes.filter((s) => !usadas.has(s)).slice(0, falas.length ? 2 : 4);

  return (
    <div className="conversa">
      <div className="falas" ref={rolagem} role="log" aria-label="Conversa com o Vandinho" tabIndex={0}>
        <p className="fala">{SAUDACAO[tela === 'inicio' ? 'inicio' : 'outras']}</p>
        {falas.map((f, i) => {
          const ir = atalho(f.ir, tela, pathname);
          return (
            <div key={i} className={`fala ${f.role === 'user' ? 'minha' : ''} ${f.falha ? 'falha' : ''}`}>
              {f.content}
              {ir && <Link className="fala-ir" to={ir[1]} onClick={aoSair}>{ir[0]}</Link>}
            </div>
          );
        })}
        {pensando && <p className="fala pensando">Pensando…</p>}
      </div>
      {!pensando && sugestoes.length > 0 && (
        <div className="sugestoes">{sugestoes.map((s) => <button type="button" key={s} onClick={() => mandar(s)}>{s}</button>)}</div>
      )}
      <div>
        <form onSubmit={(e) => { e.preventDefault(); mandar(texto); }}>
          <input ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={400} aria-label="Sua pergunta para o Vandinho" placeholder="Escreva sua dúvida" autoComplete="off" />
          <button type="submit" className="botao" disabled={pensando || !texto.trim()}><Icone nome="mandar" />Perguntar</button>
        </form>
        <p className="miudo">O Vandinho pode errar. A pergunta é processada pela Groq, nos Estados Unidos, e o site não salva a conversa: não escreva dados pessoais. Loteria é para maiores de 18 anos.</p>
      </div>
    </div>
  );
}

/** Seção da página inicial. */
export default function Vandinho() {
  return (
    <section id="vandinho" className="vandinho">
      <div className="largura vandinho-grade">
        <div className="vandinho-ele">
          <Boneco />
          <h2>Ficou com dúvida? Pergunte ao Vandinho</h2>
          <p>Ele é a inteligência artificial do Confere-Mega. Explica como enviar, conferir e compartilhar os jogos, e também sabe as regras, os preços e a chance de ganhar em cada loteria.</p>
          <p>Depois de entrar, ele continua com você: o botão fica no canto de todas as telas.</p>
        </div>
        <Conversa tela="inicio" />
      </div>
    </section>
  );
}

/** Botão no canto de todas as telas. A conversa continua ao trocar de página. */
export function VandinhoFlutuante() {
  const tela = telaDe(useLocation().pathname);
  const [aberto, setAberto] = useState(false);
  const [naSecao, setNaSecao] = useState(false); // na página inicial, some enquanto a seção dele está à vista
  const campo = useRef(null);
  const botao = useRef(null);

  useEffect(() => {
    setNaSecao(false);
    const s = tela === 'inicio' && document.getElementById('vandinho');
    if (!s) return;
    const o = new IntersectionObserver(([e]) => setNaSecao(e.isIntersecting), { rootMargin: '-20% 0px' });
    o.observe(s);
    return () => o.disconnect();
  }, [tela]);

  const devolver = useRef(false); // fechou pelo teclado ou pelo X: o foco volta para o botão
  const fechar = () => { devolver.current = true; setAberto(false); };
  useEffect(() => {
    if (!aberto) {
      if (devolver.current) { devolver.current = false; botao.current?.focus(); }
      return;
    }
    // No celular o teclado cobriria a conversa logo de cara.
    if (matchMedia('(pointer: fine)').matches) campo.current.focus();
    const tecla = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) fechar(); };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [aberto]);

  if (!aberto) {
    return naSecao ? null : (
      <button type="button" ref={botao} className="vandinho-botao" aria-label="Tirar dúvidas com o Vandinho" onClick={() => setAberto(true)}>
        <Boneco mudo /><span>Dúvidas?</span>
      </button>
    );
  }
  return (
    <section className="vandinho-janela" role="dialog" aria-label="Vandinho, ajuda do Confere-Mega">
      <header>
        <Boneco mudo />
        <p><strong>Vandinho</strong><small>Ajuda do site e das loterias</small></p>
        <button type="button" className="so-icone" aria-label="Fechar conversa" onClick={fechar}><Icone nome="fechar" /></button>
      </header>
      <Conversa tela={tela} campo={campo} aoSair={() => { if (matchMedia('(max-width: 640px)').matches) setAberto(false); }} />
    </section>
  );
}
