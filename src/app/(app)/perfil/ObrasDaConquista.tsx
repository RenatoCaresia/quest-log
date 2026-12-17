import { IconeDaMidia } from "@/components/IconeDaMidia";
import { tituloDaObra, type ConquistaDeAgora } from "@/lib/conquistas/tela";
import { INFO_DAS_MIDIAS } from "../busca/midias";

/** As obras que explicam uma conquista descoberta, cada uma com a mídia, no detalhe e na telinha (QL-06). */
export function ObrasDaConquista({ obras }: Pick<ConquistaDeAgora, "obras">) {
  return (
    <ul className="obras-da-conquista">
      {obras.map(({ midia, titulo, temporada }, i) => (
        <li key={i}>
          <span className="obras-da-conquista-icone" style={{ color: INFO_DAS_MIDIAS[midia].cor }}>
            <IconeDaMidia midia={midia} tamanho={20} />
          </span>
          <span className="[overflow-wrap:anywhere]">{tituloDaObra({ titulo, temporada })}</span>{" "}
          <span className="text-detalhe text-texto-2">{INFO_DAS_MIDIAS[midia].nome}</span>
        </li>
      ))}
    </ul>
  );
}
