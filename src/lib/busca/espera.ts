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

export const agendarDeVerdade: Agendar = (acao, ms) => {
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
  // O termo da busca feita ou a caminho. Depois de parar, nenhum: qualquer termo, até o vazio,
  // conta como novo, para a tela não ficar com o que mostrava antes de parar.
  let ultimoTermo: string | null = "";

  async function buscarAgora(termo: string) {
    const pedido = new AbortController();
    pedidoNoAr = pedido;
    aoMudar({ fase: "buscando", termo });
    try {
      const resposta = await pedir(termo, pedido.signal);
      // A pessoa já digitou outra coisa: esta resposta não interessa mais.
      if (!pedido.signal.aborted) aoMudar({ fase: "pronta", termo, resposta });
    } catch {
      // Cancelado de propósito não é falha; sem rede ou sem a rota, é.
      if (!pedido.signal.aborted) aoMudar({ fase: "falhou", termo });
    }
  }

  return {
    digitar(termo: string) {
      const limpo = termo.trim();
      // Só um espaço a mais: a busca (feita ou a caminho) continua valendo.
      if (limpo === ultimoTermo) return;
      cancelarEspera();
      pedidoNoAr.abort();
      if (!podeBuscar(limpo)) {
        ultimoTermo = "";
        aoMudar({ fase: "curta" });
        return;
      }
      ultimoTermo = limpo;
      cancelarEspera = agendar(() => void buscarAgora(limpo), ESPERA);
    },
    /** Depois de uma falha: a pessoa já parou de digitar, então não espera os 300 ms. */
    tentarDeNovo() {
      if (ultimoTermo) void buscarAgora(ultimoTermo);
    },
    /** A tela saiu: nada de pedido esperando nem resposta chegando depois. */
    parar() {
      cancelarEspera();
      pedidoNoAr.abort();
      ultimoTermo = null;
    },
  };
}
