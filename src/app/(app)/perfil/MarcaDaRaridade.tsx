import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import type { Raridade } from "@/domain/conquistas/descobertas";
import { NOME_DA_RARIDADE } from "@/lib/conquistas/tela";

/** "1 Incomum", com a estrela da raridade: o miolo dos links do Perfil e dos filtros da coleção. */
export function MarcaDaRaridade({ raridade, quantas }: { raridade: Raridade; quantas: number }) {
  return (
    <>
      <EstrelaDaConquista raridade={raridade} tamanho={24} />
      <span className="text-subtitulo leading-none font-bold">{quantas.toLocaleString("pt-BR")}</span>{" "}
      <span className="text-detalhe">{NOME_DA_RARIDADE[raridade].uma}</span>
    </>
  );
}
