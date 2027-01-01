import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { linkDeVisita, observarVisita } from '../dados/firebase.js';
import { conferirTudo } from '../comum/conferencia.js';
import { loteria } from '../comum/loterias.js';
import { ListaJogos, Placar, Resultado } from '../partes/Conferido.jsx';
import Icone from '../partes/Icone.jsx';
import Rodape from '../partes/Rodape.jsx';

/** Um bolão aberto pelo link do PDF, sem login. Só leitura. */
export default function Visita() {
  const { token } = useParams();
  const [b, setB] = useState(undefined); // undefined: abrindo; null: não existe mais; 'erro': sem conexão
  useEffect(() => { setB(undefined); return observarVisita(token, setB); }, [token]);

  return (
    <div className="app visita">
      <header className="app-topo">
        <div className="largura app-topo-linha">
          <Link to="/" className="marca"><img src="/logo.webp" width="110" height="60" alt="Confere-Mega, início" /></Link>
          <p className="visita-selo">Você entrou como visitante</p>
          <Link to="/entrar" className="botao contorno">Entrar</Link>
        </div>
      </header>
      <main className="largura app-corpo">
        {b === undefined ? <div className="carregando" role="status">Abrindo o bolão…</div>
          : b === 'erro' ? <Falha titulo="Não consegui abrir o bolão" texto="Confira a internet e recarregue a página." />
            : b ? <Aberto b={b} token={token} />
              : <Falha titulo="Este link não funciona mais" texto="O bolão pode ter passado dos 90 dias, ou quem organiza desligou o link. Peça um novo relatório para essa pessoa." />}
      </main>
      <Rodape curto />
    </div>
  );
}

const Falha = ({ titulo, texto }) => (
  <section className="vazio"><h1>{titulo}</h1><p>{texto}</p><div className="acoes"><Link to="/" className="botao">Conhecer o Confere-Mega</Link></div></section>
);

function Aberto({ b, token }) {
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState('');
  const l = loteria(b.loteria), r = b.resultado;
  const c = useMemo(() => r && conferirTudo(b.jogos.map((j, i) => ({ ...j, ordem: i + 1 })), r, b.loteria), [b, r]);

  async function baixar() {
    setErro(''); setIndo(true);
    try { await (await import('../relatorio.js')).baixarRelatorio({ b, r, c, link: linkDeVisita(token) }); } catch (e) { console.warn('relatório', e); setErro('Não consegui montar o PDF. Confira a internet, recarregue a página e tente de novo.'); }
    setIndo(false);
  }
  return (
    <>
      <div className="cabeca"><h1>{b.nome}</h1></div>
      <Resultado l={l} r={r} vazio={<p>{l.nome}{b.concurso ? `, concurso ${b.concurso}` : ''}. O resultado ainda não foi lançado. Quando quem organiza conferir, ele aparece aqui sozinho.</p>} />
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {c && <Placar b={b} l={l} c={c}><button type="button" className="botao" disabled={indo} onClick={baixar}><Icone nome="baixar" />{indo ? 'Montando PDF…' : 'Baixar relatório em PDF'}</button></Placar>}
      <ListaJogos b={b} l={l} r={r} c={c} />
      <p className="nota">Disponível até {new Date(b.expiraEm).toLocaleDateString('pt-BR')}. O recibo da aposta é o único comprovante: confirme prêmios na lotérica ou na CAIXA.</p>
      <section className="convite">
        <div><h2>Tem um bolão também?</h2><p>Envie o PDF ou a foto dos recibos e confira jogo por jogo, de graça.</p></div>
        <Link to="/cadastro" className="botao">Criar conta</Link>
      </section>
    </>
  );
}
