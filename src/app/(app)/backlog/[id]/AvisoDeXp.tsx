"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { avisoDeXp, type AvisoDeXp } from "@/lib/progressao/tela";

const MostrarXp = createContext<(xp: MudancaDeXp) => void>(() => {});

/** A conclusão feita agora na ficha, com o XP que ela deu (null quando não deu: concluir de novo). */
export type ConclusaoDeAgora = { aviso: AvisoDeXp | null };

const Conclusao = createContext<{ conclusao: ConclusaoDeAgora | null; mostrarConclusao: (xp?: MudancaDeXp) => void }>({
  conclusao: null,
  mostrarConclusao: () => {},
});

/** Mostra no aviso da página o XP de antes e de depois de uma mudança no item. */
export function useMostrarXp() {
  return useContext(MostrarXp);
}

/**
 * A conclusão de agora: quem conclui (o botão "Marcar como …" ou a pergunta do fim do
 * progresso) a guarda, e a ficha mostra "Filme concluído" e o XP no lugar do botão
 * (docs/features/ql-04-concluir-e-avaliar.feature).
 */
export function useConclusao() {
  return useContext(Conclusao);
}

/**
 * O aviso de XP da página do item (QL-05): "+1.500 XP" e, se o nível mudou, "Você chegou ao
 * nível 2". Mudar o status pela lista usa este aviso, que mostra sempre a última mudança; uma
 * que não mexe no XP (ir de Quero para Lendo) o apaga. Concluir e dar nota mostram o XP perto
 * da própria ação. Fica parado, sem som nem animação: a comemoração completa está em
 * docs/acabamento.md. A região de status existe sempre, para o leitor de tela anunciar cada
 * aviso novo.
 */
export function AvisoDeXpDaPagina({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<AvisoDeXp | null>(null);
  const [conclusao, setConclusao] = useState<ConclusaoDeAgora | null>(null);
  const mostrar = useCallback((xp: MudancaDeXp) => {
    setAviso(avisoDeXp(xp.antes, xp.depois));
    // Uma mudança pela lista (desmarcar, concluir de Quero) é a mais nova: a de antes sai.
    setConclusao(null);
  }, []);
  const mostrarConclusao = useCallback((xp?: MudancaDeXp) => {
    setAviso(null);
    setConclusao({ aviso: xp ? avisoDeXp(xp.antes, xp.depois) : null });
  }, []);
  const valorDaConclusao = useMemo(() => ({ conclusao, mostrarConclusao }), [conclusao, mostrarConclusao]);

  return (
    <MostrarXp value={mostrar}>
      <Conclusao value={valorDaConclusao}>
        {children}
        <div role="status">{aviso && <TextoDoXp aviso={aviso} />}</div>
      </Conclusao>
    </MostrarXp>
  );
}

/** "+1.500 XP" e, se o nível mudou, "Você chegou ao nível 2". */
export function TextoDoXp({ aviso, id }: { aviso: AvisoDeXp; id?: string }) {
  return (
    <p id={id} className="aviso-de-xp" data-sinal={aviso.xp.startsWith("+") ? "ganhou" : "perdeu"}>
      <strong className="aviso-de-xp-numero">{aviso.xp}</strong>
      {/* A vírgula escondida separa as duas partes para o leitor de tela. */}
      {aviso.nivel && (
        <span>
          <span className="sr-only">, </span>
          {aviso.nivel}
        </span>
      )}
    </p>
  );
}
