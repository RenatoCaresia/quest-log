import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { diaDoStatus } from "@/domain/backlog/data-do-status";
import { contarPorRaridade } from "@/domain/conquistas/descobertas";
import { desdeQuando } from "@/domain/conta/desde";
import { dataDoDia } from "@/domain/datas";
import { listarEmAndamento } from "@/lib/backlog/servidor";
import { contaDeQuemEntrou, fusoDaConta } from "@/lib/conta/servidor";
import { descobertasDeQuemEntrou } from "@/lib/conquistas/servidor";
import { colecaoNaTela, textoDoAno } from "@/lib/conquistas/tela";
import { EM_ANDAMENTO_NO_INICIO } from "@/lib/inicio/tela";
import { amigosVeemOsFavoritos, favoritosDeQuemEntrou } from "@/lib/perfil/favoritos";
import { fixadasDeQuemEntrou } from "@/lib/perfil/fixadas";
import { escolhaDasFotos } from "@/lib/perfil/fotos";
import { itensDeQuemEntrou } from "@/lib/perfil/itens";
import { historicoDeQuemEntrou, metasEQuestsDeQuemEntrou, trajetoriaDeQuemEntrou } from "@/lib/perfil/servidor";
import { xpTotal } from "@/lib/progressao/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { sair } from "../acoes";
import { EsqueletoDaAtividade, EsqueletoDasMetasEQuests, EsqueletoDaTrajetoria, EsqueletoDoAtualmente, EsqueletoDoCartao, EsqueletoDoPerfil, EsqueletoDosFavoritos } from "../esqueletos";
import { AtividadeRecente } from "./AtividadeRecente";
import { Atualmente } from "./Atualmente";
import { CartaoDoPerfil } from "./CartaoDoPerfil";
import { ConquistasNoPerfil } from "./ConquistasNoPerfil";
import { Favoritos } from "./Favoritos";
import { MetasEQuests } from "./MetasEQuests";
import estilos from "./Perfil.module.css";
import { Trajetoria } from "./Trajetoria";

export const metadata: Metadata = { title: "Perfil · Quest Log" };

/**
 * O Perfil, de cima para baixo: o cartão de identidade, com o nível, os seis favoritos e o que está em
 * andamento, com o próximo passo ali mesmo, a trajetória, as metas e quests, as conquistas que a pessoa descobriu (QL-06), a atividade
 * recente (QL-13) e o caminho para a conta (QL-12). No celular, o Sair fica no fim. Critérios em docs/features/ql-13-perfil.feature e docs/features/ql-08-inicio-e-perfil.feature.
 */
export default function PaginaPerfil() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-10 md:gap-14">
      <Suspense fallback={<EsqueletoDoCartao />}>
        <CartaoDeQuemEntrou />
      </Suspense>
      <Suspense fallback={<EsqueletoDosFavoritos />}>
        <FavoritosDeQuemEntrou />
      </Suspense>
      <Suspense fallback={<EsqueletoDoAtualmente />}>
        <AtualmenteDeQuemEntrou />
      </Suspense>
      <Suspense fallback={<EsqueletoDaTrajetoria />}>
        <TrajetoriaDeQuemEntrou />
      </Suspense>
      <Suspense fallback={<EsqueletoDasMetasEQuests />}>
        <MetasEQuestsDeQuemEntrou />
      </Suspense>
      <Suspense fallback={<EsqueletoDaAtividade />}>
        <ConquistasEAtividade />
      </Suspense>
      <Suspense fallback={<EsqueletoDoPerfil />}>
        <ContaDeQuemEntrou />
      </Suspense>
      {/* No celular, o Sair fica aqui dentro (S2-02). No computador, ele está na barra de cima. */}
      <form action={sair} className="md:hidden">
        <Botao type="submit" variante="secundario">
          <Icone nome="sair" />
          Sair
        </Botao>
      </form>
    </div>
  );
}

/** O cartão de quem entrou, com o dia em que a conta foi criada, no fuso dela. */
async function CartaoDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [{ cartao, fuso, inicialDoEmail }, xp, itens, fotos, { data: quem }] = await Promise.all([
    contaDeQuemEntrou(),
    xpTotal(supabase),
    itensDeQuemEntrou(supabase),
    escolhaDasFotos(supabase),
    supabase.auth.getUser(),
  ]);
  if (!cartao) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Seu perfil</h1>
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir o seu cartão agora. Recarregue a página.
        </p>
      </div>
    );
  }
  const criadaEm = quem.user?.created_at;
  const desde = criadaEm ? desdeQuando(new Date(criadaEm), { agora: new Date(), fuso }) : null;
  return <CartaoDoPerfil cartao={cartao} inicialDoEmail={inicialDoEmail} desde={desde} xp={xp} itens={itens} fotos={fotos} />;
}

