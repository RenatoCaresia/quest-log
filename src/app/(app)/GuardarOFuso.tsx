"use client";

import { useEffect } from "react";

/**
 * Manda o fuso do navegador para a conta sempre que o app abre (QL-06): ao entrar, e de novo
 * se a pessoa viajou. O servidor só grava quando ele mudou. Se o pedido falhar, fica o fuso de
 * antes, ou o de São Paulo: no máximo, uma data perto da meia-noite cai no dia vizinho.
 */
export function GuardarOFuso() {
  useEffect(() => {
    const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
    fetch("/api/fuso", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fuso }),
    }).catch(() => {});
  }, []);
  return null;
}
