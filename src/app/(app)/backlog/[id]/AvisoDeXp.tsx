"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { PlacaDeConquista } from "@/components/PlacaDeConquista";
import type { Conquista } from "@/domain/conquistas/conquistas";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { ondeVerOQueCompletou } from "@/lib/quests/tela";
import { avisoDeXp, textoDaConquistaDesbloqueada, XP_DE_CADA_CONQUISTA, type AvisoDeXp } from "@/lib/progressao/tela";

const MostrarXp = createContext<(xp: MudancaDeXp) => void>(() => {});

/**
 * A conclusão feita agora na ficha, com o XP que ela deu (null quando o servidor não mediu) e, logo
 * depois, o da primeira nota, que soma na mesma barra.
 */
export type ConclusaoDeAgora = { xp: MudancaDeXp | null; nota: MudancaDeXp | null };

type ValorDaConclusao = {
  conclusao: ConclusaoDeAgora | null;
  mostrarConclusao: (xp?: MudancaDeXp) => void;
  somarANota: (xp: MudancaDeXp) => void;
};

const Conclusao = createContext<ValorDaConclusao>({ conclusao: null, mostrarConclusao: () => {}, somarANota: () => {} });

/** Mostra no aviso da página o XP de antes e de depois de uma mudança no item. */
export function useMostrarXp() {
  return useContext(MostrarXp);
}

/**
 * A conclusão de agora: quem conclui (o botão "Marcar como …" ou a pergunta do fim do
 * progresso) a guarda, e a ficha mostra a comemoração no lugar do botão (Comemoracao.tsx,
 * docs/features/ql-04-concluir-e-avaliar.feature).
 */
export function useConclusao() {
  return useContext(Conclusao);
}

/**
 * O aviso de XP da página do item (QL-05): "+1.500 XP" e, se o nível mudou, "Você chegou ao
 * nível 2". Mudar o status pela lista usa este aviso, que mostra sempre a última mudança; uma
 * que não mexe no XP (ir de Quero para Lendo) o apaga. Fica parado, sem som nem animação. Concluir
 * pela ficha tem a comemoração, e a nota mostra o XP perto das estrelas. A região de status existe
 * sempre, para o leitor de tela anunciar cada aviso novo.
 */
export function AvisoDeXpDaPagina({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<AvisoDeXp | null>(null);
  const [conclusao, setConclusao] = useState<ConclusaoDeAgora | null>(null);
  const mostrar = useCallback((xp: MudancaDeXp) => {
    setAviso(avisoDeXp(xp.antes, xp.depois, xp.conquistas, xp.quests, xp.metas));
    // Uma mudança pela lista (desmarcar, concluir de Quero) é a mais nova: a de antes sai.
    setConclusao(null);
  }, []);
  const mostrarConclusao = useCallback((xp?: MudancaDeXp) => {
    setAviso(null);
    setConclusao({ xp: xp ?? null, nota: null });
  }, []);
  const somarANota = useCallback((xp: MudancaDeXp) => {
    // Só a primeira nota dá XP: trocar não mexe na barra.
    if (xp.depois > xp.antes) setConclusao((agora) => agora && { ...agora, nota: xp });
  }, []);
  const valorDaConclusao = useMemo(() => ({ conclusao, mostrarConclusao, somarANota }), [conclusao, mostrarConclusao, somarANota]);

  return (
    <MostrarXp value={mostrar}>
      <Conclusao value={valorDaConclusao}>
        {children}
        <div role="status">{aviso && <TextoDoXp aviso={aviso} />}</div>
      </Conclusao>
    </MostrarXp>
  );
}

/**
 * "+1.500 XP" e, se o nível mudou, "Você chegou ao nível 2". Embaixo, cada side quest que a ação
 * completou, com a recompensa e o link para Quests (QL-07), e cada conquista que ela desbloqueou,
 * com a placa e os seus +500 XP, e o link para o Perfil (QL-06).
 */
export function TextoDoXp({ aviso }: { aviso: AvisoDeXp }) {
  return (
    <div className="aviso-de-xp" data-sinal={aviso.xp?.startsWith("−") ? "perdeu" : "ganhou"}>
      {(aviso.xp || aviso.nivel) && (
        <p className="aviso-de-xp-linha">
          {aviso.xp && <strong className="aviso-de-xp-numero">{aviso.xp}</strong>}
          {/* A vírgula escondida separa as duas partes para o leitor de tela. */}
          {aviso.nivel && (
            <span>
              {aviso.xp && <span className="sr-only">,</span>} {aviso.nivel}
            </span>
          )}
        </p>
      )}
      {aviso.quests.length > 0 && <QuestsDoAviso quests={aviso.quests} />}
      {aviso.conquistas.length > 0 && <ConquistasDoAviso conquistas={aviso.conquistas} />}
    </div>
  );
}

/** "Quest completada: Concluir 2 filmes em 7 dias · +500 XP", com o alvo, e o "Ver em Quests". */
function QuestsDoAviso({ quests }: { quests: AvisoDeXp["quests"] }) {
  return (
    <>
      <ul className="aviso-de-conquistas">
        {quests.map((quest) => (
          <li key={quest.texto} className="aviso-de-conquista aviso-de-quest">
            <Icone nome="quests" tamanho={28} />
            <span>
              {quest.texto}
              {/* O ponto é só para os olhos; o leitor de tela ouve uma vírgula. */}
              <span aria-hidden="true"> · </span>
              <span className="sr-only">, </span>
              <strong>{quest.xp}</strong>
            </span>
          </li>
        ))}
      </ul>
      <Link href={ondeVerOQueCompletou(quests.map((quest) => quest.texto))} className="aviso-de-conquistas-link">
        Ver em Quests
      </Link>
    </>
  );
}

/** "Conquista desbloqueada: Primeiro Passo · +500 XP", com a placa, e o "Ver no Perfil". */
function ConquistasDoAviso({ conquistas }: { conquistas: Conquista[] }) {
  return (
    <>
      <ul className="aviso-de-conquistas">
        {conquistas.map((conquista) => (
          <li key={conquista} className="aviso-de-conquista">
            <PlacaDeConquista conquista={conquista} desbloqueada pequena />
            <span>
              {textoDaConquistaDesbloqueada(conquista)}
              {/* O ponto é só para os olhos; o leitor de tela ouve uma vírgula. */}
              <span aria-hidden="true"> · </span>
              <span className="sr-only">, </span>
              <strong>{XP_DE_CADA_CONQUISTA}</strong>
            </span>
          </li>
        ))}
      </ul>
      <Link href="/perfil" className="aviso-de-conquistas-link">
        Ver no Perfil
      </Link>
    </>
  );
}
