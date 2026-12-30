import { useState } from 'react';
import { Link } from 'react-router-dom';
import Dezenas from '../partes/Dezenas.jsx';
import Icone from '../partes/Icone.jsx';
import Rodape, { REPOSITORIO } from '../partes/Rodape.jsx';
import { BotaoInstalar } from '../partes/Instalar.jsx';
import Vandinho from '../partes/Vandinho.jsx';
import { conferirJogo, dd, FAIXAS } from '../comum/conferencia.js';

// Jogos inventados, só para mostrar a conferência funcionando.
const EXEMPLO = [
  { letra: 'A', d: [4, 11, 19, 28, 37, 52] },
  { letra: 'B', d: [7, 13, 22, 35, 46, 58] },
  { letra: 'C', d: [2, 16, 25, 31, 44, 60] },
];

function sortear(anterior) {
  const j = EXEMPLO[(anterior.i + 1) % 3].d;
  const quantos = [5, 6, 4][(anterior.i + 1) % 3];
  const s = new Set([...j].sort(() => Math.random() - 0.5).slice(0, quantos));
  while (s.size < 6) {
    const n = 1 + Math.floor(Math.random() * 60);
    if (!j.includes(n)) s.add(n);
  }
  return { i: (anterior.i + 1) % 3, d: [...s].sort((a, b) => a - b) };
}

