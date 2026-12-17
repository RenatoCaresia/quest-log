// Avanços da Adventor Bold em milésimos de em, de espaço a ~ (U+0020 a U+007E).
// A rota não tem Canvas para medir a fonte. Acentos usam a largura da letra de base.
const AVANCOS = [
  280, 280, 360, 560, 560, 860, 680, 220, 424, 424, 492, 720, 280, 420, 280, 570,
  560, 560, 560, 560, 560, 560, 560, 560, 560, 560, 280, 280, 735, 720, 735, 560,
  740, 740, 580, 780, 700, 520, 480, 840, 680, 280, 480, 620, 440, 900, 740, 840,
  560, 840, 580, 520, 420, 640, 700, 900, 680, 620, 500, 404, 570, 404, 600, 500,
  420, 660, 660, 640, 660, 640, 280, 660, 600, 240, 260, 580, 240, 940, 600, 640,
  660, 660, 320, 440, 300, 600, 560, 800, 560, 580, 460, 424, 288, 424, 600,
];

function largura(texto: string) {
  let total = 0;
  for (const letra of texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) {
    total += AVANCOS[letra.charCodeAt(0) - 32] ?? (letra === "“" || letra === "”" ? 440 : 1000);
  }
  return total / 1000;
}

function quebrar(texto: string, limite: number) {
  const linhas: string[] = [];
  let linha = "";
  for (const palavra of texto.split(" ")) {
    const candidata = linha ? linha + " " + palavra : palavra;
    if (largura(candidata) <= limite) {
      linha = candidata;
      continue;
    }
    if (linha) linhas.push(linha);
    linha = "";
    for (const letra of palavra) {
      if (largura(linha + letra) > limite) {
        linhas.push(linha);
        linha = "";
      }
      linha += letra;
    }
  }
  if (linha) linhas.push(linha);
  return linhas;
}

function equilibrar(texto: string, linhas: string[], limite: number) {
  if (linhas.length !== 2) return linhas;
  let melhor = linhas;
  let diferenca = Infinity;
  for (const divisao of texto.matchAll(/ /g)) {
    const a = texto.slice(0, divisao.index);
    const b = texto.slice(divisao.index + 1);
    const x = largura(a);
    const y = largura(b);
    if (Math.max(x, y) <= limite && Math.abs(x - y) < diferenca) {
      melhor = [a, b];
      diferenca = Math.abs(x - y);
    }
  }
  return melhor;
}

export function ajustarTexto(texto: string, larguraMaxima: number, inicial: number, minimo: number, maxLinhas: number) {
  const limpo = texto.trim().replace(/\s+/g, " ");
  for (let tamanho = inicial; tamanho >= minimo; tamanho -= 2) {
    const limite = larguraMaxima / tamanho;
    const linhas = quebrar(limpo, limite);
    if (linhas.length <= maxLinhas) return { cortado: false, tamanho, linhas: equilibrar(limpo, linhas, limite) };
  }
  const linhas = quebrar(limpo, larguraMaxima / minimo).slice(0, maxLinhas);
  const fim = Array.from(linhas[maxLinhas - 1]);
  while (fim.length && largura(fim.join("") + "…") > larguraMaxima / minimo) fim.pop();
  linhas[maxLinhas - 1] = fim.join("") + "…";
  return { cortado: true, tamanho: minimo, linhas };
}
