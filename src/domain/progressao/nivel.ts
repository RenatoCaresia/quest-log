/** XP da fórmula de níveis: XP(n) = 500 · n · (n − 1). */
const XP_BASE = 500;

/**
 * XP total necessário para alcançar um nível.
 * As regras estão em docs/regras-do-jogo.md.
 */
export function xpParaAlcancarNivel(nivel: number): number {
  return XP_BASE * nivel * (nivel - 1);
}

/**
 * Calcula o nível do jogador a partir do XP total.
 *
 * Sobe nível por nível enquanto o XP alcança o próximo. Usa só números
 * inteiros, o que evita os erros de arredondamento da fórmula inversa
 * com raiz quadrada.
 */
export function calcularNivel(xp: number): number {
  if (xp < 0) {
    throw new RangeError(`XP inválido: ${xp}. O XP total nunca é negativo.`);
  }

  let nivel = 1;
  while (xpParaAlcancarNivel(nivel + 1) <= xp) {
    nivel++;
  }
  return nivel;
}

/** O nível mudou com uma mudança de XP: subiu ou voltou, e para qual. */
export type MudancaDeNivel = { tipo: "subiu" | "voltou"; nivel: number };

/**
 * Se o nível mudou de um XP para outro, para o aviso de concluir e de desmarcar
 * ("Você chegou ao nível 2", "Você voltou ao nível 1"). null quando o nível é o mesmo.
 */
export function mudancaDeNivel(xpAntes: number, xpDepois: number): MudancaDeNivel | null {
  const antes = calcularNivel(xpAntes);
  const depois = calcularNivel(xpDepois);
  if (depois === antes) return null;
  return { tipo: depois > antes ? "subiu" : "voltou", nivel: depois };
}

/** O título de cada nível, provisório (docs/regras-do-jogo.md, "Níveis"). */
export function tituloDoNivel(nivel: number): string {
  if (nivel >= 20) return "Lenda";
  if (nivel >= 10) return "Veterano";
  if (nivel >= 5) return "Aventureiro";
  return "Aprendiz";
}

export type ProgressoNoNivel = { nivel: number; xpNoNivel: number; xpDoNivel: number };

/** Quanto XP já foi feito dentro do nível atual e quanto o nível custa inteiro (para a barra do Início). */
export function progressoNoNivel(xp: number): ProgressoNoNivel {
  const nivel = calcularNivel(xp);
  const inicio = xpParaAlcancarNivel(nivel);
  return { nivel, xpNoNivel: xp - inicio, xpDoNivel: xpParaAlcancarNivel(nivel + 1) - inicio };
}
