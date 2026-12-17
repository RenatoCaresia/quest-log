import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { buscarItem } from "@/lib/backlog/servidor";
import { questsDesfeitasAoDesmarcar } from "@/lib/quests/servidor";
import { metaDesfeitaAoDesmarcar } from "@/lib/quests/servidor-das-metas";
import { detalheDaCapa, linhaDoTituloOriginal } from "@/lib/busca/tela";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { CapaVhs } from "../../busca/CapaVhs";
import { EsqueletoDaFicha } from "../../esqueletos";
import { LembrarMudanca } from "../AvisoDaVolta";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { Coracao } from "../Coracao";
import { StatusComData } from "../StatusComData";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { ConcluirEAvaliar } from "./Concluir";
import { MudarStatus } from "./MudarStatus";
import { LinhaDaNotaDoPublico, NotaDoPublico } from "./NotaDoPublico";
import { Progresso } from "./Progresso";
import { LinkDoBacklog, VoltarAoBacklog } from "./VoltarAoBacklog";

export const metadata: Metadata = { title: "Item · Quest Log" };

// Uma rota com parâmetro não sabe o endereço na hora do build, e a barra do app lê o endereço
// (usePathname) para acender a fita. Esta página depende inteira dos dados de quem entrou, sem
// um esqueleto estático útil, então ela espera o servidor, em vez de pôr a barra de todas as
// telas num Suspense. Ver https://nextjs.org/docs/messages/blocking-prerender-client-hook
export const instant = false;

/**
 * A página de um item do backlog (QL-04): onde o status muda, a nota é dada e o coração marca.
 * Livros e séries têm também o progresso (QL-10).
 */
export default function PaginaDoItem({ params }: PageProps<"/backlog/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6">
      {/* Sem os filtros enquanto o endereço não é lido, e com eles logo depois. */}
      <Suspense fallback={<LinkDoBacklog />}>
        <VoltarAoBacklog />
      </Suspense>
      <Suspense fallback={<EsqueletoDaFicha />}>
        <ItemDeQuemEntrou params={params} />
      </Suspense>
    </div>
  );
}

/** O item vem do banco, com a sessão de quem entrou: o de outra pessoa nem aparece (RLS). */
async function ItemDeQuemEntrou({ params }: Pick<PageProps<"/backlog/[id]">, "params">) {
  await connection();
  const { id } = await params;
  const supabase = await criarClienteDoServidor();
  const item = await buscarItem(supabase, id);
  if (item === "falhou") {
    return <p role="alert" className="aviso-da-busca m-0">Não deu para abrir o item agora. Recarregue a página.</p>;
  }
  if (!item) notFound();

  // Concluído, desmarcar pode desfazer quests e a meta do ano: a pergunta conta o XP delas (QL-07).
  const agora = new Date();
  const [questsDesfeitas, metaDesfeita] =
    item.status === "concluido"
      ? await Promise.all([questsDesfeitasAoDesmarcar(supabase, item.id, agora), metaDesfeitaAoDesmarcar(supabase, item.id, agora)])
      : [[], null];
  const info = INFO_DAS_MIDIAS[item.midia];
  const detalhe = detalheDaCapa(item);
  const original = linhaDoTituloOriginal(item);
  return (
    <article className="pagina-do-item chegou" style={{ "--cor-da-midia": info.cor } as CSSProperties}>
      {/* Mudou de status agora, por qualquer caminho: o Backlog ou o Início avisam na volta. */}
      <LembrarMudanca titulo={item.titulo} status={item.status} />
      <div className="pagina-do-item-capa">
        <CapaVhs resultado={item} />
      </div>
      <div className="pagina-do-item-topo">
        <p className="m-0 text-rotulo font-bold tracking-[3px] uppercase" style={{ color: info.cor }}>
          {info.nome}
        </p>
        <div className="flex items-start justify-between gap-2">
          <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] [overflow-wrap:anywhere] md:text-titulo md:tracking-[-1px]">
            {item.titulo}
          </h1>
          <Coracao idNaFonte={item.id} titulo={item.titulo} favorito={item.favorito} />
        </div>
        {detalhe && <p className="m-0 text-corpo text-texto-2">{detalhe}</p>}
        {original && <p className="m-0 text-detalhe [overflow-wrap:anywhere] text-texto-2">{original}</p>}
        {/* A nota do público vem da fonte, à parte da "Sua nota": a ficha não espera por ela. */}
        <Suspense fallback={<LinhaDaNotaDoPublico nota="buscando" midia={item.midia} />}>
          <NotaDoPublico id={item.id} midia={item.midia} />
        </Suspense>
      </div>
      {/* No celular, tudo daqui em diante fica embaixo da capa, com a largura toda. */}
      <div className="pagina-do-item-corpo">
        {/* A nota, o status e concluir mostram o XP que deram ou tiraram no mesmo aviso (QL-05). */}
        <AvisoDeXpDaPagina>
          {/* A página do livro, logo abaixo do título, ou o último episódio visto da série, com o
              próximo a um toque (QL-10, versão B). O status fica no meio. */}
          <Progresso
            item={item}
            status={
              <p className="m-0 text-item font-bold">
                <StatusComData item={item} />
              </p>
            }
          />
          {/* Em andamento, o "Marcar como …", que pergunta antes; concluído, a nota, opcional
              (docs/features/ql-04-concluir-e-avaliar.feature). */}
          <ConcluirEAvaliar item={item} />
          <MudarStatus item={item} questsDesfeitas={questsDesfeitas} metaDesfeita={metaDesfeita} />
        </AvisoDeXpDaPagina>
      </div>
    </article>
  );
}
