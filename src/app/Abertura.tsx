// Componente de servidor. O roteiro e os vetores são constantes locais, sem dados externos.
// Desenho reduzido de public/logo.svg. Os cinco contornos compartilham o mesmo path.
const desenho = `<div class="ql-ab-arte">
  <svg class="ql-ab-letras" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10540.6 6927.6" focusable="false">
    <defs>
      <path id="ql-ab-nome" d="M634.0 -1174.0Q821.0 -1174.0 987.0 -1056.0V-1174.0H1220.0V109.0Q1220.0 254.0 1317.0 372.0Q1406.0 467.0 1573.0 467.0V700.0H1568.0Q1170.0 700.0 1025.0 329.0Q987.0 212.0 987.0 114.0V-119.0Q821.0 -4.0 657.0 -4.0H611.0Q422.0 -4.0 245.0 -150.0Q156.0 -236.0 122.0 -304.0Q50.0 -441.0 50.0 -570.0V-598.0Q50.0 -839.0 242.0 -1023.0Q418.0 -1174.0 634.0 -1174.0ZM283.0 -593.0V-583.0Q283.0 -409.0 442.0 -293.0Q532.0 -237.0 618.0 -237.0H649.0Q795.0 -237.0 910.0 -370.0Q987.0 -470.0 987.0 -588.0Q987.0 -773.0 818.0 -887.0Q726.0 -941.0 634.0 -941.0Q462.0 -941.0 339.0 -782.0Q283.0 -687.0 283.0 -593.0ZM1324.0 -1170.0H1557.0V-760.0Q1559.0 -380.0 1767.0 -261.0Q1834.0 -233.0 1892.0 -233.0H1908.0Q2031.0 -233.0 2146.0 -338.0Q2223.0 -424.0 2246.0 -538.0Q2264.0 -603.0 2264.0 -778.0V-1170.0H2496.0V-794.0Q2496.0 -500.0 2443.0 -381.0Q2411.0 -299.0 2353.0 -220.0Q2243.0 -76.0 2038.0 -18.0Q1977.0 0.0 1920.0 0.0H1880.0Q1712.0 0.0 1560.0 -120.0Q1324.0 -327.0 1324.0 -773.0ZM3185.0 -1170.0Q3443.0 -1170.0 3630.0 -963.0Q3768.0 -789.0 3768.0 -586.0Q3766.0 -520.0 3756.0 -469.0H2852.0Q2895.0 -340.0 3024.0 -271.0Q3100.0 -233.0 3182.0 -233.0Q3320.0 -233.0 3431.0 -335.0L3594.0 -172.0V-169.0Q3417.0 0.0 3185.0 0.0H3180.0Q2919.0 0.0 2734.0 -207.0Q2596.0 -380.0 2596.0 -584.0Q2596.0 -844.0 2803.0 -1032.0Q2971.0 -1170.0 3185.0 -1170.0ZM2852.0 -701.0H3512.0Q3473.0 -818.0 3354.0 -893.0Q3265.0 -937.0 3180.0 -937.0Q2994.0 -937.0 2875.0 -758.0ZM4253.0 -1170.0H4929.0V-937.0H4253.0Q4158.0 -937.0 4135.0 -906.0Q4102.0 -859.0 4102.0 -814.0Q4102.0 -736.0 4174.0 -709.0L4217.0 -701.0H4530.0Q4814.0 -701.0 4901.0 -484.0Q4924.0 -415.0 4924.0 -348.0Q4924.0 -132.0 4732.0 -36.0Q4654.0 0.0 4586.0 0.0H3874.0V-233.0H4573.0Q4654.0 -233.0 4683.0 -302.0L4691.0 -351.0Q4691.0 -469.0 4548.0 -469.0H4210.0Q4077.0 -469.0 3964.0 -571.0Q3869.0 -671.0 3869.0 -817.0Q3869.0 -949.0 3961.0 -1062.0Q4052.0 -1170.0 4253.0 -1170.0ZM5220.0 -1761.0H5453.0V-1170.0H5653.0V-937.0H5453.0V0.0H5220.0V-937.0H5019.0V-1170.0H5220.0ZM6341.0 -1756.0H6574.0V0.0H6341.0ZM7265.0 -1170.0Q7495.0 -1170.0 7675.0 -998.0Q7846.0 -817.0 7846.0 -584.0Q7846.0 -340.0 7657.0 -154.0Q7483.0 0.0 7263.0 0.0H7258.0Q6997.0 0.0 6812.0 -207.0Q6674.0 -380.0 6674.0 -584.0Q6674.0 -761.0 6779.0 -919.0Q6967.0 -1170.0 7265.0 -1170.0ZM6910.0 -604.0V-589.0L6907.0 -586.0L6910.0 -584.0V-568.0Q6910.0 -426.0 7045.0 -305.0Q7148.0 -233.0 7260.0 -233.0Q7433.0 -233.0 7547.0 -381.0Q7614.0 -480.0 7614.0 -584.0Q7614.0 -766.0 7445.0 -886.0Q7353.0 -937.0 7255.0 -937.0Q7080.0 -937.0 6963.0 -773.0Q6910.0 -683.0 6910.0 -604.0ZM8530.0 -1172.0Q8720.0 -1172.0 8880.0 -1057.0H8883.0V-1172.0H9116.0V82.0Q9116.0 417.0 8878.0 602.0Q8727.0 702.0 8530.0 702.0V469.0Q8769.0 469.0 8852.0 262.0Q8883.0 173.0 8883.0 85.0V-117.0H8880.0Q8722.0 -2.0 8532.0 -2.0H8525.0Q8239.0 -2.0 8046.0 -255.0Q7946.0 -414.0 7946.0 -565.0V-609.0Q7946.0 -808.0 8102.0 -988.0Q8284.0 -1172.0 8530.0 -1172.0ZM8179.0 -601.0V-573.0Q8179.0 -426.0 8315.0 -309.0Q8413.0 -235.0 8530.0 -235.0Q8738.0 -235.0 8852.0 -442.0Q8883.0 -527.0 8883.0 -588.0Q8883.0 -739.0 8758.0 -855.0Q8655.0 -939.0 8530.0 -939.0Q8336.0 -939.0 8220.0 -755.0Q8179.0 -670.0 8179.0 -601.0Z" stroke="#0B0812" stroke-width="327.7" stroke-linejoin="round" paint-order="stroke"/>
      <filter id="ql-ab-luz" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="71.7" result="borrado"/>
        <feComponentTransfer in="borrado" result="fraco"><feFuncA type="linear" slope="0.55"/></feComponentTransfer>
        <feMerge><feMergeNode in="fraco"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <g transform="translate(625.8 2682.6)" filter="url(#ql-ab-luz)">
      <g data-cor="4"><use href="#ql-ab-nome" y="2867.2" fill="#46EE7E"/></g>
      <g data-cor="3"><use href="#ql-ab-nome" y="2150.4" fill="#2FE3EE"/></g>
      <g data-cor="2"><use href="#ql-ab-nome" y="1433.6" fill="#FF5CC0"/></g>
      <g data-cor="1"><use href="#ql-ab-nome" y="716.8" fill="#FF4D3D"/></g>
      <use href="#ql-ab-nome" fill="#F4EBD0"/>
    </g>
  </svg>
  <div class="ql-ab-astro">
    <span class="ql-ab-cauda"></span>
    <svg class="ql-ab-estrela" xmlns="http://www.w3.org/2000/svg" viewBox="8337.8 -2170.6 901.1 901.1" focusable="false">
      <path d="M8788.3 -2170.6Q8846.9 -1778.6 9238.9 -1720Q8846.9 -1661.5 8788.3 -1269.5Q8729.7 -1661.5 8337.8 -1720Q8729.7 -1778.6 8788.3 -2170.6Z" fill="#FFCB2E"/>
    </svg>
    <span class="ql-ab-brilho"></span>
  </div>
</div>
<div class="ql-ab-tubo"></div>
<div class="ql-ab-fita"></div>`;

