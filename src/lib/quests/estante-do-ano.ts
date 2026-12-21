// A estante do ano, na comemoração de uma meta (QL-07, decidido em 21/12/2026): em quantas fileiras e de
// que altura ficam os títulos, para todos caberem na tela, do celular baixo ao computador.
import type { Midia } from "@/lib/busca/resultado";

/** Até aqui, as capas ficam de frente, como numa livraria; com mais, só cabe a lombada. */
export const CAPAS_DE_FRENTE = 8;
/** O espaço entre dois títulos e o de uma fileira para a outra, com a madeira. */
const ENTRE_CAPAS = 6;
const ENTRE_LOMBADAS = 1;
const ENTRE_FILEIRAS = 14;
const MAIS_FILEIRAS = 4;
/** Os títulos pulam e acendem em grupos: poucas camadas, para o celular não engasgar. */
const GRUPOS = { umaFileira: 9, varias: 6 };

/** Frações da altura de uma caixa de DVD, as mesmas na Minha estante. As lombadas ficam alinhadas pela base. */
export function medirALombada(midia: Midia, i: number): { largura: number; altura: number } {
  switch (midia) {
    case "filme":
      return { largura: 0.0805, altura: 1 };
    case "jogo":
      return { largura: 0.081, altura: 0.935 };
    case "livro":
      return { largura: 0.104 + ((i * 7) % 5) * 0.014, altura: 1.045 - ((i * 5) % 9) * 0.016 };
    case "serie":
      return { largura: 0.142 + (i % 4) * 0.014, altura: 1 };
  }
}

/** Um título na fileira, em pixels. */
export type Peca = { titulo: number; largura: number; altura: number };
/** Cada fileira em grupos de títulos; o último título da meta fica sozinho no dele. */
export type Estante = { deFrente: boolean; altura: number; espaco: number; fileiras: Peca[][][] };

/** As maiores peças que cabem na largura e na altura livres. */
export function arrumarAEstante(quantidade: number, midia: Midia, largura: number, altura: number): Estante {
  const deFrente = quantidade <= CAPAS_DE_FRENTE;
  const espaco = deFrente ? ENTRE_CAPAS : ENTRE_LOMBADAS;
  const medidas = Array.from({ length: quantidade }, (_, i) => (deFrente ? { largura: 2 / 3, altura: 1 } : medirALombada(midia, i)));
  const maisAlta = Math.max(...medidas.map((medida) => medida.altura));

  let escala = 0;
  let porFileira = quantidade;
  for (let quantas = 1; quantas <= MAIS_FILEIRAS; quantas++) {
    const cabem = Math.ceil(quantidade / quantas);
    const pelaLargura = Math.min(...repartir(medidas, cabem).map((fileira) => (largura - fileira.length * espaco) / fileira.reduce((soma, medida) => soma + medida.largura, 0)));
    const pelaAltura = (altura - (quantas - 1) * ENTRE_FILEIRAS) / quantas / maisAlta;
    const cabe = Math.min(pelaLargura, pelaAltura);
    if (cabe <= escala) continue;
    escala = cabe;
    porFileira = cabem;
  }

  const pecas = medidas.map((medida, titulo): Peca => ({ titulo, largura: medida.largura * escala, altura: medida.altura * escala }));
  const fileiras = repartir(pecas, porFileira);
  return {
    deFrente,
    altura: maisAlta * escala,
    espaco,
    fileiras: fileiras.map((fileira, i) => {
      const ultima = i === fileiras.length - 1;
      const outros = ultima ? fileira.slice(0, -1) : fileira;
      const grupos = repartir(outros, Math.max(1, Math.ceil(outros.length / (fileiras.length > 1 ? GRUPOS.varias : GRUPOS.umaFileira))));
      return ultima ? [...grupos, fileira.slice(-1)] : grupos;
    }),
  };
}

function repartir<T>(lista: readonly T[], cada: number): T[][] {
  return Array.from({ length: Math.ceil(lista.length / cada) }, (_, i) => lista.slice(i * cada, (i + 1) * cada));
}
