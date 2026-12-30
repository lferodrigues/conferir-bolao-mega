import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aceitar, explicar, sair } from '../dados/firebase.js';
import { VERSAO_TEXTO } from '../comum/privacidade.js';
import Icone from './Icone.jsx';
import OQueUsamos from './OQueUsamos.jsx';

export const FALTA_ACEITE = 'Para continuar, marque as duas caixas: idade e aceite dos Termos.';

/** As duas caixas do cadastro. Começam desmarcadas, para o aceite ser um ato da pessoa. */
export function CaixasAceite({ valor, aoMudar }) {
  const fora = { target: '_blank', rel: 'noopener' }; // não perde o que já foi digitado
  return (
    <div className="aceite">
      <label className="marcar">
        <input type="checkbox" name="idade" checked={valor.idade} onChange={(e) => aoMudar({ ...valor, idade: e.target.checked })} />
        <span>Tenho 18 anos ou mais.</span>
      </label>
      <label className="marcar">
        <input type="checkbox" name="termos" checked={valor.termos} onChange={(e) => aoMudar({ ...valor, termos: e.target.checked })} />
        <span>Li a <a href="/privacidade" {...fora}>Política de Privacidade</a> e aceito os <a href="/termos" {...fora}>Termos de Uso</a>.</span>
      </label>
      <details>
        <summary>Ver quais dados o site usa</summary>
        <OQueUsamos curto />
      </details>
    </div>
  );
}

/** Para quem entrou pelo Google sem passar pelo cadastro, contas antigas e mudança de versão. */
export function PedirAceite({ aoAceitar }) {
  const ir = useNavigate();
  const [valor, setValor] = useState({ idade: false, termos: false });
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    if (!valor.idade || !valor.termos) { setErro(FALTA_ACEITE); return; }
    setErro(''); setIndo(true);
    try { await aceitar(); aoAceitar(); } catch (x) { setErro(explicar(x)); }
    setIndo(false);
  }
  return (
    <form className="folha pedir-aceite" onSubmit={enviar}>
      <h1>Antes de continuar</h1>
      <p>Esta é a versão de {VERSAO_TEXTO} dos nossos termos. Leia, marque as duas caixas e siga para os seus jogos.</p>
      <CaixasAceite valor={valor} aoMudar={setValor} />
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      <button type="submit" className="botao" disabled={indo}>{indo ? 'Salvando…' : 'Aceitar e continuar'}</button>
      <div className="acoes centro">
        <button type="button" className="botao-texto" onClick={async () => { await sair(); ir('/'); }}>Sair sem aceitar</button>
        <button type="button" className="botao-texto perigo" onClick={() => ir('/meus-dados')}>Ver ou excluir meus dados</button>
      </div>
    </form>
  );
}
