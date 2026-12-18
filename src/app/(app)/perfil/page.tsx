import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { contarPorRaridade } from "@/domain/conquistas/descobertas";
import { apresentacaoDeQuemEntrou, fusoDaConta } from "@/lib/conta/servidor";
import { descobertasDeQuemEntrou } from "@/lib/conquistas/servidor";
import { colecaoNaTela } from "@/lib/conquistas/tela";
import { numerosDeQuemEntrou } from "@/lib/perfil/servidor";
import { xpTotal } from "@/lib/progressao/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { sair } from "../acoes";
import { AvatarDaConta } from "../AvatarDaConta";
import { EsqueletoDeQuemEntrou, EsqueletoDoPerfil } from "../esqueletos";
import { NivelNoInicio } from "../inicio/NivelNoInicio";
import { ConquistasNoPerfil } from "./ConquistasNoPerfil";
import { NumerosDoPerfil } from "./NumerosDoPerfil";

export const metadata: Metadata = { title: "Perfil · Quest Log" };

/**
 * O Perfil (QL-08): de cima para baixo, o avatar e o nome (QL-12), o nível, as conquistas que a pessoa descobriu (QL-06), os
 * números de cada mídia, os de cada status, as páginas e os episódios e o caminho para a conta (QL-12).
 * No celular, o Sair fica no fim.
 * Critérios em docs/features/ql-08-inicio-e-perfil.feature.
 */
export default function PaginaPerfil() {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-10">
      <div className="quem-entrou">
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Seu perfil</h1>
        <Suspense fallback={<EsqueletoDeQuemEntrou />}>
          <QuemEntrou />
        </Suspense>
      </div>
      <Suspense fallback={<EsqueletoDoPerfil />}>
        <PerfilDeQuemEntrou />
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

/** O avatar e, embaixo do título, o nome, se a pessoa pôs um. */
async function QuemEntrou() {
  await connection();
  const { nome, avatar, inicial } = await apresentacaoDeQuemEntrou();
  return (
    <>
      <AvatarDaConta avatar={avatar} inicial={inicial} grande />
      {nome && <p className="quem-entrou-nome">{nome}</p>}
    </>
  );
}

/** O nível, as conquistas e os números de quem entrou, no fuso da conta. */
async function PerfilDeQuemEntrou() {
  await connection();
  const supabase = await criarClienteDoServidor();
  const fuso = await fusoDaConta(supabase);
  const relogio = { agora: new Date(), fuso };
  const [xp, descobertas, numeros, { data: quem }] = await Promise.all([
    xpTotal(supabase),
    descobertasDeQuemEntrou(supabase),
    numerosDeQuemEntrou(supabase, relogio),
    supabase.auth.getClaims(),
  ]);
  const [maisRecente] = colecaoNaTela(descobertas ?? [], relogio);
  return (
    <div className="chegou flex flex-col gap-10">
      {xp === null ? (
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir o seu nível agora. Recarregue a página.
        </p>
      ) : (
        <NivelNoInicio xp={xp} />
      )}
      {/* O aviso não fala em conquistas: quem não tem nenhuma não pode saber por ele que elas existem. */}
      {descobertas === null && (
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir o seu perfil inteiro agora. Recarregue a página.
        </p>
      )}
      {descobertas !== null && maisRecente && (
        <ConquistasNoPerfil quantas={descobertas.length} porRaridade={contarPorRaridade(descobertas)} maisRecente={maisRecente} />
      )}
      {numeros === null ? (
        <p role="alert" className="aviso-da-busca m-0">
          Não deu para abrir os seus números agora. Recarregue a página.
        </p>
      ) : (
        <NumerosDoPerfil numeros={numeros} />
      )}
      <section aria-labelledby="minha-conta" className="flex flex-col gap-4">
        <h2 id="minha-conta" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Minha conta
        </h2>
        <Link href="/perfil/conta" className="abrir-a-conta">
          <span className="flex min-w-0 flex-col gap-1">
            <strong className="text-corpo [overflow-wrap:anywhere]">{String(quem?.claims.email ?? "E-mail e senha")}</strong>
            <span className="text-item text-texto-2">Mudar o nome, o avatar, o e-mail ou a senha, baixar os dados ou excluir a conta</span>
          </span>
          <Icone nome="avancar" className="shrink-0" />
        </Link>
      </section>
    </div>
  );
}
