import { Suspense, type CSSProperties } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { INFO_DAS_MIDIAS } from "@/app/(app)/busca/midias";
import { CapaVhs } from "@/app/(app)/busca/CapaVhs";
import { CreditoDoLivro } from "@/app/(app)/busca/CreditoDoLivro";
import { CabecalhoDaObra, Sobre } from "@/app/(app)/backlog/[id]/Sobre";
import f from "@/app/(app)/backlog/[id]/Ficha.module.css";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { buscarItem } from "@/lib/backlog/servidor";
import { Painel } from "../avaliacoes/Painel";
import { ler } from "../avaliacoes/acoes";
import { midiaDe, doCatalogo } from "./catalogo";
import { Adicionar } from "./Adicionar";

export const instant = false;
export const metadata = { title: "Avaliações · Quest Log" };
type Props = PageProps<"/obra/[id]">;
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
  const entrou = !!sessao.data?.claims.sub;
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
  const info = INFO_DAS_MIDIAS[midia];
  const limpar = (p: string | string[] | undefined) =>
    typeof p === "string" && /^[a-f0-9-]{36}$/i.test(p) ? p : undefined;
  const inicial = { conversa: limpar(busca.avaliacao), perfil: limpar(busca.perfil) };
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
        <article
          className={"pagina-do-item " + f.ficha}
          style={{ "--cor-da-midia": info.cor, "--luz": info.cor } as CSSProperties}
        >
          <div className={"pagina-do-item-capa " + f.capa}>
            <CapaVhs resultado={obra} naHora />
          </div>
          <div className="pagina-do-item-topo">
            <p
              className="flex items-center gap-2 text-rotulo font-bold tracking-[3px] uppercase"
              style={{ color: info.cor }}
            >
              <IconeDaMidia midia={midia} tamanho={18} />
              {info.nome}
            </p>
            <h1 className="text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] md:text-titulo">
              {obra.titulo}
            </h1>
            <Suspense fallback={null}>
              <CabecalhoDaObra item={obra} />
            </Suspense>
            <CreditoDoLivro resultado={obra} />
          </div>
          <div className="pagina-do-item-corpo">
            <Suspense fallback={null}>
              <Sobre id={id} midia={midia} titulo={obra.titulo} />
            </Suspense>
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
          </div>
          <Painel obra={obra} entrou={entrou} inicial={inicial} favorito={meu?.favorito} />
        </article>
      </main>
    </>
  );
}
