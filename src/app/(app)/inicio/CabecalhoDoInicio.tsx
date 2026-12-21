import Link from "next/link";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import estilos from "./Inicio.module.css";

export function CabecalhoDoInicio({ amigos = false }: { amigos?: boolean }) {
  return (
    <div className={estilos.titulo}>
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Início</h1>
      <nav aria-label="Abas do Início" className={estilos.abas}>
        <Link href="/inicio" aria-current={amigos ? undefined : "page"}>Meu início</Link>
        <Link href="/inicio/amigos" prefetch={false} aria-current={amigos ? "page" : undefined}>Amigos</Link>
      </nav>
    </div>
  );
}

export function EsperaDoInicio({ amigos = false }: { amigos?: boolean }) {
  return (
    <Esqueleto className={estilos.colunas}>
      {(amigos ? [estilos.andamento, estilos.nivel] : [estilos.andamento, estilos.quests, estilos.nivel]).map((lugar) => (
        <div key={lugar} className={lugar}>
          <div className="cabecalho-do-inicio"><Bloco largura={140} altura={20} /></div>
          <div className="cartao-do-inicio flex flex-col gap-4">
            <Bloco largura="45%" altura={20} />
            <Bloco altura={amigos ? 120 : 48} />
            <Bloco largura="65%" altura={16} />
          </div>
        </div>
      ))}
    </Esqueleto>
  );
}
