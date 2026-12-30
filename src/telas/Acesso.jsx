import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cadastrar, entrar, entrarComGoogle, esqueciSenha, explicar } from '../dados/firebase.js';
import Icone, { Google } from '../partes/Icone.jsx';
import Globo from '../partes/Globo.jsx';
import Rodape from '../partes/Rodape.jsx';
import { CaixasAceite, FALTA_ACEITE } from '../partes/Aceite.jsx';
import { abrirCookies } from '../dados/cookies.js';

export default function Acesso({ modo }) {
  const novo = modo === 'cadastro';
  const [v, setV] = useState({ nome: '', email: '', senha: '' });
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState('');
  const [indo, setIndo] = useState('');
  const [ver, setVer] = useState(false);
  const [aceite, setAceite] = useState({ idade: false, termos: false });
  const aceitou = aceite.idade && aceite.termos;
  const campo = (k) => ({ name: k, value: v[k], onChange: (e) => setV({ ...v, [k]: e.target.value }) });

  async function tentar(qual, f) {
    setErro(''); setRecado(''); setIndo(qual);
    try { await f(); } catch (e) { setErro(explicar(e)); } finally { setIndo(''); }
  }
  // O aviso de cookies volta a cada login, com a escolha atual.
  const entrou = (f) => async () => { await f(); abrirCookies(); };
  function google() {
    if (novo && !aceitou) { setErro(FALTA_ACEITE); return; }
    tentar('google', entrou(() => entrarComGoogle(novo && aceitou)));
  }
  function enviar(e) {
    e.preventDefault();
    const email = v.email.trim(), nome = v.nome.trim().replace(/\s+/g, ' ');
    if (novo && nome.split(' ').length < 2) { setErro('Digite seu nome completo, com sobrenome.'); return; }
    if (novo && v.senha.length < 8) { setErro('Use uma senha com pelo menos 8 caracteres.'); return; }
    if (novo && !aceitou) { setErro(FALTA_ACEITE); return; }
    tentar('email', entrou(() => (novo ? cadastrar({ nome, email, senha: v.senha }) : entrar({ email, senha: v.senha }))));
  }
  function recuperar() {
    const email = v.email.trim();
    if (!email) { setErro('Digite seu e-mail no campo acima e toque de novo em "Esqueci a senha".'); return; }
    tentar('senha', async () => {
      await esqueciSenha(email);
      setRecado('Se houver uma conta com este e-mail, você vai receber um link para criar outra senha. Olhe também o spam.');
    });
  }

  return (
    <div className="acesso">
      <aside className="acesso-lado">
        <Link to="/" className="acesso-marca"><img src="/logo.webp" width="260" height="142" alt="Confere-Mega, voltar ao início" /></Link>
        <p className="acesso-frase">Seus bolões conferidos, jogo por jogo</p>
        <Globo />
      </aside>
      <main className="acesso-miolo">
        <section className="folha">
          <h1>{novo ? 'Criar conta' : 'Entrar no sistema'}</h1>
          <form onSubmit={enviar}>
            {novo && (
              <label className="campo"><span>Nome completo</span><input {...campo('nome')} required autoComplete="name" maxLength={120} /></label>
            )}
            <label className="campo"><span>E-mail</span><input {...campo('email')} type="email" required autoComplete="email" inputMode="email" /></label>
            <label className="campo">
              <span>Senha{novo ? ' (mínimo de 8 caracteres)' : ''}</span>
              <span className="com-botao">
                <input {...campo('senha')} type={ver ? 'text' : 'password'} required autoComplete={novo ? 'new-password' : 'current-password'} />
                <button type="button" className="botao-texto" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? 'Ocultar' : 'Mostrar'}</button>
              </span>
            </label>
            {novo && <CaixasAceite valor={aceite} aoMudar={(x) => { setAceite(x); setErro(''); }} />}
            {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
            {recado && <p className="aviso bom" role="status"><Icone nome="certo" />{recado}</p>}
            <button type="submit" className="botao" disabled={!!indo}>{indo === 'email' ? 'Um momento…' : novo ? 'Criar conta' : 'Entrar'}</button>
          </form>
          <p className="ou"><span>ou</span></p>
          <button type="button" className="botao google" disabled={!!indo} onClick={google}>
            <Google />{indo === 'google' ? 'Aguardando o Google…' : 'Continuar com o Google'}
          </button>
          {novo ? (
            <p className="troca">Já tem conta? <Link to="/entrar">Entrar</Link></p>
          ) : (
            <>
              <button type="button" className="botao-texto centro" onClick={recuperar} disabled={!!indo}>Esqueci a senha</button>
              <p className="troca">Primeira vez aqui? <Link to="/cadastro">Criar conta</Link></p>
            </>
          )}
        </section>
        <Rodape curto />
      </main>
    </div>
  );
}
