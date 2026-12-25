// O conteúdo não sai desta aba. Uma edição antiga não pode reaparecer em uma nova avaliação.
export type Rascunho = { texto: string; nota: number; spoiler: boolean; gostei?: boolean };

export function chaveDoRascunho(conta: string, obra: string, avaliacao?: string) {
  return "ql:avaliacao:" + JSON.stringify([conta, obra, avaliacao]);
}

export function recuperar(chave: string): Rascunho | null {
  try {
    const valor = sessionStorage.getItem(chave);
    if (!valor) return null;
    const r = JSON.parse(valor);
    if (typeof r?.texto !== "string" || r.texto.length > 2500 || !Number.isInteger(r.nota) ||
        r.nota < 0 || r.nota > 10 || typeof r.spoiler !== "boolean" ||
        (r.gostei !== undefined && typeof r.gostei !== "boolean")) return null;
    return r;
  } catch {
    return null;
  }
}

export function guardar(chave: string, valor: Rascunho | null): boolean {
  try {
    if (valor) sessionStorage.setItem(chave, JSON.stringify(valor));
    else sessionStorage.removeItem(chave);
    return true;
  } catch {
    // Sem espaço ou com o armazenamento bloqueado, o editor e a proteção de saída continuam ativos.
    return false;
  }
}
