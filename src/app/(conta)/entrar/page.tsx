import type { Metadata } from "next";
import { Suspense } from "react";
import { AvisoNeutro } from "../avisos";
import { FormEntrar } from "./FormEntrar";

export const metadata: Metadata = { title: "Entrar · Quest Log" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// O formulário sai pronto do build e não espera nada. Só o aviso de link vencido
// (?link=invalido, vindo de /auth/confirmar ou /auth/recuperar) depende do endereço
// e chega logo depois, sem recriar o formulário nem apagar o que a pessoa já digitou.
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
  const { link } = await searchParams;
  if (link !== "invalido") return null;
  return (
    <AvisoNeutro icone="info">
      <span>Esse link expirou ou já foi usado. Entre com seu e-mail e senha.</span>
    </AvisoNeutro>
  );
}
