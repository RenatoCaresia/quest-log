import { useState } from "react";
import { adicionarAoBacklog, mudarStatusPelaBusca, tirarDoBacklog } from "./acoes";
import { criarBacklogDaBusca, NADA_MUDOU, type AcoesDoBacklog } from "./na-busca";

/** As Server Actions de verdade; quem envolve as ações (o primeiro acesso) parte delas. */
export const ACOES_DO_SERVIDOR: AcoesDoBacklog = { adicionar: adicionarAoBacklog, mudar: mudarStatusPelaBusca, tirar: tirarDoBacklog };

/**
 * Adicionar e desfazer pela busca, para os componentes. As regras (a resposta na hora, o
 * Desfazer esperando o adicionar, o aviso de 5 s) estão em na-busca.ts, testadas sem o React.
 */
export function useBacklogDaBusca(acoes: AcoesDoBacklog = ACOES_DO_SERVIDOR, aoMudarOXp?: () => void) {
  const [estado, setEstado] = useState(NADA_MUDOU);
  const [backlog] = useState(() => criarBacklogDaBusca({ acoes, aoMudar: setEstado, aoMudarOXp }));
  return { estado, ...backlog };
}
