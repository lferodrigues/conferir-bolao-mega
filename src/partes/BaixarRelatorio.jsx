import { useState } from 'react';
import { desligarVisita, explicar, ligarVisita, linkDeVisita } from '../dados/firebase.js';
import { conferirTudo } from '../comum/conferencia.js';
import Icone from './Icone.jsx';
import Modal from './Modal.jsx';

/** O dono escolhe se o PDF leva o botão que abre o bolão sem login. aoBaixar(link) monta o arquivo. */
export default function BaixarRelatorio({ b, podeBaixar = false, aoBaixar, aoFechar }) {
  const [botao, setBotao] = useState(true);
  const [indo, setIndo] = useState('');
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState('');
  const ate = new Date(b.expiraEm).toLocaleDateString('pt-BR');

  async function tentar(qual, f) {
    setErro(''); setRecado(''); setIndo(qual);
    try { await f(); } catch (e) { console.warn('relatório', e); setErro(e.code ? `${explicar(e)}${qual === 'baixar' && botao ? ' Para baixar sem o botão, desmarque a opção.' : ''}` : 'Não consegui montar o PDF. Confira a internet, recarregue a página e tente de novo.'); } finally { setIndo(''); }
  }

  return (
    <Modal titulo={podeBaixar ? 'Baixar relatório em PDF' : 'Link de visitante'} aoFechar={aoFechar} classe="estreito">
      {podeBaixar && <p>O relatório traz os números sorteados, todos os jogos de “{b.nome}” e os acertos de cada um.</p>}
      {podeBaixar && <label className="marcar guardar">
        <input type="checkbox" checked={botao} onChange={(e) => setBotao(e.target.checked)} />
        <span>Colocar um botão para abrir o bolão pela internet<small>Quem tiver o PDF ou o link entra como visitante, sem login: vê os jogos, os nomes e o resultado, e não muda nada. Os recibos não aparecem. Funciona até {ate}.</small></span>
      </label>}
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {recado && <p className="aviso bom" role="status"><Icone nome="certo" />{recado}</p>}
      {podeBaixar && <button type="button" className="botao" disabled={!!indo} onClick={() => tentar('baixar', async () => { await aoBaixar(botao ? linkDeVisita(b.visita || await ligarVisita(b)) : ''); aoFechar(); })}>
        <Icone nome="baixar" />{indo === 'baixar' ? 'Montando PDF…' : 'Baixar PDF'}
      </button>}
      {b.visita && (
        <div className="link-visita">
          <h3>O link de visitante está ligado</h3>
          <p className="dica">Ele funciona até {ate}. Se desligar, o botão dos PDFs já enviados para de funcionar.</p>
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => tentar('copiar', async () => { await navigator.clipboard.writeText(linkDeVisita(b.visita)); setRecado('Link copiado.'); })}>Copiar link</button>
            <button type="button" className="botao claro perigoso" disabled={!!indo} onClick={() => tentar('desligar', async () => { await desligarVisita(b); setBotao(false); setRecado('Link desligado. Ninguém mais entra como visitante.'); })}>Desligar link</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Botão que serve na lista e dentro do bolão. Só o dono liga o link; quem recebeu usa o que já estiver ligado. */
export function BotaoRelatorio({ b, r, classe = 'botao', aoErro }) {
  const [aberto, setAberto] = useState(false);
  const [indo, setIndo] = useState(false);
  const montar = async (link) => {
    const c = conferirTudo(b.jogos.map((j, i) => ({ ...j, ordem: i + 1 })), r, b.loteria);
    await (await import('../relatorio.js')).baixarRelatorio({ b, r, c, link });
  };
  async function tocar() {
    if (!b.dono) { setAberto(true); return; }
    aoErro(''); setIndo(true);
    try { await montar(b.visita ? linkDeVisita(b.visita) : ''); } catch (e) { console.warn('relatório', e); aoErro('Não consegui montar o PDF. Confira a internet, recarregue a página e tente de novo.'); }
    setIndo(false);
  }
  return (
    <>
      <button type="button" className={classe} onClick={tocar} disabled={indo}><Icone nome="baixar" />{indo ? 'Montando PDF…' : 'Baixar relatório em PDF'}</button>
      {aberto && <BaixarRelatorio b={b} podeBaixar aoBaixar={montar} aoFechar={() => setAberto(false)} />}
    </>
  );
}
