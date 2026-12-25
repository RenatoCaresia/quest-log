import { Suspense, type CSSProperties, type ReactNode } from "react";
import { INFO_DAS_MIDIAS } from "@/app/(app)/busca/midias";
import { CapaVhs } from "@/app/(app)/busca/CapaVhs";
import { CreditoDoLivro } from "@/app/(app)/busca/CreditoDoLivro";
import { CabecalhoDaObra, Sobre } from "@/app/(app)/backlog/[id]/Sobre";
import estilos from "@/app/(app)/backlog/[id]/Ficha.module.css";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { Painel } from "../avaliacoes/Painel";
import daObra from "./FichaDaObra.module.css";

type Props = {
  obra: ResultadoDaBusca;
  conta?: string;
  inicial?: { perfil?: string; conversa?: string; escrever?: boolean };
  favorito?: boolean;
  /** O que dá para fazer com a obra: adicionar, abrir a do backlog ou entrar. */
  children: ReactNode;
};

/** A ficha de uma obra sem nada do backlog de ninguém: no link público e na Busca de quem entrou. */
export function FichaDaObra({ obra, conta, inicial, favorito, children }: Props) {
  const { id, midia, titulo } = obra;
  const info = INFO_DAS_MIDIAS[midia];
  return (
    <article className={`pagina-do-item chegou ${estilos.ficha}`} style={{ "--cor-da-midia": info.cor, "--luz": info.cor } as CSSProperties}>
      <div className={`pagina-do-item-capa ${estilos.capa} ${daObra.capa}`}>
        <CapaVhs resultado={obra} naHora />
      </div>
      <div className="pagina-do-item-topo">
        <p className="m-0 flex items-center gap-2 text-rotulo font-bold tracking-[3px] uppercase" style={{ color: info.cor }}>
          <IconeDaMidia midia={midia} tamanho={18} /> {info.nome}
        </p>
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] [overflow-wrap:anywhere] md:text-titulo md:tracking-[-1px]">
          {titulo}
        </h1>
        <Suspense fallback={null}>
          <CabecalhoDaObra item={obra} />
        </Suspense>
        <CreditoDoLivro resultado={obra} />
      </div>
      <div className="pagina-do-item-corpo">
        <Suspense fallback={null}>
          <Sobre id={id} midia={midia} titulo={titulo} />
        </Suspense>
        {children}
      </div>
      <Painel obra={obra} conta={conta} inicial={inicial} favorito={favorito} />
    </article>
  );
}
