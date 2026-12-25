"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import { TECLAS, teclaTravada, telaDaRota, type TeclaApertada, type Tela } from "@/lib/navegacao/barra";
import { CampoDaEstante } from "./busca/CampoDaEstante";
import { INFO_DAS_TELAS } from "./telas";

/**
 * A barra do computador (S2-02), a partir de 768 px: Início, Backlog e Quests são as teclas
 * de um deck de fita, encostadas num bloco, e a da página atual fica travada embaixo. A busca
 * é um campo (QL-02) e o perfil fica no canto. O chip do perfil e o botão de sair chegam
 * prontos do servidor. Critérios em docs/features/s2-02-barra-do-app.feature.
 * (O nome Estante ficou da primeira versão, com lombadas de fita numa estante de locadora.)
 */
export function Estante({ perfil, sair }: { perfil: ReactNode; sair: ReactNode }) {
  const caminho = usePathname();
  const atual = telaDaRota(caminho);
  const [apertada, setApertada] = useState<TeclaApertada | null>(null);
  // A tecla apertada só vale até o endereço mudar: depois, quem manda é ele. Guardada, ela travaria
  // de novo quando a pessoa voltasse, por um cartão ou pelo Voltar, à tela onde a apertou (17/12/2026).
  const [caminhoDaTecla, setCaminhoDaTecla] = useState(caminho);
  if (caminho !== caminhoDaTecla) {
    setCaminhoDaTecla(caminho);
    setApertada(null);
  }
  const travada = teclaTravada(caminho, apertada);

  function apertar(tela: Tela, evento: MouseEvent<HTMLAnchorElement>) {
    // Com Ctrl, Cmd, Shift ou Alt o link abre em outra aba ou janela, e esta tela não muda.
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    setApertada({ tela, caminho });
    // Com um item da busca ainda a caminho do servidor, o Backlog espera ele chegar.
    if (tela === "backlog") esperarGravarAntesDeIr(evento);
  }

  return (
    <>
      <nav aria-label="Principal" className="deck">
        <div className="deck-bloco">
          {TECLAS.map((tela) => {
            const info = INFO_DAS_TELAS[tela];
            return (
              <Link
                key={tela}
                href={info.href}
                aria-current={tela === atual ? "page" : undefined}
                data-travada={tela === travada || undefined}
                onClick={(evento) => apertar(tela, evento)}
                className="tecla-do-deck"
                style={{ "--cor-da-fita": info.cor } as CSSProperties}
              >
                <span className="tecla-tampa">
                  <span aria-hidden="true" className="tecla-faixa" />
                  <Icone nome={info.icone} tamanho={15} className="tecla-simbolo" />
                  {/* Nas telas de 768 a 1023 px, o nome sai da tecla para a legenda, mas continua aqui para o leitor de tela. */}
                  <span className="tecla-nome">{info.nome}</span>
                </span>
                <span aria-hidden="true" className="tecla-legenda">
                  {info.nome}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
      <CampoDaEstante atual={caminho === INFO_DAS_TELAS.busca.href} marcado={atual === "busca"} />
      <div className="ml-auto flex items-center gap-3">
        <div className="destaque-do-perfil" data-atual={atual === "perfil"}>
          {perfil}
        </div>
        {sair}
      </div>
    </>
  );
}
