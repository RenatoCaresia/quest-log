// Os filtros do Backlog no endereço (QL-04, decisão de 06/12/2026): /backlog?midia=livro&status=
// concluido&favoritos=1&ano=2026. Assim, eles continuam ligados na volta da página do item.
import { SEM_FILTROS, type FiltrosDoBacklog } from "@/domain/backlog/filtros";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";

const MIDIAS: readonly Midia[] = ["filme", "serie", "jogo", "livro"];

/** Os filtros que o endereço pede. Sem status, a lista é a entrada. Links antigos só com ano abrem a estante. */
export function filtrosDoEndereco(parametros: Pick<URLSearchParams, "get">): FiltrosDoBacklog {
  const midia = parametros.get("midia");
  const status = parametros.get("status");
  const valor = parametros.get("ano");
  const ano = valor !== null && /^\d{4}$/.test(valor) ? Number(valor) : null;
  const secao = STATUS.includes(status as StatusDoItem) ? (status as StatusDoItem) : ano === null ? "quero" : "concluido";
  return {
    midia: MIDIAS.includes(midia as Midia) ? (midia as Midia) : SEM_FILTROS.midia,
    status: secao,
    soFavoritos: parametros.get("favoritos") === "1",
    ano: secao === "concluido" ? ano : null,
  };
}

/** A parte "?…" do endereço com esses filtros, sempre na mesma ordem; vazia sem filtro nenhum. */
export function consultaDosFiltros(filtros: FiltrosDoBacklog): string {
  const parametros = new URLSearchParams();
  if (filtros.midia) parametros.set("midia", filtros.midia);
  if (filtros.status) parametros.set("status", filtros.status);
  if (filtros.soFavoritos) parametros.set("favoritos", "1");
  if (filtros.status === "concluido" && filtros.ano !== null) parametros.set("ano", String(filtros.ano));
  const consulta = parametros.toString();
  return consulta ? `?${consulta}` : "";
}

/** Na navegação do Backlog a seção inicial já é implícita. As Quests podem pedir "quero" explicitamente. */
export function consultaDaSecao(filtros: FiltrosDoBacklog): string {
  return consultaDosFiltros(filtros.status === "quero" ? { ...filtros, status: null, ano: null } : filtros);
}
