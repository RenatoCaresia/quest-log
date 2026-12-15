import { useEffect, useState } from "react";
import type { RespostaDaBusca } from "./buscar";
import { criarBuscaComEspera, type EstadoDaBusca, type PedirBusca } from "./espera";

/** Pede a busca à nossa rota, que chama as APIs no servidor, onde ficam as chaves. */
export const pedirNaRota: PedirBusca = async (termo, sinal) => {
  const resposta = await fetch(`/api/busca?q=${encodeURIComponent(termo)}`, { signal: sinal });
  if (!resposta.ok) throw new Error(`a busca respondeu HTTP ${resposta.status}`);
  return (await resposta.json()) as RespostaDaBusca;
};

type OpcoesDoGancho = {
  /** O termo que já chega na tela (o ?q= do "Ver todas"), buscado sem a pessoa digitar. */
  termoInicial?: string;
  /** Nos testes, uma busca de mentira; no app, a rota /api/busca. */
  pedir?: PedirBusca;
};

/**
 * A busca para os componentes: em que fase ela está, a resposta do termo de agora (a de antes sai
 * da tela assim que o termo muda) e o que a pessoa pode fazer. As regras de esperar, cancelar,
 * retomar e tentar de novo estão em espera.ts, testadas sem o React.
 */
export function useBusca({ termoInicial = "", pedir = pedirNaRota }: OpcoesDoGancho = {}) {
  const [estado, setEstado] = useState<EstadoDaBusca>({ fase: "curta" });
  const [busca] = useState(() => criarBuscaComEspera({ pedir, aoMudar: setEstado }));

  useEffect(() => {
    busca.retomar();
    if (termoInicial) busca.digitar(termoInicial);
    // Saiu da tela: nada de pedido esperando nem resposta chegando depois.
    return () => busca.parar();
  }, [busca, termoInicial]);

  const resposta = estado.fase === "pronta" ? estado.resposta : null;
  return { estado, resposta, digitar: busca.digitar, confirmar: busca.confirmar, tentarDeNovo: busca.tentarDeNovo };
}