/**
 * Os seis favoritos e as obras que dá para escolher. A chave refaz a prateleira quando o servidor manda outra
 * lista, como depois de uma obra sair do backlog; enquanto a pessoa mexe, a tela é quem manda.
 */
async function FavoritosDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [dados, amigosVeem] = await Promise.all([favoritosDeQuemEntrou(supabase), amigosVeemOsFavoritos(supabase)]);
  if (!dados) {
    return (
      <section aria-labelledby="meus-favoritos" className="flex flex-col gap-4">
        <h2 id="meus-favoritos" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Meus favoritos
        </h2>
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir os seus favoritos agora. Recarregue a página.
        </p>
      </section>
    );
  }
  return <Favoritos key={dados.favoritos.map((obra) => obra.id).join(",")} favoritos={dados.favoritos} obras={dados.obras} amigosVeem={amigosVeem} />;
}

/** O que está em andamento, na mesma ordem e com o mesmo limite do Início (decidido em 22/12/2026). */
async function AtualmenteDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [itens, fuso] = await Promise.all([listarEmAndamento(supabase, EM_ANDAMENTO_NO_INICIO), fusoDaConta(supabase)]);
  if (itens === null) {
    return (
      <section aria-labelledby="atualmente" className="flex flex-col gap-4">
        <h2 id="atualmente" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Atualmente
        </h2>
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir o que está em andamento agora. Recarregue a página.
        </p>
      </section>
    );
  }
  const relogio = { agora: new Date(), fuso };
  const obras = itens.map((item) => ({
    id: item.id,
    midia: item.midia,
    titulo: item.titulo,
    capa: item.capa,
    progresso: item.progresso,
    desde: dataDoDia(diaDoStatus(item, fuso), relogio),
  }));
  return <Atualmente obras={obras} />;
}

/** O que a pessoa concluiu, com os meses e os anos no fuso da conta. */
async function TrajetoriaDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const trajetoria = await trajetoriaDeQuemEntrou(supabase, { agora: new Date(), fuso: await fusoDaConta(supabase) });
  if (!trajetoria) {
    return (
      <section aria-labelledby="minha-trajetoria" className="flex flex-col gap-4">
        <h2 id="minha-trajetoria" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Minha trajetória
        </h2>
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir a sua trajetória agora. Recarregue a página.
        </p>
      </section>
    );
  }
  return <Trajetoria trajetoria={trajetoria} />;
}

/** As metas e as quests, só para ver, com as datas no fuso da conta. */
async function MetasEQuestsDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const lido = await metasEQuestsDeQuemEntrou(supabase, { agora: new Date(), fuso: await fusoDaConta(supabase) });
  if (!lido) {
    return (
      <section aria-labelledby="metas-e-quests" className="flex flex-col gap-4">
        <h2 id="metas-e-quests" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Metas e quests
        </h2>
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir as suas metas e quests agora. Recarregue a página.
        </p>
      </section>
    );
  }
  return <MetasEQuests naTela={lido.naTela} />;
}

/** As conquistas e a atividade recente, lado a lado no computador. Sem nenhuma conquista, a atividade ocupa a largura toda. */
async function ConquistasEAtividade() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const [descobertas, fixadas, fuso] = await Promise.all([descobertasDeQuemEntrou(supabase), fixadasDeQuemEntrou(supabase), fusoDaConta(supabase)]);
  const relogio = { agora: new Date(), fuso };
  const historico = await historicoDeQuemEntrou(supabase, descobertas, relogio);
  return (
    <div className={`chegou ${estilos.ladoALado}`}>
      {/* O aviso não fala em conquistas: quem não tem nenhuma não pode saber por ele que elas existem. */}
      {descobertas === null && (
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir o seu perfil inteiro agora. Recarregue a página.
        </p>
      )}
      {descobertas !== null && descobertas.length > 0 && (
        <ConquistasNoPerfil
          conquistas={colecaoNaTela(descobertas, relogio)}
          porRaridade={contarPorRaridade(descobertas)}
          doAno={textoDoAno(descobertas, relogio)}
          fixadas={fixadas}
        />
      )}
      <AtividadeRecente historico={historico} />
    </div>
  );
}

/** O caminho para a conta. */
async function ContaDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const { data: quem } = await supabase.auth.getClaims();
  return (
    <section aria-labelledby="minha-conta" className="chegou flex flex-col gap-4">
      <h2 id="minha-conta" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
        Minha conta
      </h2>
      <Link href="/perfil/conta" className={estilos.conta}>
        <span className="flex min-w-0 flex-col gap-1">
          <strong className="text-corpo [overflow-wrap:anywhere]">{String(quem?.claims.email ?? "E-mail e senha")}</strong>
          <span className="text-item text-texto-2">Mudar o e-mail ou a senha, baixar os dados ou excluir a conta</span>
        </span>
        <Icone nome="avancar" className="shrink-0" />
      </Link>
    </section>
  );
}
