export type ProblemaDoEmailNovo = "vazio" | "invalido" | "e-o-atual";

/** Só o formato: quem diz se o e-mail existe é o link que chega nele. */
const FORMATO_DE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** O que impede trocar o e-mail da conta, antes de pedir a senha e mandar os links (QL-12). */
export function problemaDoEmailNovo(novo: string, atual: string): ProblemaDoEmailNovo | null {
  const digitado = novo.trim();
  if (digitado === "") return "vazio";
  if (!FORMATO_DE_EMAIL.test(digitado)) return "invalido";
  return digitado.toLowerCase() === atual.trim().toLowerCase() ? "e-o-atual" : null;
}
