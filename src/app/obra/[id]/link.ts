import { INFO_DAS_MIDIAS } from "@/app/(app)/busca/midias";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

export type ObraDoLink = Pick<ResultadoDaBusca, "titulo" | "ano" | "midia" | "autoria">;

/**
 * O que um link de obra diz fora do app, no WhatsApp ou numa rede (QL-09). Vale também para o link de uma
 * avaliação: quem recebe a prévia guarda uma cópia dela, e um texto apagado continuaria aparecendo ali. Sem a
 * obra, porque a fonte não respondeu, o link fala só do Quest Log.
 */
export function textoDoLink(obra: ObraDoLink | null): { titulo: string; descricao: string } {
  if (!obra) return { titulo: "Quest Log", descricao: "Avaliações de filmes, séries, jogos e livros." };
  const { titulo, ano, midia, autoria } = obra;
  return {
    titulo: ano ? `${titulo} (${ano})` : titulo,
    descricao: `${INFO_DAS_MIDIAS[midia].nome}${midia === "livro" && autoria ? ` de ${autoria}` : ""}. Veja as avaliações e guarde no seu backlog do Quest Log.`,
  };
}
