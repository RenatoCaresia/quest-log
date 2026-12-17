export type ProblemaDoEmailNovo = "vazio" | "invalido" | "e-o-atual";

/** O que impede trocar o e-mail da conta, antes de pedir a senha e mandar os links (QL-12). */
export function problemaDoEmailNovo(novo: string, atual: string): ProblemaDoEmailNovo | null {
  return novo === atual ? null : "vazio";
}
