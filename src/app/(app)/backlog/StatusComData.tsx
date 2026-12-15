"use client";

import { textoDoStatus } from "@/domain/backlog/texto-do-status";
import { rotuloDoItem, type ItemDoBacklog } from "@/lib/backlog/lista";
import { useFuso } from "@/lib/fuso";

type Item = Pick<ItemDoBacklog, "status" | "midia" | "statusDesde">;

export function useTextoDoStatus(item: Item): string {
  const fuso = useFuso();
  return textoDoStatus({ status: item.status, midia: item.midia, desde: new Date(item.statusDesde) }, { agora: new Date(), fuso });
}

/** "Lendo · desde 12 de novembro", no fuso de quem usa (QL-04). */
export function StatusComData({ item }: { item: Item }) {
  return <>{useTextoDoStatus(item)}</>;
}

/** Só a data, "desde 12 de novembro": no card, ela fica longe do nome do status. */
export function DataDoStatus({ item }: { item: Item }) {
  return <>{useTextoDoStatus(item).split(" · ")[1]}</>;
}

/** O nome do item para o leitor de tela, com o mesmo status com data que o card mostra. */
export function RotuloComData({ item }: { item: ItemDoBacklog }) {
  return <>{rotuloDoItem(item, useTextoDoStatus(item))}</>;
}
