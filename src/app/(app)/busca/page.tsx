import type { Metadata } from "next";
import { Suspense } from "react";
import { TelaDeBusca } from "./TelaDeBusca";

export const metadata: Metadata = { title: "Busca · Quest Log" };

export default function PaginaBusca({ searchParams }: PageProps<"/busca">) {
  return (
    // A tela sem termo já sai pronta; o termo do endereço só existe na hora do pedido.
    <Suspense fallback={<TelaDeBusca />}>
      <BuscaDoEndereco searchParams={searchParams} />
    </Suspense>
  );
}

/** O "Ver todas" da prateleira do computador chega aqui com o termo no ?q=. */
async function BuscaDoEndereco({ searchParams }: Pick<PageProps<"/busca">, "searchParams">) {
  const { q } = await searchParams;
  const termo = typeof q === "string" ? q : "";
  // A key recomeça a tela quando o termo do endereço muda (um "Ver todas" com outro termo).
  return <TelaDeBusca key={termo} termoInicial={termo} />;
}
