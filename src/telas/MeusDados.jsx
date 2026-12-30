import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apagarConta, apagarMeusJogos, explicar, juntarMeusDados, usaSenha } from '../dados/firebase.js';
import { abrirCookies, useCookies } from '../dados/cookies.js';
import { CONTATO } from '../comum/privacidade.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Modal from '../partes/Modal.jsx';
import Avatar from '../partes/Avatar.jsx';
import { tamanho } from '../partes/Arquivos.jsx';
import OQueUsamos from '../partes/OQueUsamos.jsx';

const dia = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' }) : '');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export default function MeusDados() {
  const { boloes, perfil, abrirPerfil } = useSistema();
  const { escolha } = useCookies();
  const ir = useNavigate();
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState('');
  const [janela, setJanela] = useState(''); // jogos | conta
  const [senha, setSenha] = useState('');
  const [indo, setIndo] = useState(false);

  useEffect(() => {
    let vale = true;
    juntarMeusDados().then((x) => vale && setD(x)).catch((e) => vale && setErro(explicar(e)));
    return () => { vale = false; };
  }, [boloes, perfil]);

  async function tentar(f) {
    setErro(''); setRecado(''); setIndo(true);
    try { await f(); } catch (e) { setErro(/invalid-credential|wrong-password/.test(e.code) ? 'A senha não confere. Nada foi excluído.' : explicar(e)); } finally { setIndo(false); }
  }
  async function baixar() {
    await tentar(async () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(await juntarMeusDados(), null, 2)], { type: 'application/json' }));
      a.download = 'meus-dados-confere-mega.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setRecado('Cópia baixada: meus-dados-confere-mega.json.');
    });
  }
  const fechar = () => { setJanela(''); setSenha(''); setErro(''); };
  const arquivos = d?.boloes.flatMap((b) => b.arquivos) || [];
  const jogos = d?.boloes.reduce((n, b) => n + b.jogos.length, 0) || 0;

  return (
    <>
      <div className="cabeca"><h1>Meus dados</h1></div>
      {erro && !janela && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {recado && <p className="aviso bom" role="status"><Icone nome="certo" />{recado}</p>}

      <section className="painel-dados">
        <h2>O que está guardado sobre você</h2>
        {d ? (
          <dl className="ficha">
            <div><dt>Foto</dt><dd>{d.conta.foto ? <Avatar nome={d.conta.nome} foto={d.conta.foto} tam={40} /> : 'Nenhuma'}</dd></div>
            <div><dt>Nome</dt><dd>{d.conta.nome}</dd></div>
            <div><dt>E-mail</dt><dd>{d.conta.email}</dd></div>
            <div><dt>Seu @</dt><dd>{d.conta.arroba ? `@${d.conta.arroba}` : 'Ainda não criado'}</dd></div>
            <div><dt>Você entra com</dt><dd>{d.conta.entraCom.join(' e ')}</dd></div>
            {d.conta.fotoDoGoogle && <div><dt>Foto da conta Google</dt><dd>O Google envia o endereço da sua foto no login. O site não mostra essa foto.</dd></div>}
            <div><dt>Conta criada em</dt><dd>{dia(d.conta.criadaEm)}</dd></div>
            <div><dt>Aceite dos Termos</dt><dd>{d.aceite ? dia(d.aceite.em) : 'Não registrado'}</dd></div>
            <div><dt>Jogos salvos</dt><dd>{jogos ? `${plural(jogos, 'jogo', 'jogos')} em ${plural(d.boloes.length, 'bolão', 'bolões')}` : 'Nenhum'}</dd></div>
            <div><dt>Recibos guardados</dt><dd>{arquivos.length ? `${plural(arquivos.length, 'arquivo', 'arquivos')}, ${tamanho(arquivos.reduce((n, a) => n + a.bytes, 0))}. Baixe cada um na página do bolão.` : 'Nenhum'}</dd></div>
            <div><dt>Bolões recebidos</dt><dd>{d.boloesRecebidos.length || 'Nenhum'}</dd></div>
            <div><dt>Cookies</dt><dd>{escolha?.estatisticas ? 'Estatísticas permitidas' : 'Só os necessários'}</dd></div>
          </dl>
        ) : !erro && <p role="status">Buscando…</p>}
        <div className="acoes">
          <button type="button" className="botao" disabled={indo} onClick={baixar}><Icone nome="baixar" />Baixar meus dados</button>
          {abrirPerfil && <button type="button" className="botao claro" onClick={abrirPerfil}><Icone nome="editar" />Editar nome, @ ou foto</button>}
          <button type="button" className="botao claro" onClick={abrirCookies}>Mudar cookies</button>
        </div>
      </section>

      <section className="painel-dados">
        <h2>Excluir</h2>
        <div className="excluir">
          <div><h3>Só os jogos</h3><p>Apaga os bolões que você enviou e os recibos deles, também para quem os recebeu. Sua conta continua.</p></div>
          <button type="button" className="botao claro perigoso" disabled={!d?.boloes.length} onClick={() => { setRecado(''); setJanela('jogos'); }}>Excluir meus jogos</button>
        </div>
        <div className="excluir">
          <div><h3>Conta e todos os dados pessoais</h3><p>Apaga nome, foto, e-mail, @, senha, jogos, recibos, compartilhamentos e o registro do aceite.</p></div>
          <button type="button" className="botao perigo" onClick={() => { setRecado(''); setJanela('conta'); }}>Excluir minha conta</button>
        </div>
        <p className="dica">O site apaga na hora. O Google pode levar até 180 dias para tirar os dados de login das cópias de segurança. Jogos que você adicionou em bolões de outras pessoas continuam com elas.</p>
      </section>

      <section className="painel-dados">
        <h2>O que o site usa e por quê</h2>
        <OQueUsamos />
        <p className="dica">Outra dúvida ou pedido sobre os seus dados? Escreva para <a href={`mailto:${CONTATO}`}>{CONTATO}</a>. Leia também a <Link to="/privacidade">Política de Privacidade</Link>.</p>
      </section>

      {janela === 'jogos' && (
        <Modal titulo="Excluir seus jogos?" aoFechar={fechar}>
          <p>{plural(jogos, 'jogo sai', 'jogos saem')} do sistema agora, também para quem recebeu. Não dá para desfazer.</p>
          {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
          <div className="acoes">
            <button type="button" className="botao claro" onClick={fechar}>Manter jogos</button>
            <button type="button" className="botao perigo" disabled={indo} onClick={() => tentar(async () => { await apagarMeusJogos(); setJanela(''); setRecado('Seus jogos foram excluídos.'); })}>{indo ? 'Excluindo…' : 'Excluir jogos'}</button>
          </div>
        </Modal>
      )}
      {janela === 'conta' && (
        <Modal titulo="Excluir sua conta?" aoFechar={fechar}>
          <form className="formulario" onSubmit={(e) => { e.preventDefault(); tentar(async () => { await apagarConta(senha); ir('/', { replace: true }); }); }}>
            <p>Sua conta, o seu @ e todos os seus jogos são apagados. Não dá para desfazer. Se quiser, baixe antes uma cópia dos seus dados.</p>
            {usaSenha()
              ? <label className="campo"><span>Digite sua senha para confirmar</span><input type="password" name="senha" value={senha} onChange={(e) => setSenha(e.target.value)} required autoComplete="current-password" /></label>
              : <p>Para confirmar que é você, o Google vai pedir que escolha a sua conta.</p>}
            {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
            <div className="acoes">
              <button type="button" className="botao claro" onClick={fechar}>Manter conta</button>
              <button type="submit" className="botao perigo" disabled={indo}>{indo ? 'Excluindo…' : 'Excluir conta e dados'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
