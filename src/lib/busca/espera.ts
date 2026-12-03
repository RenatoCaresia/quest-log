// A busca enquanto a pessoa digita (QL-02): espera ela parar, cancela o pedido velho
// e ignora resposta atrasada. Sem React, para testar com um relógio de mentira.
import type { RespostaDaBusca } from "./buscar";
import { podeBuscar } from "./termo";

/** Quanto esperar depois da última letra (decisão do QL-02). */
export const ESPERA = 300;

export type EstadoDaBusca =
  | { fase: "curta" }
  | { fase: "buscando"; termo: string }
  | { fase: "pronta"; termo: string; resposta: RespostaDaBusca }
  | { fase: "falhou"; termo: string };

/** Pede a busca de um termo; o sinal avisa quando a resposta não interessa mais. */
export type PedirBusca = (termo: string, sinal: AbortSignal) => Promise<RespostaDaBusca>;

/** Agenda uma ação e devolve como cancelá-la (no app, setTimeout; nos testes, um relógio de mentira). */
export type Agendar = (acao: () => void, ms: number) => () => void;

const agendarDeVerdade: Agendar = (acao, ms) => {
  const relogio = setTimeout(acao, ms);
  return () => clearTimeout(relogio);
};

export type OpcoesDaBusca = {
  pedir: PedirBusca;
  aoMudar: (estado: EstadoDaBusca) => void;
  agendar?: Agendar;
};

export function criarBuscaComEspera({ pedir, aoMudar, agendar = agendarDeVerdade }: OpcoesDaBusca) {
  let cancelarEspera = () => {};
  let pedidoNoAr = new AbortController();
  return {
    digitar(termo: string) {
      cancelarEspera();
      pedidoNoAr.abort();
      if (!podeBuscar(termo)) {
        aoMudar({ fase: "curta" });
        return;
      }
      const limpo = termo.trim();
      cancelarEspera = agendar(async () => {
        const pedido = new AbortController();
        pedidoNoAr = pedido;
        aoMudar({ fase: "buscando", termo: limpo });
        try {
          const resposta = await pedir(limpo, pedido.signal);
          // A pessoa já digitou outra coisa: esta resposta não interessa mais.
          if (!pedido.signal.aborted) aoMudar({ fase: "pronta", termo: limpo, resposta });
        } catch {
          // Cancelado de propósito não é falha; sem rede ou sem a rota, é.
          if (!pedido.signal.aborted) aoMudar({ fase: "falhou", termo: limpo });
        }
      }, ESPERA);
    },
    tentarDeNovo() {},
    parar() {},
  };
}
