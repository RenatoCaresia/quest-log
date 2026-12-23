"use client";

import { useId, useRef, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { estiloDaImagem } from "@/components/estiloDaImagem";
import { mudarZoom, moverImagem, ZOOM_MAXIMO, ZOOM_MINIMO, type Enquadramento, type LugarDaImagem } from "@/domain/conta/imagem";
import { avisoDaFoto } from "@/domain/conta/fotos";
import type { ImagemNaTela } from "@/lib/conta/imagens";
import type { EscolhaDasFotos } from "@/lib/perfil/fotos";
import estilos from "./EditarPerfil.module.css";

/** Uma imagem na janela: a guardada, ou a nova, ainda só no aparelho, com o caminho vazio até ser enviada. */
export type ImagemDoRascunho = ImagemNaTela & { arquivo?: Blob };

/** O passo de cada seta, em % da imagem. */
const PASSO = 4;

const DICAS: Record<LugarDaImagem, string> = {
  avatar: "JPG, PNG ou WebP, até 5 MB.",
  fundo: "JPG, PNG ou WebP, até 5 MB. Ela ganha as linhas e a sombra do cartão, para o texto continuar legível.",
};

/**
 * Importar uma imagem do aparelho e, com ela escolhida, enquadrar e apagar (QL-13, fatia 3). O aviso de um
 * arquivo que não serve aparece embaixo do botão, e nada muda.
 */
export function ImagemPropria({
  lugar,
  imagem,
  usando,
  fotos,
  erro,
  aoImportar,
  aoEnquadrar,
  aoApagar,
}: {
  lugar: LugarDaImagem;
  imagem: ImagemDoRascunho | null;
  /** Se o cartão usa a imagem agora: só aí aparece o quadro de enquadrar. */
  usando: boolean;
  /** Quem vê as fotos do cartão. null se o servidor não respondeu. */
  fotos: EscolhaDasFotos | null;
  erro: string | null;
  aoImportar: (arquivo: File) => void;
  aoEnquadrar: (enquadramento: Enquadramento) => void;
  aoApagar: () => void;
}) {
  const id = useId();
  function escolher(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    // Limpa a escolha: assim, escolher o mesmo arquivo de novo também avisa.
    evento.target.value = "";
    if (arquivo) aoImportar(arquivo);
  }
  return (
    <div className={estilos.imagemPropria}>
      <div className={estilos.importar}>
        <label className="botao botao-secundario">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-describedby={`${id}-dica`}
            onChange={escolher}
          />
          {imagem ? "Importar outra" : "Importar imagem"}
        </label>
        {imagem && (
          <button type="button" className={estilos.apagar} onClick={aoApagar}>
            Apagar imagem
          </button>
        )}
        <p id={`${id}-dica`} role={erro ? "alert" : undefined} className={erro ? "campo-erro" : "campo-dica"}>
          {erro ?? DICAS[lugar]}
        </p>
      </div>
      {usando && imagem?.url && <Ajuste imagem={imagem} forma={lugar === "avatar" ? "redonda" : "larga"} aoMudar={aoEnquadrar} />}
      {usando && imagem?.url && fotos && (
        <p className={estilos.quemVe}>
          {avisoDaFoto(fotos.quem, lugar)}{" "}
          {/* Em outra aba: o que a pessoa ainda não salvou no cartão continua aqui. */}
          <a href="/inicio/amigos?janela=privacidade" target="_blank" rel="noreferrer">
            Privacidade<span className="sr-only"> (abre em outra aba)</span>
          </a>
        </p>
      )}
    </div>
  );
}

/** Arrastar ou usar as setas muda o pedaço da imagem que aparece; o zoom é um controle à parte. */
function Ajuste({ imagem, forma, aoMudar }: { imagem: ImagemDoRascunho; forma: "redonda" | "larga"; aoMudar: (enquadramento: Enquadramento) => void }) {
  const gesto = useRef<{ x: number; y: number; de: Enquadramento } | null>(null);
  const id = useId();
  const { x, y, zoom } = imagem;

  function arrastar(evento: PointerEvent<HTMLButtonElement>) {
    const inicio = gesto.current;
    if (!inicio) return;
    const caixa = evento.currentTarget.getBoundingClientRect();
    // Arrastar para a direita mostra o que está à esquerda: o centro anda ao contrário do dedo.
    const dx = -((evento.clientX - inicio.x) * 100) / caixa.width / inicio.de.zoom;
    const dy = -((evento.clientY - inicio.y) * 100) / caixa.height / inicio.de.zoom;
    aoMudar(moverImagem(inicio.de, dx, dy));
  }

  function setas(evento: KeyboardEvent) {
    const [dx, dy] = { ArrowLeft: [-PASSO, 0], ArrowRight: [PASSO, 0], ArrowUp: [0, -PASSO], ArrowDown: [0, PASSO] }[evento.key] ?? [0, 0];
    if (!dx && !dy) return;
    evento.preventDefault();
    aoMudar(moverImagem({ x, y, zoom }, dx, dy));
  }

  return (
    <div className={estilos.ajuste}>
      <button
        type="button"
        className={estilos.quadro}
        data-forma={forma}
        aria-label="Posição da imagem: arraste ou use as setas"
        aria-describedby={`${id}-posicao`}
        onKeyDown={setas}
        onPointerDown={(evento) => {
          gesto.current = { x: evento.clientX, y: evento.clientY, de: { x, y, zoom } };
          evento.currentTarget.setPointerCapture(evento.pointerId);
        }}
        onPointerMove={arrastar}
        onPointerUp={() => (gesto.current = null)}
        onPointerCancel={() => (gesto.current = null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a imagem está só no aparelho ou num endereço que expira. */}
        <img src={imagem.url} alt="" draggable={false} style={estiloDaImagem(imagem)} />
      </button>
      <div className={estilos.ajusteTextos}>
        <p id={`${id}-posicao`}>Arraste a imagem para escolher o pedaço que aparece.</p>
        <label>
          Zoom
          <input
            type="range"
            min={ZOOM_MINIMO}
            max={ZOOM_MAXIMO}
            step={0.05}
            value={zoom}
            aria-valuetext={`${zoom.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} vezes`}
            onChange={(evento) => aoMudar(mudarZoom({ x, y, zoom }, Number(evento.target.value)))}
          />
        </label>
      </div>
    </div>
  );
}
