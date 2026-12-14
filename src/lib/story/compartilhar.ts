// Compartilhar o card de story (QL-09): docs/features/ql-09-compartilhar.feature. No celular, o
// menu do aparelho (Web Share API); no computador, ou no celular que não compartilha imagens,
// o download. Sem React, para testar sem navegador.
import { gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import { nomeDoArquivo } from "./arquivo";

export const ERRO_DO_CARD = "Não deu para gerar o card agora. Tente de novo.";

/** O que o navegador oferece para compartilhar; nos testes, de mentira. */
export type Navegador = {
  canShare?: (dados: ShareData) => boolean;
  share?: (dados: ShareData) => Promise<void>;
};

export type Ambiente = {
  /** Se a tela é de celular (a mesma largura da barra das fitas). */
  celular: boolean;
  navegador: Navegador;
  buscar: typeof fetch;
  /** Baixa o arquivo, como o link com download. */
  baixar: (arquivo: File) => void;
  /** Termina quando a nota que está gravando voltar do servidor. */
  esperarGravacoes: () => Promise<unknown>;
};

/** Como terminou: o menu abriu e a pessoa escolheu, fechou o menu, o card baixou, ou falhou. */
export type ResultadoDoCard = "compartilhado" | "cancelado" | "baixado" | "falhou";

/**
 * Gera o card do item e o entrega: no celular que compartilha imagens, pelo menu do aparelho;
 * senão, pelo download. Fechar o menu não é falha. Se o menu não abrir por outro motivo, o card
 * é baixado.
 */
export async function compartilharCard(idNaFonte: string, titulo: string, ambiente: Ambiente): Promise<ResultadoDoCard> {
  // A nota que acabou de mudar precisa estar gravada: o card lê o banco.
  await ambiente.esperarGravacoes();

  let arquivo: File;
  try {
    const resposta = await ambiente.buscar(`/api/story/${encodeURIComponent(idNaFonte)}`);
    if (!resposta.ok) return "falhou";
    arquivo = new File([await resposta.blob()], nomeDoArquivo(titulo), { type: "image/png" });
  } catch {
    return "falhou";
  }

  const { navegador } = ambiente;
  const dados: ShareData = { files: [arquivo] };
  if (ambiente.celular && navegador.share && navegador.canShare?.(dados)) {
    try {
      await navegador.share(dados);
      return "compartilhado";
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === "AbortError") return "cancelado";
    }
  }
  ambiente.baixar(arquivo);
  return "baixado";
}

/** O ambiente de verdade, no navegador. */
export function ambienteDoNavegador(): Ambiente {
  return {
    celular: window.matchMedia("(max-width: 767px)").matches,
    navegador: navigator,
    buscar: (...args) => fetch(...args),
    baixar(arquivo) {
      const endereco = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = endereco;
      link.download = arquivo.name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(endereco), 1000);
    },
    esperarGravacoes: () => gravacoesDoBacklog.esperar(),
  };
}