// O script curto roda na leitura do HTML inicial, sem esperar o carregamento dos dados.
// A página continua acessível caso o navegador bloqueie scripts ou o armazenamento.
const iniciar = `(() => {
  // A primeira página da aba pode ser o login, um link direto ou o cadastro.
  // Marcar também essas entradas evita uma abertura tardia depois de "Agora não".
  const chave = 'questlog:aba-iniciada:v1';
  try {
    if (sessionStorage.getItem(chave)) return;
    sessionStorage.setItem(chave, '1');
  } catch { return; }

  if (!['/', '/inicio', '/inicio/'].includes(location.pathname) || location.hash || location.search) return;
  const navegacao = performance.getEntriesByType('navigation')[0];
  if (navegacao && navegacao.type !== 'navigate') return;
  const palco = document.getElementById('ql-abertura');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  if (!palco || !palco.animate || document.hidden || reduzir.matches) return;
  if (document.activeElement && document.activeElement !== document.body) return;

  const efeitos = [];
  const eventos = new AbortController();
  let limite;
  function encerrar() {
    clearTimeout(limite);
    eventos.abort();
    for (const efeito of efeitos) efeito.cancel();
    efeitos.length = 0;
  }

  try {
    const selecionar = (seletor) => palco.querySelector(seletor);
    const arte = selecionar('.ql-ab-arte');
    const largura = Math.min(innerWidth * (innerHeight >= innerWidth ? .853 : .456), innerHeight * .85);
    const retrato = innerHeight >= innerWidth;
    const duracao = 1920;
    const limitar = (n) => Math.max(0, Math.min(1, n));
    function curva(a, b, t) {
      const x = limitar((t - a) / (b - a));
      return x*x*(3 - 2*x);
    }
    const pulso = (t, c, r) => Math.exp(-(((t - c) / r) ** 2));
    function animar(alvo, quadros, ms = duracao) {
      const efeito = alvo.animate(quadros, { duration: ms, easing: 'linear' });
      efeitos.push(efeito);
      return efeito;
    }
    // A amostragem guarda a aceleração da prévia. O navegador interpola entre estes pontos.
    function pontos(fim, n, calcular) {
      return Array.from({ length: n + 1 }, (_, i) => calcular(fim * i / n));
    }

    const opcoes = { signal: eventos.signal, capture: true };
    for (const nome of ['pagehide', 'popstate', 'keydown', 'wheel', 'focusin']) {
      window.addEventListener(nome, encerrar, opcoes);
    }
    matchMedia('(orientation: portrait)').addEventListener('change', encerrar, opcoes);
    // O Next atualiza o histórico na hidratação, mesmo sem sair da página.
    const entrada = location.href;
    window.navigation?.addEventListener('navigate', (evento) => {
      if (evento.destination.url !== entrada) encerrar();
    }, opcoes);
    palco.addEventListener('click', encerrar, opcoes);
    document.addEventListener('visibilitychange', encerrar, opcoes);
    reduzir.addEventListener('change', encerrar, opcoes);
    limite = setTimeout(encerrar, duracao + 230);

    animar(arte, pontos(1.17, 35, t => {
      const x = limitar((t - .045) / .885);
      const y = (innerHeight * .504 + largura * .248) * (1 - x)**3 * (1 + 1.42*x)
        - largura * .012 * pulso(t, .833, .154);
      return { transform: 'translateY(' + y + 'px)' };
    }), 1170);

    for (const faixa of palco.querySelectorAll('[data-cor]')) {
      const i = Number(faixa.dataset.cor);
      animar(faixa, pontos(1.32, 28, t => {
        const distancia = (1 - curva(.237 + i*.056, .871 + i*.051, t)) * (.335 + .009*i);
        const y = 716.8*i * (distancia - .028 * pulso(t, .88 + i*.045, .118));
        return { transform: 'translateY(' + y + 'px)' };
      }), 1320);
    }

    const tubo = 'blur(1.45px) brightness(1.44) drop-shadow(1.8px 0 1px #ff40729c) drop-shadow(-1.8px 0 1px #54ceffa0) drop-shadow(0 0 10px #997cff70)';
    animar(selecionar('.ql-ab-letras'), [
      { filter: tubo }, { filter: tubo, offset: .51 }, { filter: 'none' }
    ], 1560);
    animar(selecionar('.ql-ab-tubo'), [{opacity:1}, {opacity:1, offset:.55}, {opacity:0}], 1560);
    animar(selecionar('.ql-ab-fita'), [
      {opacity:0,transform:'translateY(2180%)'}, {opacity:.71,offset:.19},
      {opacity:.2,offset:.54}, {opacity:0,transform:'translateY(-100%)'}
    ], 740);

    function voo(t) {
      const f = limitar((t - .941) / .483);
      const q = f * (.55 + .45*f);
      const dx = largura * (retrato ? .365 : .37);
      const dy = largura * (retrato ? .382 : .326);
      return { x: dx * (q + .17*q*(1-q) - 1), y: dy * (q - .36*q*(1-q) - 1), q };
    }
    const seguir = (seletor, quadro) => animar(selecionar(seletor),
      pontos(duracao / 1000, 96, t => quadro(t, voo(t))));
    seguir('.ql-ab-astro', (t, p) => ({
      transform: 'translate(' + p.x + 'px,' + p.y + 'px)', opacity: curva(.942, 1.065, t)
    }));
    seguir('.ql-ab-cauda', (t, p) => {
      const anterior = voo(t - .122);
      const dx = p.x - anterior.x, dy = p.y - anterior.y;
      const angulo = Math.atan2(dy, dx);
      const tamanho = Math.hypot(dx, dy) / (largura * .171);
      return { transform: 'rotate(' + angulo + 'rad) scaleX(' + tamanho + ')',
        opacity: curva(.94, 1.06, t) * (1 - curva(1.415, 1.544, t)) };
    });
    seguir('.ql-ab-estrela', (t, p) => {
      const toque = curva(1.368, 1.496, t);
      const k = .16 + .19*p.q + .65*toque + .09*pulso(t, 1.477, .072);
      return { transform: 'scale(' + k + ') rotate(' + (-21*(1-toque)) + 'deg)' };
    });
    seguir('.ql-ab-brilho', t => ({
      opacity: Math.max(.82 * (1 - curva(1.41,1.51,t)), pulso(t, 1.477, .079)),
      transform: 'scale(' + (.38 + .62*curva(1.38,1.477,t)) + ')'
    }));

    // Só cobre o conteúdo depois de toda a preparação. A animação não altera o DOM do React.
    const capa = animar(palco, [
      { visibility: 'visible', opacity: 1 },
      { visibility: 'visible', opacity: 1, offset: 1786 / duracao },
      { visibility: 'visible', opacity: 0 }
    ]);
    capa.onfinish = encerrar;
  } catch {
    encerrar();
  }
})();`;

export function Abertura() {
  return (
    <>
      <div
        id="ql-abertura"
        aria-hidden="true"
        style={{ visibility: "hidden", opacity: 0, position: "fixed" }}
        dangerouslySetInnerHTML={{ __html: desenho }}
      />
      <script id="ql-tocar-abertura" dangerouslySetInnerHTML={{ __html: iniciar }} />
    </>
  );
}
