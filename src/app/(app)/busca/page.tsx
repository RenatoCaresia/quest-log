import type { Metadata } from "next";
import { Suspense } from "react";
import { BuscarOTermoDoEndereco, TelaDeBusca } from "./TelaDeBusca";

export const metadata: Metadata = { title: "Busca · Quest Log" };

export default function PaginaBusca({ searchParams }: PageProps<"/busca">) {
  return (
    // A tela chega pronta, com o campo, uma vez só. Só o termo do endereço espera o pedido:
    // se a tela inteira ficasse no Suspense, o campo do fallback seria trocado pelo de verdade
    // depois de a página aparecer, e o que já tivesse sido digitado se perderia.
    <TelaDeBusca>
      <Suspense fallback={null}>
        <TermoDoEndereco searchParams={searchParams} />
      </Suspense>
    </TelaDeBusca>
  );
}

/** O "Ver todas" da prateleira do computador chega aqui com o termo no ?q=. */
async function TermoDoEndereco({ searchParams }: Pick<PageProps<"/busca">, "searchParams">) {
  const { q } = await searchParams;
  return <BuscarOTermoDoEndereco termo={typeof q === "string" ? q : ""} />;
}
