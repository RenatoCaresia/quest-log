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
import { questsNoInicio } from "@/lib/inicio/quests-e-resumo";
import { EM_ANDAMENTO_NO_INICIO } from "@/lib/inicio/tela";
import { itensSemAviso } from "@/lib/perfil/itens";
import { xpTotal } from "@/lib/progressao/servidor";
import { questsDeQuemEntrou } from "@/lib/quests/servidor";
import { metasDeQuemEntrou, paginasLidasNosAnos } from "@/lib/quests/servidor-das-metas";
import { questsNaTela } from "@/lib/quests/tela";
import { metasNaTela } from "@/lib/quests/tela-das-metas";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { AvisoDaVolta } from "../backlog/AvisoDaVolta";
import { AvisosDosItens } from "../perfil/NovoNoPerfil";
import { CabecalhoDoInicio, EsperaDoInicio } from "./CabecalhoDoInicio";
import estilos from "./Inicio.module.css";
import { lerPessoal } from "./amigos/acoes";
import { Social } from "./amigos/Social";
import { EmAndamentoNoInicio } from "./EmAndamentoNoInicio";
import { QuestsNoInicio } from "./QuestsNoInicio";
import { SecaoQueFalhou } from "./SecaoQueFalhou";
import { SeuNivel } from "./SeuNivel";

export const metadata: Metadata = { title: "Início · Quest Log" };

export default function PaginaInicio() {
  return (
    <div className="pagina-do-inicio mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <CabecalhoDoInicio />
      {/* "Matrix foi para Concluídos", uma vez só, na volta da ficha: junto do "Nada em andamento",
          se era o último. */}
      <AvisoDaVolta />
      <Suspense fallback={<EsperaDoInicio />}>
        <InicioDeQuemEntrou />
      </Suspense>
    </div>
  );
}

/**
 * Antes do Início, o primeiro acesso (S2-01): quem tem menos de 3 itens, nenhum concluído, e
 * não pulou vai para lá. Só este caminho desvia; o Backlog e a Busca abrem direto. Depois, o Início
 * em lista (QL-08, docs/features/ql-08-inicio-e-perfil.feature): o que está em andamento, as quests,
 * o nível e as indicações, numa coluna no celular e em duas no computador.
 */
async function InicioDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const agora = new Date();
  // getUser, e não getClaims: o "Agora não" muda os dados do usuário, e o token só traz os
  // dados novos quando é renovado. Ler do Supabase evita mandar a pessoa de volta.
  const [{ data }, itens, concluidos, quero, emAndamento, xp, fuso, pessoal, semAviso] = await Promise.all([
    supabase.auth.getUser(),
    contarBacklog(supabase),
    contarConcluidos(supabase),
    contarQuero(supabase),
    listarEmAndamento(supabase, EM_ANDAMENTO_NO_INICIO),
    xpTotal(supabase),
    fusoDaConta(supabase),
    lerPessoal(),
    itensSemAviso(supabase),
  ]);
  const pulou = pulouOPrimeiroAcesso(data.user?.user_metadata);

  // Se o banco não respondeu, o Início abre: melhor do que prender a pessoa num desvio.
  if (itens !== null && concluidos !== null && precisaDoPrimeiroAcesso({ itens, concluidos, pulou })) redirect("/primeiro-acesso");

  // As quests e as metas ativas, no fuso da conta.
  const relogio = { agora, fuso };
  const [quests, metas] = await Promise.all([questsDeQuemEntrou(supabase, agora), metasDeQuemEntrou(supabase, agora)]);
  const [anoDeHoje] = anosDaNovaMeta(relogio);
  let naTela = null;
  if (quests !== null && metas !== null) {
    // Só a meta de livros usa páginas. As estatísticas completas ficam no Perfil.
    const paginas = await paginasLidasNosAnos(supabase, [anoDeHoje], fuso);
    naTela = questsNoInicio(questsNaTela(quests, relogio).ativas, metasNaTela(metas.metas, metas.itens, paginas, relogio), anoDeHoje);
  }

  return (
    <>
      <AvisosDosItens {...semAviso} />
      <div className={estilos.colunas + " chegou"}>
        <div className={estilos.andamento}>
          {emAndamento === null ? (
            <SecaoQueFalhou id="em-andamento" titulo="Em andamento" oQue="o que está em andamento" />
          ) : emAndamento.length > 0 ? (
            <EmAndamentoNoInicio itens={emAndamento} companhia={pessoal?.companhia} />
          ) : itens === 0 ? (
            <Convite titulo="Sua estante está vazia" texto="Encontre seu primeiro filme, série, jogo ou livro." href="/busca" botao="Buscar meu primeiro título" />
          ) : quero === 0 ? (
            <Convite titulo="Nada em andamento" texto="Tudo em dia! Escolha outro título para começar." href="/busca" botao="Buscar outro título" />
          ) : (
            <Convite
              titulo="Nada em andamento"
              texto="Você já tem títulos salvos em Quero. Escolha um para começar."
              href="/backlog?status=quero"
              botao="Escolher na estante"
            />
          )}
          {pessoal && <Social indicacoes={pessoal.indicacoes} />}
        </div>
        <div className={estilos.quests}>
          {naTela === null ? (
            <SecaoQueFalhou id="quests-no-inicio" titulo="Quests" oQue="as suas quests" />
          ) : (
            <QuestsNoInicio quests={naTela} />
          )}
        </div>
        {xp !== null && <div className={estilos.nivel}><SeuNivel xp={xp} /></div>}
      </div>
    </>
  );
}

/**
 * O que fazer quando não há nada em andamento: a estante vazia, ou sem nada começado. O título da
 * seção fica, como nos outros blocos: sem ele, o cartão subia e o topo não batia com o do nível ao
 * lado (documento de ajustes de UX, 17/12/2026).
 */
function Convite({ titulo, texto, href, botao }: { titulo: string; texto: string; href: string; botao: string }) {
  return (
    <section aria-labelledby="em-andamento" className="secao-do-inicio">
      <div className="cabecalho-do-inicio">
        <h2 id="em-andamento" className="m-0 text-subtitulo font-bold">
          Em andamento
        </h2>
      </div>
      <div className="cartao-do-inicio convite-do-inicio">
        <h3 className="m-0 text-subtitulo leading-tight font-bold">{titulo}</h3>
        <p className="m-0 text-corpo leading-[1.6] text-texto-2">{texto}</p>
        <Link href={href} className="botao botao-principal mt-4 no-underline">
          {botao}
        </Link>
      </div>
    </section>
  );
}
