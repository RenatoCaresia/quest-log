import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";

export type Obra = Pick<ItemDoBacklog, "id" | "titulo" | "midia" | "ano" | "capa" | "autoria"> & {
  generos?: string;
  resumo?: string;
  minutos?: number;
};

export const tempos = ["Sem pressa", "Até 30 min", "Até 1 h", "Até 2 h"] as const;
export const climas = ["Tanto faz", "Leveza", "Aventura", "Reflexão", "Tensão", "Emoção"] as const;
export type Preferencias = { midia: Midia | null; tempo: typeof tempos[number]; clima: typeof climas[number] };
export const livres: Preferencias = { midia: null, tempo: "Sem pressa", clima: "Tanto faz" };
const limites = { "Até 30 min": 30, "Até 1 h": 60, "Até 2 h": 120 };

// Os catálogos devolvem gêneros em português ou inglês. Uma obra pode ter mais de um clima.
const pistas = {
  Leveza: /comedia|comedy|humor|famil|infantil|children|casual|animacao|animation|cozy/,
  Aventura: /aventur|adventure|acao|action|fantas|ficcao cientifica|science fiction|sci-fi|rpg|role.playing|platform|explora/,
  Reflexão: /drama|ficcao cientifica|science fiction|sci-fi|document|biograf|biograph|histori|philosoph|filosof|puzzle|strategy|distopi|dystopi/,
  Tensão: /suspense|thriller|mister|mystery|crime|policial|horror|terror|survival|guerra|warfare/,
  Emoção: /drama|romance|romantic|famil|biograf|biograph|traged|amizade|friendship|coming.of.age/,
};

export function combina(obra: Obra, { midia, tempo, clima }: Preferencias) {
  if (midia && obra.midia !== midia) return false;
  // Ler e jogar permitem sessões livres. Não presumir a duração de filmes ou episódios.
  if (tempo !== "Sem pressa" && (obra.midia === "filme" || obra.midia === "serie")) {
    if (!obra.minutos || obra.minutos <= 0 || obra.minutos > limites[tempo]) return false;
  }
  if (clima === "Tanto faz") return true;
  const texto = (obra.generos || obra.resumo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return pistas[clima].test(texto);
}

export function duracao(obra: Obra, tempo: Preferencias["tempo"]) {
  if (obra.midia === "livro" || obra.midia === "jogo") {
    if (tempo === "Sem pressa") return null;
    return (obra.midia === "livro" ? "Ler " : "Jogar ") + tempo.toLowerCase();
  }
  if (!obra.minutos || obra.minutos <= 0) return null;
  const horas = Math.floor(obra.minutos / 60);
  const minutos = obra.minutos % 60;
  const total = [horas && horas + " h", minutos && minutos + " min"].filter(Boolean).join(" ");
  return obra.midia === "serie" ? total + " por episódio" : total;
}

/** A última obra da rodada não pode ser a primeira da próxima se houver outra. */
export function sortear(opcoes: Obra[], vistas: Obra[]) {
  const ineditas = opcoes.filter(obra => !vistas.includes(obra));
  const lote = ineditas.length ? ineditas : opcoes.filter(obra => obra !== vistas.at(-1));
  const obra = lote[Math.floor(Math.random() * lote.length)] ?? opcoes[0];
  return ineditas.length ? [...vistas, obra] : [obra];
}
