"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { telaDaRota, type Tela } from "@/lib/navegacao/barra";
import { INFO_DAS_TELAS } from "./telas";

const LOMBADAS: Tela[] = ["inicio", "backlog", "quests"];

/** A lupa com o eco do logo (docs/identidade-visual.md, "Lupa com eco"). */
function LupaComEco() {
  const lupa = (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M16.3 16.3L23.5 23.5" />
    </>
  );
  return (
    <svg
      aria-hidden="true"
      className="lupa-eco shrink-0"
      width="28"
      height="28"
      viewBox="0 0 28 28"
      overflow="visible"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
    >
      <g className="lupa-eco-2">{lupa}</g>
      <g className="lupa-eco-1">{lupa}</g>
      <g className="lupa-eco-frente">{lupa}</g>
    </svg>
  );
}

/**
 * A barra do computador (S2-02), a partir de 768 px: Início, Backlog e Quests são lombadas
 * de fita VHS numa estante de locadora, a busca é um campo e o perfil fica no canto.
 * O chip do perfil e o botão de sair chegam prontos do servidor.
 */
export function Estante({ perfil, sair }: { perfil: ReactNode; sair: ReactNode }) {
  const atual = telaDaRota(usePathname());

  return (
    <>
      <nav aria-label="Principal" className="estante">
        {LOMBADAS.map((tela) => {
          const info = INFO_DAS_TELAS[tela];
          return (
            <Link
              key={tela}
              href={info.href}
              aria-current={tela === atual ? "page" : undefined}
              className="lombada"
              style={{ "--cor-da-fita": info.cor } as CSSProperties}
            >
              <span aria-hidden="true" className="lombada-bloco" />
              <span aria-hidden="true" className="lombada-listra" />
              <span className="lombada-etiqueta">
                <Icone nome={info.icone} tamanho={15} />
                {info.nome}
              </span>
              <span aria-hidden="true" className="lombada-ponta">
                <span className="lombada-led">
                  <svg width="7" height="7" viewBox="0 0 10 10">
                    <path d="M2 1L9 5L2 9Z" fill="currentColor" />
                  </svg>
                </span>
              </span>
            </Link>
          );
        })}
      </nav>
      <Link href="/busca" aria-current={atual === "busca" ? "page" : undefined} className="campo-de-busca">
        <LupaComEco />
        <span className="truncate">Buscar filme, série, jogo ou livro</span>
      </Link>
      <div className="ml-auto flex items-center gap-2.5">
        <div className="destaque-do-perfil" data-atual={atual === "perfil"}>
          {perfil}
        </div>
        {sair}
      </div>
    </>
  );
}
