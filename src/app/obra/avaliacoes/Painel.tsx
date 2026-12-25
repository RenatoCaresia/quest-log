import { Suspense } from "react";
import { ler } from "./acoes";
import { Avaliacoes } from "./Avaliacoes";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

type Props = {
  obra: Pick<ResultadoDaBusca, "id" | "titulo" | "capa">;
  entrou: boolean;
  inicial?: { perfil?: string; conversa?: string };
  favorito?: boolean;
  semCompartilhar?: boolean;
};
export function Painel({ obra, entrou, inicial, favorito, semCompartilhar }: Props) {
  // Não repassar o objeto completo da ficha privada a componentes públicos.
  const { id, titulo, capa } = obra;
  return (
    <Suspense fallback={<p className="col-span-full text-texto-2">Carregando avaliações…</p>}>
      <Conteudo obra={{ id, titulo, capa }} entrou={entrou} inicial={inicial} favorito={favorito} semCompartilhar={semCompartilhar} />
    </Suspense>
  );
}
async function Conteudo(props: Props) {
  const mural = await ler({ obra: props.obra.id }).catch(() => null);
  return <Avaliacoes key={props.obra.id} {...props} mural={mural && "total" in mural ? mural : null} />;
}
