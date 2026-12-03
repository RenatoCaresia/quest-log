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
 * A busca para os componentes: em que fase ela está, a última resposta (que continua na
 * tela enquanto a próxima não chega) e o que a pessoa pode fazer. As regras de esperar,
 * cancelar e tentar de novo estão em espera.ts, testadas sem o React.
 */
export function useBusca({ termoInicial = "", pedir = pedirNaRota }: OpcoesDoGancho = {}) {
  const [estado, setEstado] = useState<EstadoDaBusca>({ fase: "curta" });
  const [resposta, setResposta] = useState<RespostaDaBusca | null>(null);
  const [busca] = useState(() =>
    criarBuscaComEspera({
      pedir,
      aoMudar: (novo) => {
        setEstado(novo);
        if (novo.fase === "pronta") setResposta(novo.resposta);
        if (novo.fase === "curta") setResposta(null);
      },
    }),
  );

  useEffect(() => {
    if (termoInicial) busca.digitar(termoInicial);
    // Saiu da tela: nada de pedido esperando nem resposta chegando depois.
    return () => busca.parar();
  }, [busca, termoInicial]);

  return { estado, resposta, digitar: busca.digitar, tentarDeNovo: busca.tentarDeNovo };
}
