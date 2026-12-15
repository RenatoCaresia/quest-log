import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { precisaDoPrimeiroAcesso } from "@/domain/conta/primeiro-acesso";
import { anosDaNovaMeta } from "@/domain/quests/metas";
import { contarBacklog, contarConcluidos, contarQuero, listarEmAndamento } from "@/lib/backlog/servidor";
import { pulouOPrimeiroAcesso } from "@/lib/conta/primeiro-acesso";
import { fusoDaConta } from "@/lib/conta/servidor";
import { retroativasParaAvisar } from "@/lib/conquistas/servidor";
import { avisoDasRetroativas } from "@/lib/conquistas/tela";
import { questsNoInicio, resumoDoInicio } from "@/lib/inicio/quests-e-resumo";
import { arranjoDoInicio, EM_ANDAMENTO_NO_INICIO } from "@/lib/inicio/tela";
import { numerosDeQuemEntrou } from "@/lib/perfil/servidor";
import { xpTotal } from "@/lib/progressao/servidor";
import { questsDeQuemEntrou } from "@/lib/quests/servidor";
import { metasDeQuemEntrou, paginasLidasNosAnos } from "@/lib/quests/servidor-das-metas";
import { questsNaTela } from "@/lib/quests/tela";
import { metasNaTela } from "@/lib/quests/tela-das-metas";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { AvisoDaVolta } from "../backlog/AvisoDaVolta";
import { AvisoDasRetroativas } from "./AvisoDasRetroativas";
import { EmAndamentoNoInicio } from "./EmAndamentoNoInicio";
import { QuestsNoInicio } from "./QuestsNoInicio";
import { ResumoNoInicio } from "./ResumoNoInicio";
import { SeuNivel } from "./SeuNivel";

export const metadata: Metadata = { title: "Início · Quest Log" };

export default function PaginaInicio() {
  return (
    <div className="pagina-do-inicio mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Início</h1>
      {/* "Matrix foi para Concluídos", uma vez só, na volta da ficha: junto do "Nada em andamento",
          se era o último. */}
      <AvisoDaVolta />
      <Suspense fallback={<p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}>
        <InicioDeQuemEntrou />
      </Suspense>
    </div>
  );
}

/**
 * Antes do Início, o primeiro acesso (S2-01): quem tem menos de 3 itens, nenhum concluído, e
 * não pulou vai para lá. Só este caminho desvia; o Backlog e a Busca abrem direto. Depois, o Início
 * em lista (QL-08, docs/features/ql-08-inicio-e-perfil.feature): o que está em andamento, as quests,
 * o nível e o resumo, numa coluna no celular e em duas no computador.
 */
async function InicioDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const agora = new Date();
  // getUser, e não getClaims: o "Agora não" muda os dados do usuário, e o token só traz os
  // dados novos quando é renovado. Ler do Supabase evita mandar a pessoa de volta.
  const [{ data }, itens, concluidos, quero, emAndamento, xp, retroativas, fuso] = await Promise.all([
    supabase.auth.getUser(),
    contarBacklog(supabase),
    contarConcluidos(supabase),
    contarQuero(supabase),
    listarEmAndamento(supabase, EM_ANDAMENTO_NO_INICIO),
    xpTotal(supabase),
    retroativasParaAvisar(supabase),
    fusoDaConta(supabase),
  ]);
  const pulou = pulouOPrimeiroAcesso(data.user?.user_metadata);

  // Se o banco não respondeu, o Início abre: melhor do que prender a pessoa num desvio.
  if (itens !== null && concluidos !== null && precisaDoPrimeiroAcesso({ itens, concluidos, pulou })) redirect("/primeiro-acesso");

  // As quests e as metas ativas e os números do resumo, no fuso da conta.
  const relogio = { agora, fuso };
  const [quests, metas, numeros] = await Promise.all([questsDeQuemEntrou(supabase, agora), metasDeQuemEntrou(supabase, agora), numerosDeQuemEntrou(supabase, relogio)]);
  const [anoDeHoje] = anosDaNovaMeta(relogio);
  let naTela = null;
  if (quests !== null && metas !== null) {
    // As páginas lidas no ano, para a meta de livros: os números do resumo já as trazem.
    const paginas = numeros !== null ? new Map([[numeros.ano, numeros.progresso.noAno.paginas]]) : await paginasLidasNosAnos(supabase, [anoDeHoje], fuso);
    naTela = questsNoInicio(questsNaTela(quests, relogio).ativas, metasNaTela(metas.metas, metas.itens, paginas, relogio), anoDeHoje);
  }
  const resumo = numeros === null ? null : resumoDoInicio(numeros);
  const arranjo = arranjoDoInicio(emAndamento?.length ?? 0, naTela?.length ?? 0);

  // As conquistas que o acerto deu a quem já cumpria as regras, uma vez só (QL-06).
  const aviso = avisoDasRetroativas(retroativas);

  return (
    <>
      {aviso && <AvisoDasRetroativas aviso={aviso} />}
      <div className="inicio-em-lista" data-quests={arranjo.quests} data-resumo-no-nivel={(arranjo.resumoNoNivel && resumo !== null) || undefined}>
        <div className="inicio-andamento">
          {emAndamento === null ? (
            <p role="alert" className="aviso-da-busca m-0">
              Não deu para abrir o que está em andamento agora. Recarregue a página.
            </p>
          ) : emAndamento.length > 0 ? (
            <EmAndamentoNoInicio itens={emAndamento} />
          ) : itens === 0 ? (
            <Convite id="estante-vazia" titulo="Sua estante está vazia" texto="Encontre seu primeiro filme, série, jogo ou livro." href="/busca" botao="Buscar meu primeiro título" />
          ) : quero === 0 ? (
            <Convite id="nada-em-andamento" titulo="Nada em andamento" texto="Tudo em dia! Escolha outro título para começar." href="/busca" botao="Buscar outro título" />
          ) : (
            <Convite
              id="nada-em-andamento"
              titulo="Nada em andamento"
              texto="Você já tem títulos salvos em Quero. Escolha um para começar."
              href="/backlog?status=quero"
              botao="Escolher na estante"
            />
          )}
        </div>
        <div className="inicio-quests">
          {naTela === null ? (
            <p role="alert" className="aviso-da-busca m-0">
              Não deu para abrir as suas quests agora. Recarregue a página.
            </p>
          ) : (
            <QuestsNoInicio quests={naTela} />
          )}
        </div>
        <div className="inicio-nivel">{xp !== null && <SeuNivel xp={xp} resumo={arranjo.resumoNoNivel ? resumo : null} />}</div>
        <div className="inicio-resumo">
          {resumo === null ? (
            <p role="alert" className="aviso-da-busca m-0">
              Não deu para abrir o seu resumo agora. Recarregue a página.
            </p>
          ) : (
            <ResumoNoInicio numeros={resumo} />
          )}
        </div>
      </div>
    </>
  );
}

/** O que fazer quando não há nada em andamento: a estante vazia, ou sem nada começado. */
function Convite({ id, titulo, texto, href, botao }: { id: string; titulo: string; texto: string; href: string; botao: string }) {
  return (
    <section aria-labelledby={id} className="cartao-do-inicio convite-do-inicio">
      <h2 id={id} className="m-0 text-subtitulo font-bold">
        {titulo}
      </h2>
      <p className="m-0 text-corpo leading-[1.6] text-texto-2">{texto}</p>
      <Link href={href} className="botao botao-principal no-underline">
        {botao}
      </Link>
    </section>
  );
}
