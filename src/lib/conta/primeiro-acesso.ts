// O primeiro acesso (S2-01) do lado do app: o texto do contador e onde fica guardado quem
// pulou. As regras de quando ele aparece estão em src/domain/conta/primeiro-acesso.ts.
import { faltamNoPrimeiroAcesso, ITENS_DO_PRIMEIRO_ACESSO } from "@/domain/conta/primeiro-acesso";

/**
 * Quem escolheu "Agora não" fica marcado nos dados do usuário do Supabase (user_metadata),
 * e não numa tabela: vale em qualquer aparelho, e é a própria pessoa que pode mudar.
 */
export const CHAVE_DE_QUEM_PULOU = "pulou_primeiro_acesso";

export function pulouOPrimeiroAcesso(metadados: Record<string, unknown> | null | undefined): boolean {
  return metadados?.[CHAVE_DE_QUEM_PULOU] === true;
}

/** O contador do rodapé: "2 de 3 · falta 1", até não faltar nenhum ou um concluído liberar o Início. */
export function textoDoContador(itens: number, concluidos = 0): string {
  if (concluidos > 0 && faltamNoPrimeiroAcesso(itens) > 0) return "Pronto! Com um concluído, o Início já está liberado.";
  const faltam = faltamNoPrimeiroAcesso(itens);
  if (faltam === 0) return "Pronto! Não falta nenhum item.";
  return `${itens} de ${ITENS_DO_PRIMEIRO_ACESSO} · ${faltam === 1 ? "falta 1" : `faltam ${faltam}`}`;
}
