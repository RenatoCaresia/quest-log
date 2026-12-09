import { useEffect, useState } from "react";
import type { RespostaDoEmAlta } from "./emAlta";

/** Pede o "Em alta" (QL-11): no app, a rota /api/em-alta; nos testes, um de mentira. */
export type PedirEmAlta = (sinal: AbortSignal) => Promise<RespostaDoEmAlta>;

export const pedirEmAltaNaRota: PedirEmAlta = async (sinal) => {
  const resposta = await fetch("/api/em-alta", { signal: sinal });
  if (!resposta.ok) throw new Error(`o Em alta respondeu HTTP ${resposta.status}`);
  return (await resposta.json()) as RespostaDoEmAlta;
};

/** Sem resposta nenhuma (sem internet, por exemplo), é como se as quatro fontes falhassem. */
const NADA_RESPONDEU: RespostaDoEmAlta = { fileiras: [], foraDoAr: ["filme", "serie", "jogo", "livro"] };

/**
 * O "Em alta" da busca vazia: pedido uma vez, na primeira vez que a busca fica vazia, e
 * guardado enquanto a tela estiver aberta. Null enquanto não chega.
 */
export function useEmAlta(buscaVazia: boolean, pedir: PedirEmAlta = pedirEmAltaNaRota) {
  const [precisa, setPrecisa] = useState(buscaVazia);
  const [resposta, setResposta] = useState<RespostaDoEmAlta | null>(null);

  // Quem chega com um termo (o "Ver todas") só pede o "Em alta" quando apaga o campo.
  if (buscaVazia && !precisa) setPrecisa(true);

  useEffect(() => {
    if (!precisa) return;
    const pedido = new AbortController();
    pedir(pedido.signal)
      .then(setResposta)
      .catch(() => {
        if (!pedido.signal.aborted) setResposta(NADA_RESPONDEU);
      });
    return () => pedido.abort();
  }, [precisa, pedir]);

  return resposta;
}
