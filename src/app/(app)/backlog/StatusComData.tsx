"use client";

import { textoDoStatus } from "@/domain/backlog/texto-do-status";
import { rotuloDoItem, type ItemDoBacklog } from "@/lib/backlog/lista";
import { useFuso } from "@/lib/fuso";

type Item = Pick<ItemDoBacklog, "status" | "midia" | "statusDesde">;

export function useTextoDoStatus(item: Item): string {
  const fuso = useFuso();
  return textoDoStatus({ status: item.status, midia: item.midia, desde: new Date(item.statusDesde) }, { agora: new Date(), fuso });
}

/**
 * "Lendo · desde 12 de novembro", no fuso de quem usa (QL-04). Com `emDuasPartes`, o nome do
 * status e a data ficam em elementos separados, para o card pôr a data embaixo do rótulo.
 */
export function StatusComData({ item, emDuasPartes = false }: { item: Item; emDuasPartes?: boolean }) {
  const texto = useTextoDoStatus(item);
  if (!emDuasPartes) return <>{texto}</>;
  const [nome, data] = texto.split(" · ");
  return (
    <>
      <span className="status-com-data-nome">{nome}</span>
      <span className="status-com-data-data">{data}</span>
    </>
  );
}

/** O nome do item para o leitor de tela, com o mesmo status com data que o card mostra. */
export function RotuloComData({ item }: { item: ItemDoBacklog }) {
  return <>{rotuloDoItem(item, useTextoDoStatus(item))}</>;
}
