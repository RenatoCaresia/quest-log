import { Painel } from "@/app/obra/avaliacoes/Painel";
import { Icone } from "@/components/Icone";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { buscarItem } from "@/lib/backlog/servidor";
import { questsDesfeitasAoDesmarcar } from "@/lib/quests/servidor";
import { metaDesfeitaAoDesmarcar } from "@/lib/quests/servidor-das-metas";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { CapaVhs } from "../../busca/CapaVhs";
import { EsqueletoDaFicha } from "../../esqueletos";
import { LembrarMudanca } from "../AvisoDaVolta";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { Coracao } from "../Coracao";

import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { ConcluirEAvaliar } from "./Concluir";
import { LinhaDoStatus } from "./LinhaDoStatus";
import { MudarStatus } from "./MudarStatus";
import { inicial, type DadosDaFicha } from "./diario-da-conta";
import { CadernoDaObra } from "./CadernoDaObra";
import { CabecalhoDaObra, Sobre } from "./Sobre";
import { Diario } from "./Diario";
import { ResumoDaObra } from "./ResumoDaObra";
import estilos from "./Ficha.module.css";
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
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-6">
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
  const [item, identidade] = await Promise.all([buscarItem(supabase, id), supabase.auth.getClaims()]);
  const conta = identidade.data?.claims.sub;
  if (item === "falhou") {
    return <p role="alert" className="aviso-da-busca m-0">Não deu para abrir o item agora. Recarregue a página.</p>;
  }
  if (!item || !conta) notFound();

  // Concluído, desmarcar pode desfazer quests e a meta do ano: a pergunta conta o XP delas (QL-07).
  const agora = new Date();
  const [questsDesfeitas, metaDesfeita, dados, sessoes] = await Promise.all([
    item.status === "concluido" ? questsDesfeitasAoDesmarcar(supabase, item.id, agora) : [],
    item.status === "concluido" ? metaDesfeitaAoDesmarcar(supabase, item.id, agora) : null,
    supabase.from("itens_do_backlog").select("diario,atividade_da_ficha")
      .eq("id_na_fonte", item.id).eq("adicionado_em", item.adicionadoEm).maybeSingle(),
    supabase.rpc("repeticoes_da_ficha", { obra: item.id, inclusao: item.adicionadoEm }),
  ]);
  const dadosDaFicha: DadosDaFicha | null = dados.error || !dados.data ? null : {
    diario: dados.data.diario ?? inicial,
    atividades: dados.data.atividade_da_ficha ?? [],
    repeticoes: sessoes.data ?? [],
  };
  const info = INFO_DAS_MIDIAS[item.midia];
  const luz = { filme: "#80b4d4", serie: "#d6a734", jogo: "#99bcc5", livro: "#358aff" }[item.midia];

  return (
    <article className={`pagina-do-item chegou ${estilos.ficha}`} style={{ "--cor-da-midia": info.cor, "--luz": luz } as CSSProperties}>
      {/* Mudou de status agora, por qualquer caminho: o Backlog ou o Início avisam na volta. */}
      <LembrarMudanca titulo={item.titulo} status={item.status} />
      <div className={`pagina-do-item-capa ${estilos.capa}`}>
        <CapaVhs resultado={item} />
      </div>
      <div className="pagina-do-item-topo">
        <p className="m-0 flex items-center gap-2 text-rotulo font-bold tracking-[3px] uppercase" style={{ color: info.cor }}>
          <IconeDaMidia midia={item.midia} tamanho={18} /> {info.nome}
        </p>
        <div className="flex items-start justify-between gap-1">
          <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] [overflow-wrap:anywhere] md:text-titulo md:tracking-[-1px]">
            {item.titulo}
          </h1>
          <Coracao idNaFonte={item.id} titulo={item.titulo} favorito={item.favorito} tamanho={38} className="coracao-da-ficha" />
        </div>
        <Suspense fallback={
          <Esqueleto className="flex flex-col gap-2">
            <Bloco largura="62%" altura={20} />
            <Bloco largura="48%" altura={16} />
            <Bloco largura="45%" altura={16} />
          </Esqueleto>
        }>
          <CabecalhoDaObra item={item} />
        </Suspense>
      </div>
      <CadernoDaObra key={JSON.stringify([conta, item.id, item.adicionadoEm])} conta={conta} item={item} dados={dadosDaFicha} falhaSessoes={!!sessoes.error}>
        <div className="pagina-do-item-corpo">
          <Suspense fallback={
            <Esqueleto className="flex min-h-11 flex-col gap-3">
              <Bloco largura="72%" altura={16} />
              <Bloco largura={112} altura={16} />
            </Esqueleto>
          }>
            <Sobre id={item.id} midia={item.midia} titulo={item.titulo} />
          </Suspense>
          <AvisoDeXpDaPagina>
            <Progresso item={item} status={<LinhaDoStatus item={item} />} />
            <ResumoDaObra item={item} />
            {item.status !== "concluido" && <Link href={"/quests/conjunto?obra=" + encodeURIComponent(item.id)}
              prefetch={false} className="link-do-inicio"><Icone nome="grupo" tamanho={17} />Criar quest com amigos</Link>}
            <ConcluirEAvaliar item={item} />
            <MudarStatus item={item} questsDesfeitas={questsDesfeitas} metaDesfeita={metaDesfeita} />
          </AvisoDeXpDaPagina>
        </div>
        <Painel obra={item} conta={conta} favorito={item.favorito} semCompartilhar={item.status === "concluido"} />
        <Diario item={item} />
      </CadernoDaObra>
    </article>
  );
}
