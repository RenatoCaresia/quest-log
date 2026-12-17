"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/Botao";
import { ERRO_DE_BAIXAR } from "./mensagens";

/** Baixa o arquivo com tudo o que o app guarda de quem entrou (QL-12, /api/meus-dados). */
async function baixarMeusDados(): Promise<void> {
  const resposta = await fetch("/api/meus-dados");
  if (!resposta.ok) throw new Error("sem arquivo");
  const nome = /filename="([^"]+)"/.exec(resposta.headers.get("content-disposition") ?? "")?.[1];
  const endereco = URL.createObjectURL(await resposta.blob());
  const link = document.createElement("a");
  link.href = endereco;
  link.download = nome ?? "quest-log-meus-dados.json";
  link.click();
  URL.revokeObjectURL(endereco);
}

/** O botão, aqui e na janela de excluir, que oferece a cópia antes de apagar tudo. */
export function BaixarMeusDados({ baixar = baixarMeusDados }: { baixar?: () => Promise<void> }) {
  const [situacao, setSituacao] = useState<"pronto" | "baixado" | "falhou">("pronto");
  const [baixando, iniciar] = useTransition();

  function aoTocar() {
    setSituacao("pronto");
    iniciar(async () => {
      const deu = await baixar().then(
        () => true,
        () => false,
      );
      setSituacao(deu ? "baixado" : "falhou");
    });
  }

  return (
    <>
      <Botao variante="secundario" className="self-start" disabled={baixando} onClick={aoTocar}>
        {baixando ? "Preparando…" : "Baixar meus dados"}
      </Botao>
      <p role="status" className="m-0 text-item text-texto-2 empty:hidden">
        {situacao === "baixado" && "Arquivo baixado."}
      </p>
      {situacao === "falhou" && (
        <p role="alert" className="m-0 text-item text-filme">
          {ERRO_DE_BAIXAR}
        </p>
      )}
    </>
  );
}
