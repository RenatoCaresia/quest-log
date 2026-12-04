"use server";

// As Server Actions do backlog, que a tela chama. Cada uma é um endpoint público do app:
// a sessão vem dos cookies, e o banco recusa o que não for da própria pessoa.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { ResultadoDeAdicionar } from "./adicionar";
import { adicionar, tirar } from "./servidor";

export async function adicionarAoBacklog(
  resultado: ResultadoDaBusca,
): Promise<{ resultado: ResultadoDeAdicionar; status?: StatusDoItem }> {
  return adicionar(await criarClienteDoServidor(), resultado);
}

export async function tirarDoBacklog(idNaFonte: string): Promise<boolean> {
  return tirar(await criarClienteDoServidor(), idNaFonte);
}
