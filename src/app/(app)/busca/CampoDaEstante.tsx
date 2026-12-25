"use client";

import { useId, type KeyboardEvent } from "react";
import { useBuscaDoApp, useCampoDaBusca } from "../BuscaDoApp";
import { focarNaLinhaEmDestaque, ID_DO_CAMPO_DO_COMPUTADOR, LupaComEco, NOME_DO_CAMPO } from "./PecasDaBusca";

type Props = {
  /** A página aberta é a da Busca. */
  atual: boolean;
  /** O campo aparece aceso: na Busca e na página de um título que ela abriu. */
  marcado?: boolean;
};

/**
 * O campo de busca da barra do computador (QL-02). Clicar nele, digitar ou apertar Enter abre a
 * página da Busca; passar por ele com o Tab, não. Na página, a seta para baixo leva à lista, o
 * Enter busca sem esperar e o Esc fecha (docs/features/ql-02-busca.feature, 15/12/2026).
 */
export function CampoDaEstante({ atual, marcado = atual }: Props) {
  const busca = useBuscaDoApp();
  const campo = useCampoDaBusca();
  const idDaDica = useId();

  function abrir() {
    if (!atual) busca?.abrir();
  }

  function tecla(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === "Enter") {
      abrir();
      busca?.confirmar();
    }
    if (!atual) return;
    if (evento.key === "Escape") {
      // Sem isso, o Esc do campo de busca só apagaria o que foi digitado.
      evento.preventDefault();
      busca?.fechar();
    }
    if (evento.key === "ArrowDown" && focarNaLinhaEmDestaque()) evento.preventDefault();
  }

  return (
    <label className="campo-de-busca" data-atual={marcado || undefined}>
      <LupaComEco />
      <input
        ref={campo}
        id={ID_DO_CAMPO_DO_COMPUTADOR}
        type="search"
        enterKeyHint="search"
        aria-label={NOME_DO_CAMPO}
        aria-describedby={idDaDica}
        placeholder={NOME_DO_CAMPO}
        autoComplete="off"
        onClick={abrir}
        onChange={(evento) => {
          busca?.digitar(evento.target.value);
          if (evento.target.value) abrir();
        }}
        onKeyDown={tecla}
      />
      <span id={idDaDica} className="sr-only">
        A busca começa a partir de 2 letras.
      </span>
    </label>
  );
}
