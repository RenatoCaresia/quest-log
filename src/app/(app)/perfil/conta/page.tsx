import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AvisoNeutro } from "@/app/(conta)/avisos";
import { oQueSePerde } from "@/domain/conta/exclusao";
import { TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { sessaoEncerrada } from "@/lib/conta/sessao-encerrada";
import { apresentacaoDeQuemEntrou } from "@/lib/conta/servidor";
import { descobertasDeQuemEntrou } from "@/lib/conquistas/servidor";
import { xpTotal } from "@/lib/progressao/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { EsqueletoDaConta } from "../../esqueletos";
import { BaixarMeusDados } from "./BaixarMeusDados";
import { EscolherAvatar } from "./EscolherAvatar";
import { ExcluirConta } from "./ExcluirConta";
import { Parte } from "./Parte";
import { SalvarNome } from "./SalvarNome";
import { TrocarEmail } from "./TrocarEmail";
import { TrocarSenha } from "./TrocarSenha";

export const metadata: Metadata = { title: "Minha conta · Quest Log" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Minha conta (QL-12): o nome, o avatar, o e-mail, a senha, a cópia dos dados e, por último, excluir. Critérios em
 * docs/features/ql-12-minha-conta.feature.
 */
export default function PaginaDaConta({ searchParams }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <Link href="/perfil" className="voltar-ao-backlog">
        <span aria-hidden="true">←</span> Perfil
      </Link>
      <h1 className="m-0 mb-4 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Minha conta</h1>
      <Suspense fallback={<EsqueletoDaConta />}>
        <ContaDeQuemEntrou searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ContaDeQuemEntrou({ searchParams }: Props) {
  await connection();
  const { email: veioDoLink } = await searchParams;
  const supabase = await criarClienteDoServidor();
  const [quem, titulos, xp, descobertas, apresentacao] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("itens_do_backlog").select("id", { count: "exact", head: true }),
    xpTotal(supabase),
    descobertasDeQuemEntrou(supabase),
    apresentacaoDeQuemEntrou(),
  ]);
  // A conta acabou de ser excluída, ou a sessão acabou em outro aparelho: a tela de entrar já vem.
  if (sessaoEncerrada(quem)) return <EsqueletoDaConta />;
  if (!quem.data.user?.email) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir a sua conta agora. Recarregue a página.
      </p>
    );
  }
  const { email, new_email: emailNovo } = quem.data.user;
  const perdas = oQueSePerde({ titulos: titulos.count, xp, conquistas: descobertas?.length ?? null });
  return (
    <div className="chegou flex flex-col gap-6">
      <AvisoDoLink veioDoLink={veioDoLink} email={email} />
      <div className="partes-da-conta">
        <Parte titulo="Nome">
          <SalvarNome nome={apresentacao.nome} />
        </Parte>
        <Parte titulo="Avatar">
          <EscolherAvatar avatar={apresentacao.avatar} inicial={apresentacao.inicial} />
        </Parte>
        <Parte titulo="E-mail">
          <p className="m-0 text-subtitulo font-bold [overflow-wrap:anywhere]">{email}</p>
          <TrocarEmail email={email} esperando={emailNovo || null} />
        </Parte>
        <Parte titulo="Senha">
          <p className="m-0 text-corpo leading-[1.6] text-texto-2">
            No mínimo {TAMANHO_MINIMO_DA_SENHA} caracteres. Ao trocar, os outros aparelhos saem da conta.
          </p>
          <TrocarSenha />
        </Parte>
        <Parte titulo="Meus dados">
          <p className="m-0 text-corpo leading-[1.6] text-texto-2">
            Um arquivo com tudo o que o app guarda de você: os títulos, as notas, o progresso, o XP, as quests e as metas.
          </p>
          <BaixarMeusDados />
        </Parte>
        <Parte titulo="Excluir a conta">
          <p className="m-0 text-corpo leading-[1.6] text-texto-2">Apaga a conta e tudo o que está nela, sem volta. Antes, a tela mostra o que você perde.</p>
          <ExcluirConta perdas={perdas} />
        </Parte>
      </div>
    </div>
  );
}

/** O que aconteceu com o link da troca de e-mail que acabou de ser aberto (/auth/trocar-email). */
function AvisoDoLink({ veioDoLink, email }: { veioDoLink: string | string[] | undefined; email: string }) {
  if (veioDoLink === "trocado") {
    return (
      <AvisoNeutro icone="certo">
        <span className="[overflow-wrap:anywhere]">Pronto: o seu e-mail agora é {email}.</span>
      </AvisoNeutro>
    );
  }
  if (veioDoLink === "falta-um") {
    return (
      <AvisoNeutro icone="envelope">
        <span>Link confirmado. Falta abrir o que mandamos para o outro e-mail.</span>
      </AvisoNeutro>
    );
  }
  if (veioDoLink === "invalido") {
    return (
      <AvisoNeutro icone="info">
        <span>Esse link expirou ou já foi usado. Se o e-mail abaixo não é o novo, peça a troca de novo.</span>
      </AvisoNeutro>
    );
  }
  return null;
}
