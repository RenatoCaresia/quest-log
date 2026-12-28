import type { ReactNode } from "react";
import type { QuemVe as Quem } from "@/domain/conta/fotos";
import type { NomeDoIcone } from "@/lib/icones";
import { Icone } from "./Icone";
import estilos from "./QuemVe.module.css";

const QUEM: Record<Quem, { nome: string; icone: NomeDoIcone }> = {
  todos: { nome: "Qualquer pessoa, mesmo sem conta", icone: "globo" },
  amigos: { nome: "Seus amigos", icone: "grupo" },
  eu: { nome: "Só você", icone: "cadeado" },
};
const ORDEM: readonly Quem[] = ["todos", "amigos", "eu"];

type Props = {
  ve: Record<Quem, ReactNode>;
  /** Em Minha conta, cada um tem o nome em cima, e os três ficam lado a lado no computador. */
  porExtenso?: boolean;
};

/** Quem vê o quê (QL-12, 26/12/2026): o mesmo resumo ao publicar uma avaliação e em Minha conta. */
export function QuemVe({ ve, porExtenso = false }: Props) {
  return (
    <ul className={estilos.lista} data-por-extenso={porExtenso || undefined}>
      {ORDEM.map((quem) => (
        <li key={quem}>
          <Icone nome={QUEM[quem].icone} tamanho={porExtenso ? 20 : 16} />
          <div>
            {porExtenso && <strong className={estilos.nome}>{QUEM[quem].nome}</strong>}
            {ve[quem]}
          </div>
        </li>
      ))}
    </ul>
  );
}
