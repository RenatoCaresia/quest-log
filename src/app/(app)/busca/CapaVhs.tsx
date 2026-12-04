import { Icone } from "@/components/Icone";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { INFO_DAS_MIDIAS } from "./midias";

/** Um carretel da fita, visto pela janela do cassete. */
function Carretel() {
  return (
    <svg width="13" height="13" viewBox="0 0 26 26">
      <circle cx="13" cy="13" r="12" fill="#2a2438" />
      <circle cx="13" cy="13" r="8" fill="#b8b0c8" />
      <circle cx="13" cy="13" r="8" fill="none" stroke="#2a2438" strokeWidth="2.6" strokeDasharray="2.2 3.2" />
      <circle cx="13" cy="13" r="2.8" fill="#2a2438" />
    </svg>
  );
}

/**
 * A capa de fita VHS, no desenho novo (04/12/2026): o estojo com a arte limpa, sem texto em
 * cima, a lombada na cor da mídia e um selo com o ícone dela. No computador, a fita aparece
 * saindo do estojo quando o mouse passa. É só o desenho: quem usa põe o título e a mídia no
 * texto ao lado ou embaixo. A cor vem de --cor-da-midia, no elemento de fora.
 */
export function CapaVhs({ resultado }: { resultado: Pick<ResultadoDaBusca, "midia" | "capa"> }) {
  const info = INFO_DAS_MIDIAS[resultado.midia];

  return (
    <span aria-hidden="true" className="capa-vhs">
      <span className="capa-vhs-fita">
        <span className="capa-vhs-etiqueta" />
        <span className="capa-vhs-janela">
          <Carretel />
          <Carretel />
        </span>
      </span>
      <span className="capa-vhs-estojo">
        <span className="capa-vhs-lombada" />
        <span className="capa-vhs-arte">
          {resultado.capa ? (
            // As fontes já mandam a capa pronta. Passar pelo otimizador de imagens do Next só
            // gastaria a cota da Vercel a cada visita.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resultado.capa} alt="" loading="lazy" decoding="async" draggable={false} />
          ) : (
            <Icone nome={info.icone} tamanho={34} />
          )}
        </span>
        <span className="capa-vhs-selo">
          <Icone nome={info.icone} tamanho={18} />
        </span>
      </span>
    </span>
  );
}
