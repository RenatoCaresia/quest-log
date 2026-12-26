import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { buscarItem } from "@/lib/backlog/servidor";
import { ler } from "../avaliacoes/acoes";
import { midiaDe, doCatalogo } from "./catalogo";
import { Adicionar } from "./Adicionar";
import { FichaDaObra } from "./FichaDaObra";
import { textoDoLink } from "./link";

export const instant = false;
type Props = PageProps<"/obra/[id]">;

/** O título da aba e o que o link mostra quando alguém o recebe. A imagem é a de opengraph-image.tsx. */
export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { id } = await params;
  const obra = midiaDe(id) && (await doCatalogo(id));
  const { titulo, descricao } = textoDoLink(obra);
  return {
    title: obra ? `${titulo} · Quest Log` : "Avaliações · Quest Log",
    description: descricao,
    openGraph: { title: titulo, description: descricao, siteName: "Quest Log", locale: "pt_BR", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default function Obra(props: Props) {
  return (
    <Suspense fallback={<p className="m-8 text-texto-2">Abrindo a ficha…</p>}>
      <Publica {...props} />
    </Suspense>
  );
}
async function Publica({ params, searchParams }: Props) {
  await connection();
  const [{ id }, busca] = await Promise.all([params, searchParams]);
  const midia = midiaDe(id);
  if (!midia) notFound();
  const supabase = await criarClienteDoServidor();
  const [sessao, catalogo] = await Promise.all([supabase.auth.getClaims(), doCatalogo(id).catch(() => null)]);
  const conta = sessao.data?.claims.sub;
  const entrou = !!conta;
  const salvo = entrou ? await buscarItem(supabase, id) : null;
  const meu = salvo && salvo !== "falhou" ? salvo : null;
  const obter = async () => {
    const lista = await ler({ obra: id }).catch(() => null);
    const item = lista?.itens[0];
    return item
      ? { id, midia, titulo: item.titulo, capa: item.capa, ano: null, tituloOriginal: null, autoria: null, nota: null }
      : null;
  };
  const obra = catalogo ?? meu ?? (await obter());
  if (!obra) notFound();
  const limpar = (p: string | string[] | undefined) =>
    typeof p === "string" && /^[a-f0-9-]{36}$/i.test(p) ? p : undefined;
  const inicial = { conversa: limpar(busca.avaliacao), perfil: limpar(busca.perfil), escrever: entrou && busca.escrever === "1" };
  const caminho =
    "/obra/" +
    id +
    (inicial.conversa ? "?avaliacao=" + inicial.conversa : inicial.perfil ? "?perfil=" + inicial.perfil : "");
  const entrar = "/entrar?proximo=" + encodeURIComponent(caminho);
  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-borda bg-[#0b0812] px-6 py-4 md:px-10">
        <Link href={entrou ? "/inicio" : "/"}>
          <Image src="/logo-barra.svg" alt="Quest Log" width={123} height={40} priority />
        </Link>
        <Link className="link-do-inicio" href={entrou ? "/inicio" : entrar}>
          {entrou ? "Meu início" : "Entrar"}
        </Link>
      </header>
      <main className="mx-auto w-full max-w-[1008px] px-6 pt-6 pb-16 md:px-10 md:pt-12">
        <FichaDaObra obra={obra} conta={conta} inicial={inicial} favorito={meu?.favorito}>
          {meu ? (
            <Link href={"/backlog/" + id} className="link-do-inicio">
              Abrir no meu backlog
            </Link>
          ) : entrou && catalogo ? (
            <Adicionar obra={catalogo} />
          ) : !entrou ? (
            <Link className="link-do-inicio" href={entrar}>
              Entrar para adicionar ao backlog
            </Link>
          ) : null}
        </FichaDaObra>
      </main>
    </>
  );
}
