import type { CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { detalheDaCapa, notaNaCapa } from "@/lib/busca/tela";
import { INFO_DAS_MIDIAS } from "./midias";

/**
 * A capa de fita VHS de um resultado (docs/identidade-visual.md, "Fitas VHS"): a lombada
 * com o título, a faixa preta com o tipo, a etiqueta creme com o título e o detalhe, e a
 * arte com o selo da nota. É só o desenho: quem usa põe um botão transparente por cima,
 * com o nome completo (rotuloDaCapa), começando pelo título. O desenho fica fora do botão
 * porque o texto visível dentro de um botão tem que estar, na mesma ordem, no nome dele
 * (WCAG 2.5.3), e o leitor de tela ouviria tudo duas vezes.
 */
type Props = {
  resultado: Pick<ResultadoDaBusca, "midia" | "titulo" | "ano" | "autoria" | "capa"> & { nota?: number | null };
  /** No Backlog, a nota do público não é guardada, então o selo da nota não aparece. */
  mostrarNota?: boolean;
};

export function CapaVhs({ resultado, mostrarNota = true }: Props) {
  const nota = resultado.nota ?? null;
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const detalhe = detalheDaCapa(resultado);

  return (
    <span aria-hidden="true" className="capa-vhs" style={{ "--cor-da-midia": info.cor } as CSSProperties}>
      <span className="capa-lombada">
        <span>{resultado.titulo}</span>
      </span>
      <span className="capa-corpo">
        <span className="capa-topo">
          <span className="capa-janela" />
          <span className="capa-tipo">{info.nome}</span>
        </span>
        <span className="capa-etiqueta">
          <span className="capa-titulo">{resultado.titulo}</span>
          {detalhe && <span className="capa-detalhe">{detalhe}</span>}
        </span>
        <span className="capa-arte">
          {resultado.capa ? (
            // As fontes já mandam a capa no tamanho da fita. Passar pelo otimizador de
            // imagens do Next só gastaria a cota da Vercel a cada busca.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resultado.capa} alt="" loading="lazy" decoding="async" draggable={false} className="capa-imagem" />
          ) : (
            <Icone nome={info.icone} tamanho={40} className="capa-icone" />
          )}
          {mostrarNota && (
            <span className="capa-nota" data-sem-nota={nota === null || undefined}>
              {nota === null ? (
                "sem nota"
              ) : (
                <>
                  <svg className="capa-estrela" width="10" height="10" viewBox="0 0 24 24">
                    <path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z" />
                  </svg>
                  {notaNaCapa(nota)}
                </>
              )}
            </span>
          )}
          <span className="capa-osd">▶ PLAY</span>
          <span className="capa-rastro" />
        </span>
      </span>
      <span className="capa-fita" />
    </span>
  );
}
