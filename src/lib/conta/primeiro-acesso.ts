// O primeiro acesso (S2-01) do lado do app: o texto do contador e onde fica guardado quem
// pulou. As regras de quando ele aparece estão em src/domain/conta/primeiro-acesso.ts.

/**
 * Quem escolheu "Agora não" fica marcado nos dados do usuário do Supabase (user_metadata),
 * e não numa tabela: vale em qualquer aparelho, e é a própria pessoa que pode mudar.
 */
export const CHAVE_DE_QUEM_PULOU = "pulou_primeiro_acesso";

export function pulouOPrimeiroAcesso(metadados: Record<string, unknown> | null | undefined): boolean {
  return metadados?.[CHAVE_DE_QUEM_PULOU] === true;
}

/** Quantidade real, sem sugerir que é obrigatório escolher três obras. */
export function textoDoContador(itens: number): string {
  return `${itens} na estante`;
}
