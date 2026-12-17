"use client";

import { useEffect } from "react";

/**
 * Manda o fuso do navegador para a conta sempre que o app abre (QL-06): ao entrar, e de novo
 * se a pessoa viajou. O servidor só grava quando ele mudou. Se o pedido falhar, fica o fuso de
 * antes, ou o de São Paulo: no máximo, uma data perto da meia-noite cai no dia vizinho.
 *
 * Se o servidor responder que a sessão acabou (a senha foi trocada, ou a conta foi excluída em outro
 * aparelho), leva para a tela de entrar, num carregamento completo, que esquece as telas da conta.
 */
export function GuardarOFuso({ sairDaConta = irParaEntrar }: { sairDaConta?: () => void }) {
  useEffect(() => {
    const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
    fetch("/api/fuso", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fuso }),
    })
      .then((resposta) => {
        if (resposta.status === 401) sairDaConta();
      })
      .catch(() => {});
  }, [sairDaConta]);
  return null;
}

function irParaEntrar() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- o carregamento completo é de propósito.
  window.location.assign(`/entrar?proximo=${encodeURIComponent(window.location.pathname)}`);
}
