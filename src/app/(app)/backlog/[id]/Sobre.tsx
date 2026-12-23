import { cacheLife } from "next/cache";
import { Icone } from "@/components/Icone";
import { consultarDetalhes, type Detalhes } from "@/lib/backlog/detalhes-da-ficha";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { linhaDoTituloOriginal } from "@/lib/busca/tela";
import type { Midia } from "@/lib/busca/resultado";
import { ambienteDaNota, LinhaDaNotaDoPublico, NotaDoPublico } from "./NotaDoPublico";
import estilos from "./Ficha.module.css";

const SOBRE = { filme: "Sobre o filme", serie: "Sobre a série", jogo: "Sobre o jogo", livro: "Sobre o livro" };

async function catalogo(id: string, midia: Midia): Promise<{ dados: Detalhes; nota?: number | null }> {
  "use cache";
  try {
    const dados = await consultarDetalhes(id, midia, { ...ambienteDaNota(), GOOGLE_BOOKS_API_KEY: process.env.GOOGLE_BOOKS_API_KEY });
    cacheLife("hours");
    return dados;
  } catch {
    // A nota simples ainda pode estar disponível se falhar a consulta ampliada.
    cacheLife("seconds");
    return { dados: { creditos: [] } };
  }
}

export async function CabecalhoDaObra({ item }: { item: Pick<ItemDoBacklog, "id" | "midia" | "tituloOriginal" | "ano" | "autoria"> & Partial<Pick<ItemDoBacklog, "progresso">> }) {
  const { id, midia, progresso } = item;
  const { dados, nota } = await catalogo(id, midia);
  const autoria = [item.autoria || dados.autoria, item.ano].filter(Boolean).join(" · ");
  const paginas = progresso?.midia === "livro" && progresso.totalDePaginas;
  const complemento = paginas ? paginas.toLocaleString("pt-BR") + " páginas" : dados.complemento;
  const original = linhaDoTituloOriginal(item);
  return (
    <>
      {autoria && <p>{autoria}</p>}
      {original && <p className="text-detalhe text-texto-2">{original}</p>}
      {complemento && <p className="text-texto-2">{complemento}</p>}
      {nota === undefined ? <NotaDoPublico id={id} midia={midia} /> : <LinhaDaNotaDoPublico nota={nota} midia={midia} />}
    </>
  );
}

export async function Sobre({ id, midia, titulo }: { id: string; midia: Midia; titulo: string }) {
  const { dados } = await catalogo(id, midia);
  const creditos = dados.creditos.filter(([campo, valor]) => campo !== "Título original" || valor !== titulo);
  const expandir = dados.resumo || dados.trailer || creditos.length > 0;
  if (!expandir && !dados.generos) return null;
  return (
    <div className={estilos.dados}>
      {dados.generos && <p className="text-texto-2">{dados.generos}</p>}
      {expandir && (
        <details>
          <summary className={estilos.link}>{SOBRE[midia]}<Icone nome="abrir" tamanho={16} /></summary>
          {dados.resumo && <p>{dados.resumo}</p>}
          {creditos.length > 0 && (
            <dl>{creditos.map(([nome, valor]) => (
              <div key={nome}><dt>{nome}</dt> <dd>{valor}</dd></div>
            ))}</dl>
          )}
          {dados.trailer && <a className={estilos.link} href={dados.trailer} target="_blank" rel="noreferrer">Assistir ao trailer no YouTube</a>}
        </details>
      )}
    </div>
  );
}
