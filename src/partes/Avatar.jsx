const iniciais = (nome = '') => { const p = nome.trim().split(/\s+/); return ((p[0]?.[0] || '') + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase() || '?'; };

export default function Avatar({ nome, foto, tam = 32 }) {
  const estilo = { width: tam, height: tam, fontSize: tam * 0.38 };
  return foto
    ? <img className="avatar" src={foto} alt="" width={tam} height={tam} style={estilo} />
    : <span className="avatar" style={estilo} aria-hidden="true">{iniciais(nome)}</span>;
}