function ReciboVivo() {
  const [s, setS] = useState({ i: 1, d: [7, 13, 25, 35, 46, 51] });
  return (
    <div className="demo">
      <div className="recibo" aria-live="polite">
        <p className="recibo-topo">Jogos de exemplo</p>
        <ul>
          {EXEMPLO.map((j) => {
            const c = conferirJogo(j.d, s.d);
            return (
              <li key={j.letra + s.d.join()}>
                <span className="recibo-letra">{j.letra}</span>
                <Dezenas lista={j.d} certas={c.certas} animar />
                <span className={c.faixa ? 'recibo-res ganhou' : 'recibo-res'}>{c.faixa ? FAIXAS[c.acertos].nome : `${c.acertos} ${c.acertos === 1 ? 'acerto' : 'acertos'}`}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="demo-sorteio">
        <ol className="bolas" aria-label="Dezenas sorteadas no exemplo">{s.d.map((n) => <li key={n}>{dd(n)}</li>)}</ol>
        <button type="button" className="botao contorno" onClick={() => setS(sortear)}>Sortear outro exemplo</button>
      </div>
    </div>
  );
}

const PASSOS = [
  { t: 'Envie o PDF ou tire a foto', p: 'Vale o PDF escaneado com vários recibos, o comprovante do app da CAIXA ou uma foto. No celular, a câmera abre dentro do próprio sistema e você fotografa um recibo atrás do outro.', img: 'enviar', alt: 'Tela de envio com os botões Escolher PDF ou fotos e Tirar foto agora' },
  { t: 'Compare a leitura com o recibo', p: 'Cada jogo aparece ao lado do recorte do seu comprovante. O sistema soma o valor pago para avisar se faltou algum jogo e deixa você corrigir marcando no volante.', img: 'revisar', alt: 'Tela de revisão com o recorte do recibo ao lado das dezenas lidas' },
  { t: 'Busque ou digite o resultado', p: 'Um toque busca o resultado oficial do concurso impresso no recibo. Se preferir, digite as seis dezenas.', img: 'resultado', alt: 'Tela do bolão com o botão Buscar resultado oficial e seis campos para digitar as dezenas' },
  { t: 'Veja jogo por jogo', p: 'As dezenas certas ficam circuladas, os premiados sobem para o topo e o resumo vai para o grupo do bolão em um toque.', img: 'conferir', alt: 'Tela da conferência com jogos premiados no topo e dezenas certas circuladas' },
  { t: 'Compartilhe pelo @', p: 'Cada pessoa tem um @ no sistema. Digite o @ dos colegas e o bolão aparece na conta deles, com os jogos e o resultado ao vivo. Só você muda os jogos.', img: 'compartilhar', alt: 'Janela Compartilhar bolão com a busca por @ e a lista de quem já tem acesso' },
];

export default function Landing() {
  return (
    <div className="landing">
      <div className="heroi">
        <header className="largura land-topo">
          <nav aria-label="Principal">
            <a href="#como">Como funciona</a>
            <a href="#vandinho">Vandinho</a>
            <a href="#codigo" className="so-largo">Open source</a>
          </nav>
          <Link to="/entrar" className="botao contorno">Entrar</Link>
        </header>
        <div className="largura heroi-grade">
          <div className="heroi-texto">
            <img className="heroi-logo" src="/logo.webp" width="960" height="525" alt="Confere-Mega" fetchPriority="high" />
            <h1>Confira o bolão inteiro pelo PDF ou pela foto</h1>
            <p>Envie os recibos da Mega-Sena, busque o resultado oficial e veja na hora quem fez quadra, quina ou sena.</p>
            <div className="acoes">
              <Link to="/cadastro" className="botao lima grande">Conferir meus jogos</Link>
              <BotaoInstalar classe="botao contorno grande" />
            </div>
          </div>
          <ReciboVivo />
        </div>
      </div>

      <section id="como" className="como">
        <div className="largura">
          <h2>Como funciona</h2>
          <ol className="como-passos">
            {PASSOS.map((s) => (
              <li key={s.img}>
                <div className="como-texto"><h3>{s.t}</h3><p>{s.p}</p></div>
                <picture>
                  <source media="(max-width: 640px)" srcSet={`/telas/${s.img}-celular.webp`} width="780" height="1200" />
                  <img src={`/telas/${s.img}.webp`} width="1440" height="960" alt={s.alt} loading="lazy" />
                </picture>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="faixas">
        <div className="largura faixas-grade">
          <h2>O que cada acerto vale</h2>
          <ul>
            {[[4, [5, 12, 23, 34], [41, 56]], [5, [5, 12, 23, 34, 41], [56]], [6, [5, 12, 23, 34, 41, 56], []]].map(([n, certas, resto]) => (
              <li key={n}><Dezenas lista={[...certas, ...resto]} certas={certas} /><p><strong>{FAIXAS[n].nome}</strong>{n} acertos</p></li>
            ))}
          </ul>
        </div>
      </section>

      <Vandinho />

      <section className="saber">
        <div className="largura saber-grade">
          <h2>Bom saber antes de usar</h2>
          <dl>
            <div><dt>Seus jogos ficam 90 dias</dt><dd>É o mesmo prazo impresso no recibo para retirar o prêmio. Depois disso eles são apagados.</dd></div>
            <div><dt>O PDF e a foto não são guardados</dt><dd>A leitura acontece no seu aparelho. Só dezenas, nomes e concurso vão para a sua conta, e só vê um bolão quem você escolher.</dd></div>
            <div><dt>Funciona como aplicativo</dt><dd>Instale no celular ou no computador sem passar por loja. No iPhone, pelo menu Compartilhar.</dd></div>
            <div><dt>O recibo continua valendo</dt><dd>O sistema ajuda a conferir, mas quem comprova a aposta é o recibo impresso. Guarde-o.</dd></div>
          </dl>
        </div>
      </section>

      <section id="codigo" className="codigo">
        <div className="largura codigo-linha">
          <div>
            <h2>Este projeto é open source</h2>
            <p>O código está aberto no GitHub, sob licença MIT. Você pode estudar, usar no seu bolão, apontar um erro ou mandar uma melhoria.</p>
          </div>
          <a className="botao" href={REPOSITORIO} target="_blank" rel="noopener"><Icone nome="dividir" />Abrir no GitHub</a>
        </div>
      </section>
      <Rodape />
    </div>
  );
}
