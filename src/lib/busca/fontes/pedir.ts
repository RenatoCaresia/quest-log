// O pedido HTTP comum às três fontes da busca (QL-02).

/** Quanto uma fonte pode demorar antes de contar como fora do ar (decisão do QL-02). */
export const TEMPO_LIMITE = 5000;

/** A fonte respondeu, mas com erro. Guarda o status para quem precisa reagir a um específico (o 401). */
export class RespostaComErro extends Error {
  readonly status: number;

  constructor(fonte: string, status: number) {
    super(`${fonte} respondeu HTTP ${status}`);
    this.name = "RespostaComErro";
    this.status = status;
  }
}

/** Pede à fonte e devolve o JSON. Falha se a fonte responder com erro ou passar do tempo limite. */
export async function pedirJson<T>(url: string, opcoes: RequestInit = {}, tempoLimite = TEMPO_LIMITE): Promise<T> {
  const fonte = new URL(url).host;
  try {
    new Headers(opcoes.headers);
  } catch {
    // O erro do fetch repete o valor do cabeçalho, que pode ser a chave, e iria para o log.
    throw new Error(`${fonte} não foi chamado: a chave tem um caractere inválido. Copie-a de novo.`);
  }
  const prazo = AbortSignal.timeout(tempoLimite);
  try {
    const resposta = await fetch(url, { ...opcoes, signal: prazo });
    if (!resposta.ok) throw new RespostaComErro(fonte, resposta.status);
    return (await resposta.json()) as T;
  } catch (erro) {
    // O fetch avisa o fim do prazo com um erro genérico; o recado diz qual fonte demorou.
    if (prazo.aborted) throw new Error(`${fonte} demorou mais de ${tempoLimite} ms`);
    throw erro;
  }
}
