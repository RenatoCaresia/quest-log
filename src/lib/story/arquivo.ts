/** "quest-log-interestelar.png": o título sem acentos, em minúsculas, com hífens (QL-09). */
export function nomeDoArquivo(titulo: string): string {
  const limpo = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `quest-log-${limpo || "card"}.png`;
}
