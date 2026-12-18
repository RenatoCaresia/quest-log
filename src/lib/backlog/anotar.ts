// Quem precisa saber o que entrou no backlog por uma tela (o contador do primeiro acesso,
// S2-01) envolve as ações do backlog com estas: o resto da busca continua igual.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import type { AcoesDoBacklog } from "./na-busca";

export type Anotacoes = {
  /** Um item entrou no backlog agora. */
  aoEntrar: (resultado: ResultadoDaBusca, status: StatusDoItem) => void;
  /** Um item mudou de status, sem sair da busca. */
  aoMudar: (idNaFonte: string, status: StatusDoItem) => void;
  /** Um item saiu do backlog (o Desfazer). */
  aoSair: (idNaFonte: string) => void;
};

export function acoesQueAnotam(acoes: AcoesDoBacklog, anotacoes: Anotacoes): AcoesDoBacklog {
  return {
    async adicionar(resultado, status) {
      const resposta = await acoes.adicionar(resultado, status);
      if (resposta.resultado === "adicionado") anotacoes.aoEntrar(resultado, status);
      return resposta;
    },
    async mudar(idNaFonte, para) {
      const resposta = await acoes.mudar(idNaFonte, para);
      if (!resposta.erro) anotacoes.aoMudar(idNaFonte, para);
      return resposta;
    },
    async tirar(idNaFonte) {
      const desfez = await acoes.tirar(idNaFonte);
      if (desfez) anotacoes.aoSair(idNaFonte);
      return desfez;
    },
  };
}
