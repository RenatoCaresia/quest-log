import { Suspense } from "react";
import { ler } from "./acoes";
import { Avaliacoes } from "./Avaliacoes";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

type Props = {
  obra: Pick<ResultadoDaBusca, "id" | "titulo" | "capa">;
  conta?: string;
  inicial?: { perfil?: string; conversa?: string; escrever?: boolean };
  favorito?: boolean;
  semCompartilhar?: boolean;
};
export function Painel({ obra, conta, inicial, favorito, semCompartilhar }: Props) {
  // Não repassar o objeto completo da ficha privada a componentes públicos.
  const { id, titulo, capa } = obra;
  return (
    <Suspense fallback={<p className="col-span-full text-texto-2">Carregando avaliações…</p>}>
      <Conteudo obra={{ id, titulo, capa }} conta={conta} inicial={inicial} favorito={favorito} semCompartilhar={semCompartilhar} />
    </Suspense>
  );
}
async function Conteudo(props: Props) {
  const mural = await ler({ obra: props.obra.id }).catch(() => null);
  return <Avaliacoes key={JSON.stringify([props.conta, props.obra.id, props.inicial])} {...props} mural={mural && "total" in mural ? mural : null} />;
}
