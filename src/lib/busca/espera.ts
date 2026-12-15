// A busca enquanto a pessoa digita (QL-02): espera ela parar, cancela o pedido velho
// e ignora resposta atrasada. Sem React, para testar com um relógio de mentira.
import type { RespostaDaBusca } from "./buscar";
import { podeBuscar } from "./termo";

/** Quanto esperar depois da última letra (decisão do QL-02). */
export const ESPERA = 300;

export type EstadoDaBusca =
  | { fase: "curta" }
  | { fase: "buscando"; termo: string }
  /** `atualizada`: a mesma busca, pedida de novo na volta à tela, com o backlog de agora. */
  | { fase: "pronta"; termo: string; resposta: RespostaDaBusca; atualizada?: true }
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
  // O termo que espera os 300 ms, para o Enter não precisar esperar.
  let esperando: string | null = null;
  // O termo cuja resposta está na tela, e o que ficou para trás quando a tela saiu.
  let termoNaTela: string | null = null;
  let termoParado: string | null = null;

  async function buscarAgora(termo: string) {
    cancelarEspera();
    esperando = null;
    const pedido = new AbortController();
    pedidoNoAr = pedido;
    try {
      const resposta = await pedir(termo, pedido.signal);
      // A pessoa já digitou outra coisa: esta resposta não interessa mais.
      if (pedido.signal.aborted) return;
      termoNaTela = termo;
      aoMudar({ fase: "pronta", termo, resposta });
    } catch {
      // Cancelado de propósito não é falha; sem rede ou sem a rota, é.
      if (!pedido.signal.aborted) aoMudar({ fase: "falhou", termo });
    }
  }

  /** Pede de novo o que já está na tela, sem tirar nada dela. Se falhar, fica como estava. */
  async function atualizar(termo: string) {
    const pedido = new AbortController();
    pedidoNoAr = pedido;
    try {
      const resposta = await pedir(termo, pedido.signal);
      if (!pedido.signal.aborted) aoMudar({ fase: "pronta", termo, resposta, atualizada: true });
    } catch {
      // A lista de antes continua servindo.
    }
  }

  function esperarEBuscar(termo: string) {
    // Na hora, e não só depois dos 300 ms: os resultados de antes não são deste termo, e quem
    // clicasse neles adicionaria o título errado (15/12/2026).
    termoNaTela = null;
    esperando = termo;
    aoMudar({ fase: "buscando", termo });
    cancelarEspera = agendar(() => void buscarAgora(termo), ESPERA);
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
        esperando = null;
        termoNaTela = null;
        aoMudar({ fase: "curta" });
        return;
      }
      ultimoTermo = limpo;
      esperarEBuscar(limpo);
    },
    /** O Enter no campo: quem confirmou já parou de digitar, então a busca sai na hora. */
    confirmar() {
      if (esperando) void buscarAgora(esperando);
    },
    /** Depois de uma falha: a pessoa já parou de digitar, então não espera os 300 ms. */
    tentarDeNovo() {
      if (!ultimoTermo) return;
      termoNaTela = null;
      aoMudar({ fase: "buscando", termo: ultimoTermo });
      void buscarAgora(ultimoTermo);
    },
    /** A tela saiu: nada de pedido esperando nem resposta chegando depois. */
    parar() {
      cancelarEspera();
      pedidoNoAr.abort();
      if (ultimoTermo) termoParado = ultimoTermo;
      esperando = null;
      ultimoTermo = null;
    },
    /**
     * A tela voltou: o Next a guarda escondida, com a lista, quando a pessoa abre uma ficha. O
     * que já estava na tela fica, e é pedido de novo, porque a ficha pode ter mudado o status; a
     * busca que nem tinha respondido recomeça.
     */
    retomar() {
      const termo = termoParado;
      termoParado = null;
      if (!termo || ultimoTermo !== null) return;
      ultimoTermo = termo;
      if (termo !== termoNaTela) return esperarEBuscar(termo);
      // No próximo instante: se a volta trouxer outro termo, este pedido nem sai.
      cancelarEspera = agendar(() => void atualizar(termo), 0);
    },
  };
}
