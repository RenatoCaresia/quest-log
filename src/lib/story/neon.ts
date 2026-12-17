// O PNG precisa levar o brilho mesmo nos aparelhos que não têm filtros CSS.
// Apenas formas e cores fixas entram nestes SVGs. Cada imagem tem margem para o halo.
const FAIXAS = ["#ff4d3d", "#ff5cc0", "#2fe3ee", "#46ee7e"];
const ESTRELA = "M13 1l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L13 19.1 5.6 23.3l1.8-8.2L1.2 9.5l8.3-.9z";

function svg(largura: number, altura: number, formas: string): string {
  const arte = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">${formas}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(arte).toString("base64")}`;
}

function brilho(forma: string, intensidades: number[][]) {
  // O desvio do filtro SVG corresponde à metade do shadowBlur do protótipo.
  return intensidades.map(([raio, opacidade], i) =>
    `<filter id="l${i}" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="${raio / 2}" />
    </filter><g opacity="${opacidade}" filter="url(#l${i})">${forma}</g>`
  ).join("");
}

export function faixasNeon(largura: number) {
  // O contorno de baixo da capa, repetido a cada 20 px. O brilho fica por trás das quatro faixas.
  const trecho = `a28 28 0 0 0 28 28h${largura - 56}a28 28 0 0 0 28 -28`;
  const cores = FAIXAS.map((cor, i) =>
    `<path fill="${cor}" d="M90 ${90 - 28 + i * 20}${trecho}v20a28 28 0 0 1 -28 28h-${largura - 56}a28 28 0 0 1 -28 -28Z"/>`
  ).join("");
  return svg(largura + 180, 260, brilho(cores, [[50, 0.54], [19, 0.68], [7, 0.7]]) + cores);
}

export type TipoDeEstrela = "cheia" | "meia" | "apagada";

export function estrelaNeon(tipo: TipoDeEstrela) {
  const forma = `<path transform="translate(60 60) scale(3.3076923)" d="${ESTRELA}"`;
  const fundo = `${forma} fill="#443853"/>`;
  if (tipo === "apagada") return svg(206, 206, fundo);
  const meia = tipo === "meia";
  const brilhoDaNota = meia ? [[30, 0.23], [13, 0.54]] : [[44, 0.36], [19, 0.78], [7, 1]];
  const luz = `${forma} fill="#ffbb1e" stroke="#ffbb1e" stroke-width="1.3" stroke-linejoin="round"/>`;
  const acesa = `${forma} fill="#ffcb2e" stroke="#fff3c2" stroke-width="1.3" stroke-linejoin="round"/>`;
  const metade = (desenho: string) => meia ? `<g clip-path="url(#esquerda)">${desenho}</g>` : desenho;
  const recorte = '<clipPath id="esquerda"><rect width="103" height="206"/></clipPath>';
  return svg(206, 206, recorte + brilho(metade(luz), brilhoDaNota) + (meia ? fundo : "") + metade(acesa));
}
