"use client";

import { useOptimistic, useState, useTransition } from "react";
import { marcarFavoritoDoItem } from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";

type Props = {
  idNaFonte: string;
  titulo: string;
  favorito: boolean;
  /** No app, a Server Action; nos testes, de mentira. */
  marcar?: typeof marcarFavoritoDoItem;
  /** 22 px no card, ao lado de um texto pequeno; na ficha, maior, ao lado do título (17/12/2026). */
  tamanho?: number;
  className?: string;
};

const CAMINHO = "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z";

/**
 * O coração dos favoritos (QL-04), no card e na página do item. Responde na hora; se o
 * servidor não gravar, volta ao que era e avisa. O favorito acende como um letreiro neon
 * (docs/identidade-visual.md); quem pede menos movimento vê o coração já aceso.
 */
export function Coracao({ idNaFonte, titulo, favorito, marcar = marcarFavoritoDoItem, tamanho = 22, className = "" }: Props) {
  const [mostrado, mostrar] = useOptimistic(favorito);
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  const [acabouDeAcender, setAcabouDeAcender] = useState(false);

  function alternar() {
    const quer = !mostrado;
    setErro("");
    setAcabouDeAcender(quer);
    iniciar(async () => {
      await gravarNaFicha(async () => {
        mostrar(quer);
        const resposta = await marcar(idNaFonte, quer);
        if (resposta.erro) setErro(resposta.erro);
        return !resposta.erro;
      });
    });
  }

  return (
    <>
      <button
        type="button"
        className={`coracao ${className}`}
        aria-pressed={mostrado}
        aria-label={`Favorito: ${titulo}`}
        data-acendendo={(mostrado && acabouDeAcender) || undefined}
        onClick={alternar}
      >
        <svg aria-hidden="true" width={tamanho} height={tamanho} viewBox="0 0 24 24" strokeLinejoin="round">
          <path d={CAMINHO} />
        </svg>
      </button>
      <span role="status" className="sr-only">
        {erro}
      </span>
    </>
  );
}
