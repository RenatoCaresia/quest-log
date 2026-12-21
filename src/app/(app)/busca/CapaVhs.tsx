import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

/**
 * A capa de uma mídia: só a arte, com a luz de uma lâmpada em cima, feita no CSS. Desde
 * 15/12/2026, sem a lombada, as bordas e o selo da fita VHS. É só o desenho: quem usa põe o
 * título e a mídia, com o símbolo, no texto ao lado ou embaixo. A cor vem de --cor-da-midia, no
 * elemento de fora. `naHora` carrega a arte antes de ela aparecer, como na comemoração de uma quest.
 */
export function CapaVhs({ resultado, naHora = false }: { resultado: Pick<ResultadoDaBusca, "midia" | "capa">; naHora?: boolean }) {
  return (
    <span aria-hidden="true" className="capa-vhs">
      {resultado.capa ? (
        // As fontes já mandam a capa pronta. Passar pelo otimizador de imagens do Next só
        // gastaria a cota da Vercel a cada visita.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resultado.capa} alt="" loading={naHora ? "eager" : "lazy"} decoding="async" draggable={false} />
      ) : (
        <IconeDaMidia midia={resultado.midia} tamanho={34} />
      )}
    </span>
  );
}
