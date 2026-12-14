"use client";

import { useState } from "react";
import { ambienteDoNavegador, compartilharCard, ERRO_DO_CARD, type Ambiente } from "@/lib/story/compartilhar";

/**
 * O botão do card de story na ficha do item concluído (QL-09, docs/features/ql-09-compartilhar.feature):
 * "Compartilhar nos stories" no celular, que abre o menu do aparelho, e "Baixar o card do story"
 * no computador. O nome que se vê é o que o leitor de tela ouve: o outro fica escondido.
 */
export function CompartilharNosStories({ idNaFonte, titulo, ambiente }: { idNaFonte: string; titulo: string; ambiente?: () => Ambiente }) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");

  async function gerar() {
    // Um segundo toque, enquanto o card é gerado, não faz nada.
    if (gerando) return;
    setErro("");
    setGerando(true);
    const resultado = await compartilharCard(idNaFonte, titulo, (ambiente ?? ambienteDoNavegador)());
    setGerando(false);
    if (resultado === "falhou") setErro(ERRO_DO_CARD);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" className="botao botao-secundario" aria-disabled={gerando || undefined} onClick={gerar}>
        {gerando ? (
          "Gerando o card…"
        ) : (
          <>
            <span className="md:hidden">Compartilhar nos stories</span>
            <span className="hidden md:inline">Baixar o card do story</span>
          </>
        )}
      </button>
      <p role="status" className="sr-only">
        {gerando ? "Gerando o card…" : ""}
      </p>
      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
    </div>
  );
}
