import type { Metadata } from "next";
import { Suspense } from "react";
import { AvisoNeutro } from "../avisos";
import { FormEntrar } from "./FormEntrar";

export const metadata: Metadata = { title: "Entrar · Quest Log" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// O formulário sai pronto do build e não espera nada. Só o aviso do que acabou de acontecer (um link
// vencido, vindo de /auth/confirmar ou /auth/recuperar, a troca de e-mail ou a conta excluída, QL-12)
// depende do endereço e chega logo depois, sem recriar o formulário nem apagar o que a pessoa já digitou.
export default function PaginaEntrar({ searchParams }: Props) {
  return (
    <FormEntrar
      avisoDoLink={
        <Suspense fallback={null}>
          <AvisoDoLink searchParams={searchParams} />
        </Suspense>
      }
    />
  );
}

async function AvisoDoLink({ searchParams }: Props) {
  const { link, email, conta } = await searchParams;
  if (conta === "excluida") {
    return (
      <AvisoNeutro icone="certo">
        <span>Sua conta foi excluída.</span>
      </AvisoNeutro>
    );
  }
  if (email === "trocado") {
    return (
      <AvisoNeutro icone="certo">
        <span>Seu e-mail foi trocado. Entre com o novo.</span>
      </AvisoNeutro>
    );
  }
  if (email === "falta-um") {
    return (
      <AvisoNeutro icone="envelope">
        <span>Link confirmado. Falta abrir o que mandamos para o outro e-mail.</span>
      </AvisoNeutro>
    );
  }
  if (link !== "invalido") return null;
  return (
    <AvisoNeutro icone="info">
      <span>Esse link expirou ou já foi usado. Entre com seu e-mail e senha.</span>
    </AvisoNeutro>
  );
}
