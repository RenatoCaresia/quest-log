import type { Metadata } from "next";
import { Suspense } from "react";
import { FormEntrar } from "./FormEntrar";

export const metadata: Metadata = { title: "Entrar · Quest Log" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// O formulário sai pronto do build; o que depende do endereço chega logo depois:
// o aviso de link vencido (?link=invalido, vindo de /auth/confirmar ou /auth/recuperar)
// e a página que a pessoa tentou abrir antes de entrar (?proximo=, vindo do proxy).
export default function PaginaEntrar({ searchParams }: Props) {
  return (
    <Suspense fallback={<FormEntrar linkInvalido={false} />}>
      <EntrarComAvisoDoLink searchParams={searchParams} />
    </Suspense>
  );
}

async function EntrarComAvisoDoLink({ searchParams }: Props) {
  const { link, proximo } = await searchParams;
  return (
    <FormEntrar
      linkInvalido={link === "invalido"}
      proximo={typeof proximo === "string" ? proximo : undefined}
    />
  );
}
