/** As duas grafias válidas do mesmo ISBN. O prefixo 979 não tem versão de dez dígitos. */
export function formatosDoIsbn(valor: string): string[] {
  const codigo = valor.replace(/[\s-]/g, "").toUpperCase();
  if (!/^(?:\d{9}[\dX]|97[89]\d{10})$/.test(codigo)) return [];
  const base = codigo.length === 10 ? "978" + codigo.slice(0, 9) : codigo.slice(0, 12);
  const soma = [...base].reduce((total, n, i) => total + Number(n) * (i % 2 ? 3 : 1), 0);
  const longo = base + ((10 - soma % 10) % 10);
  if (base.startsWith("979")) return codigo === longo ? [longo] : [];

  const nove = base.slice(3);
  const peso = [...nove].reduce((total, n, i) => total + Number(n) * (10 - i), 0);
  const digito = (11 - peso % 11) % 11;
  const curto = nove + (digito === 10 ? "X" : digito);
  return codigo === longo || codigo === curto ? [longo, curto] : [];
}
