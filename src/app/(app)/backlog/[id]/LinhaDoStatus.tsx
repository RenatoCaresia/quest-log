"use client";

import { useState } from "react";
import { nomeDoStatus } from "@/domain/backlog/status";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { useTextoDoStatus } from "../StatusComData";
import { useXpDaFicha } from "./AvisoDeXp";

/**
 * O status com a data na ficha: "Lendo · desde 12 de novembro" (QL-04). Ao escolher outro na fileira,
 * a linha muda na hora, com "salvando…" no lugar da data, que só o servidor sabe; se ele recusar, ela
 * volta (documento de ajustes de UX, 17/12/2026). A troca tem movimento; abrir a ficha, não.
 */
export function LinhaDoStatus({ item }: { item: Pick<ItemDoBacklog, "status" | "midia" | "statusDesde"> }) {
  const { destino } = useXpDaFicha();
  const gravado = useTextoDoStatus(item);
  const status = destino ?? item.status;
  const [anterior, setAnterior] = useState(status);
  const [mudou, setMudou] = useState(false);
  if (status !== anterior) {
    setAnterior(status);
    setMudou(true);
  }
  return (
    // A chave nova faz o navegador tocar a animação a cada troca.
    <p key={status} className="linha-do-status" data-mudou={mudou || undefined}>
      {destino ? `${nomeDoStatus(destino, item.midia)} · salvando…` : gravado}
    </p>
  );
}
