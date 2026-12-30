import { useState } from 'react';
import { Link } from 'react-router-dom';
import Dezenas from '../partes/Dezenas.jsx';
import Icone from '../partes/Icone.jsx';
import Rodape, { REPOSITORIO } from '../partes/Rodape.jsx';
import { BotaoInstalar } from '../partes/Instalar.jsx';
import Vandinho from '../partes/Vandinho.jsx';
import { FAIXAS_MEGA, conferirJogo, dd } from '../comum/conferencia.js';
import { LOTERIAS } from '../comum/loterias.js';

// Jogos inventados, só para mostrar a conferência funcionando.
const EXEMPLO = [
  { letra: 'A', d: [4, 11, 19, 28, 37, 52] },
  { letra: 'B', d: [7, 13, 22, 35, 46, 58] },
  { letra: 'C', d: [2, 16, 25, 31, 44, 60] },
];

const GANHA = {
  mega: 'com 4, 5 ou 6 acertos', lotofacil: 'de 11 a 15 acertos', quina: 'de 2 a 5 acertos', lotomania: 'de 15 a 20 acertos, ou nenhum',
  dupla: 'de 3 a 6 acertos, nos dois sorteios', timemania: 'de 3 a 7 acertos, e o Time do Coração', diadesorte: 'de 4 a 7 acertos, e o Mês da Sorte',
  supersete: 'de 3 a 7 colunas', milionaria: 'a partir de 2 números, com os trevos', loteca: 'com 13 ou 14 partidas', federal: 'nos 5 prêmios, na milhar, centena, dezena e unidade',
};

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
            const c = conferirJogo({ dezenas: j.d }, { dezenas: s.d });
            return (
              <li key={j.letra + s.d.join()}>
                <span className="recibo-letra">{j.letra}</span>
                <Dezenas lista={j.d} certas={c.certas} animar />
                <span className={c.faixa ? 'recibo-res ganhou' : 'recibo-res'}>{c.faixa ? c.faixa.nome : `${c.acertos} ${c.acertos === 1 ? 'acerto' : 'acertos'}`}</span>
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
  { t: 'Compare a leitura com o recibo', p: 'Cada jogo aparece ao lado do recorte do seu comprovante. O sistema soma o valor pago para avisar se faltou algum jogo e deixa você corrigir marcando no volante. Recibos de loterias diferentes no mesmo PDF são separados sozinhos.', img: 'revisar', alt: 'Tela de revisão com o recorte do recibo ao lado das dezenas lidas' },
  { t: 'Busque ou digite o resultado', p: 'Um toque busca o resultado oficial do concurso impresso no recibo. Se preferir, digite os números sorteados.', img: 'resultado', alt: 'Tela do bolão com o botão Buscar resultado oficial e seis campos para digitar as dezenas' },
  { t: 'Veja jogo por jogo', p: 'As dezenas certas ficam circuladas, os premiados sobem para o topo e o resumo vai para o grupo do bolão em um toque.', img: 'conferir', alt: 'Tela da conferência com jogos premiados no topo e dezenas certas circuladas' },
  { t: 'Compartilhe pelo @', p: 'Cada pessoa tem um @ no sistema. Digite o @ dos colegas e o bolão aparece na conta deles, com os jogos e o resultado ao vivo. Você decide quem só vê e quem pode adicionar, editar ou remover jogos.', img: 'compartilhar', alt: 'Janela Compartilhar bolão com a busca por @, as permissões e a lista de quem já tem acesso' },
];

export default function Landing() {
  return (
    <div className="landing">
      <div className="heroi">
        <header className="largura land-topo">
          <nav aria-label="Principal">
            <a href="#como">Como funciona</a>
            <a href="#loterias" className="so-largo">Loterias</a>
            <a href="#vandinho">Vandinho</a>
            <a href="#codigo" className="so-largo">Open source</a>
          </nav>
          <Link to="/entrar" className="botao contorno">Entrar</Link>
        </header>
        <div className="largura heroi-grade">
          <div className="heroi-texto">
            <img className="heroi-logo" src="/logo.webp" width="960" height="525" alt="Confere-Mega" fetchPriority="high" />
            <h1>Confira o bolão inteiro pelo PDF ou pela foto</h1>
            <p>Mega-Sena, Lotofácil, Quina e todas as outras loterias da CAIXA. Envie os recibos, busque o resultado oficial e veja na hora quais jogos ganharam.</p>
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

      <section className="faixas" id="loterias">
        <div className="largura faixas-grade">
          <div className="faixas-texto">
            <h2>Confere todas as loterias da CAIXA</h2>
            <p>Na Mega-Sena, 4 acertos dão quadra, 5 dão quina e 6 dão a sena completa. Nas outras, o sistema aplica a regra de cada uma, inclusive trevos, Mês da Sorte e Time do Coração.</p>
            <ul className="mega-faixas">
              {[4, 5, 6].map((n) => (
                <li key={n}><Dezenas lista={[5, 12, 23, 34, 41, 56]} certas={[0, 1, 2, 3, 4, 5].slice(0, n)} /><strong>{FAIXAS_MEGA[n]}</strong></li>
              ))}
            </ul>
          </div>
          <ul className="lista-loterias">
            {LOTERIAS.map((l) => <li key={l.id}><strong>{l.nome}</strong><span>{GANHA[l.id]}</span></li>)}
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
            <div><dt>Seus dados são seus</dt><dd>Veja, baixe ou exclua tudo quando quiser. A <Link to="/privacidade">Política de Privacidade</Link> mostra o que usamos e por quê.</dd></div>
            <div><dt>Só para maiores de 18 anos</dt><dd>O site não vende apostas. Ele só confere as que você já fez.</dd></div>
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
