// Globo de sorteio em traço fino, desenhado para o Confere-Mega.
const R = 236;
const BOLAS = [
  ['07', -92, 104, 40], ['13', 2, 134, 44], ['22', 98, 98, 41], ['35', -44, 38, 38], ['46', 52, 30, 39], ['58', -138, 24, 35], ['04', 146, 14, 34],
  ['31', -4, -44, 33], ['60', 88, -58, 31], ['19', -88, -48, 32], ['52', 34, -122, 27], ['11', -46, -124, 25], ['28', -172, 88, 26], ['44', 176, 84, 26], ['25', -56, 180, 28], ['41', 58, 186, 27],
];
const LINHAS = [[4, 11, 19, 28, 37, 52], [7, 13, 22, 35, 46, 58], [2, 16, 25, 31, 44, 60], [8, 17, 24, 36, 41, 57]];

export default function Globo() {
  return (
    <svg className="globo" viewBox="0 0 760 760" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(410 330)">
        <circle r={R} strokeWidth="2.6" /><circle r={R + 9} />
        {[0.22, 0.52, 0.8].map((k) => <ellipse key={k} rx={R * k} ry={R} opacity=".55" />)}
        {[-0.72, -0.4, 0, 0.4, 0.72].map((k) => <ellipse key={k} cy={R * k} rx={R * Math.sqrt(1 - k * k)} ry={R * 0.09 * Math.sqrt(1 - k * k)} opacity=".55" />)}
        <path d={`M0 ${-R - 9}V${R + 9}`} opacity=".4" />
        {BOLAS.map(([n, x, y, r]) => (
          <g key={n} transform={`translate(${x} ${y})`}>
            <circle r={r} className="globo-bola" strokeWidth="2.2" /><circle r={r * 0.6} opacity=".7" />
            <path d={`M${-r * 0.72} ${-r * 0.42}A${r * 0.84} ${r * 0.84} 0 0 1 ${-r * 0.12} ${-r * 0.83}`} opacity=".8" />
            <text y={r * 0.2} textAnchor="middle" fontSize={r * 0.58} fontWeight="700" stroke="none" fill="currentColor">{n}</text>
          </g>
        ))}
        <path d="M-245 0h-46M245 0h46m0 0v-66m0 0h40" strokeWidth="4" /><circle cx="342" cy="-66" r="11" strokeWidth="2.600" /><circle cx="-296" r="13" /><circle cx="291" r="13" />
        <path d="M-296 13l-34 318M296 13l34 318M-284 13l-20 318M284 13l20 318M-372 331h744v28h-744zM-316 210h632" strokeWidth="2.200" />
        <path d="M-34 243l-22 60h112l-22-60M-70 303h140v28" />
      </g>
      <g transform="translate(26 402) rotate(-9)">
        <path className="globo-bola" d="M0 0h214v262l-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-10-9z" strokeWidth="2.200" />
        <path d="M18 26h92M18 42h60M18 60h178M18 222h178" strokeDasharray="7 5" />
        {LINHAS.map((l, i) => <text key={i} x="18" y={92 + i * 34} fontSize="17" fontWeight="650" stroke="none" fill="currentColor" textLength="176">{'ABCD'[i]} {l.map((n) => String(n).padStart(2, '0')).join(' ')}</text>)}
        <path transform="translate(0 10)" d="M88 104c14-8 34-5 33 8s-30 16-34 5 9-15 24-14" strokeWidth="2.400" />
      </g>
    </svg>
  );
}
