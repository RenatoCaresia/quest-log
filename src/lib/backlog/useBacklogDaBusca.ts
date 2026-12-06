import { useState } from "react";
import { adicionarAoBacklog, tirarDoBacklog } from "./acoes";
import { criarBacklogDaBusca, type AcoesDoBacklog, type EstadoDoBacklog } from "./na-busca";

/** As Server Actions de verdade; quem envolve as ações (o primeiro acesso) parte delas. */
export const ACOES_DO_SERVIDOR: AcoesDoBacklog = { adicionar: adicionarAoBacklog, tirar: tirarDoBacklog };

/**
 * Adicionar e desfazer pela busca, para os componentes. As regras (a resposta na hora, o
 * Desfazer esperando o adicionar, o aviso de 5 s) estão em na-busca.ts, testadas sem o React.
 */
export function useBacklogDaBusca(acoes: AcoesDoBacklog = ACOES_DO_SERVIDOR) {
  const [estado, setEstado] = useState<EstadoDoBacklog>({ marcas: {}, aviso: null });
  const [backlog] = useState(() => criarBacklogDaBusca({ acoes, aoMudar: setEstado }));
  return { estado, ...backlog };
}
