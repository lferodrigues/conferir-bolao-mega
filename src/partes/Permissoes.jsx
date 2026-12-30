import Icone from './Icone.jsx';

const OPCOES = [['adicionar', 'Adicionar jogos'], ['editar', 'Editar jogos e resultado'], ['remover', 'Remover jogos'], ['baixar', 'Baixar recibos']];

/** "adicionar e editar jogos", para frases. */
export const emPalavras = (pode) => {
  const l = ['adicionar', 'editar', 'remover'].filter((k) => pode[k]);
  const jogos = l.length ? `${new Intl.ListFormat('pt-BR').format(l)} jogos` : 'apenas visualizar';
  return pode.baixar ? `${jogos} e baixar os recibos` : jogos;
};

export default function Permissoes({ valor, aoMudar, quem, disabled }) {
  const nada = !valor.adicionar && !valor.editar && !valor.remover && !valor.baixar;
  return (
    <div className="permissoes" role="group" aria-label={`O que ${quem} pode fazer`}>
      <button type="button" disabled={disabled} aria-pressed={nada} onClick={() => !nada && aoMudar({ adicionar: false, editar: false, remover: false, baixar: false })}>{nada && <Icone nome="certo" tam={16} />}Apenas visualizar</button>
      {OPCOES.map(([k, t]) => (
        <button type="button" key={k} disabled={disabled} aria-pressed={valor[k]} onClick={() => aoMudar({ ...valor, [k]: !valor[k] })}>{valor[k] && <Icone nome="certo" tam={16} />}{t}</button>
      ))}
    </div>
  );
}
