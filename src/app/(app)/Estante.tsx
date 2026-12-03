"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { telaDaRota, type Tela } from "@/lib/navegacao/barra";
import { CampoDaEstante } from "./busca/CampoDaEstante";
import { INFO_DAS_TELAS } from "./telas";

const LOMBADAS: Tela[] = ["inicio", "backlog", "quests"];

/**
 * A barra do computador (S2-02), a partir de 768 px: Início, Backlog e Quests são lombadas
 * de fita VHS numa estante de locadora, a busca é um campo (QL-02) e o perfil fica no canto.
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
      <CampoDaEstante atual={atual === "busca"} />
      <div className="ml-auto flex items-center gap-2.5">
        <div className="destaque-do-perfil" data-atual={atual === "perfil"}>
          {perfil}
        </div>
        {sair}
      </div>
    </>
  );
}
