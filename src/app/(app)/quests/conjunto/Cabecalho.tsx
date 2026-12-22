import Link from "next/link";
import inicio from "../../inicio/Inicio.module.css";

export function Cabecalho({ conjunto = false }: { conjunto?: boolean }) {
  return <div className={inicio.titulo}>
    <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px] md:text-titulo">Quests e metas</h1>
    <nav aria-label="Abas de quests" className={inicio.abas}>
      <Link href="/quests" aria-current={conjunto ? undefined : "page"}>Minhas</Link>
      <Link href="/quests/conjunto" prefetch={false} aria-current={conjunto ? "page" : undefined}>Em conjunto</Link>
    </nav>
  </div>;
}
