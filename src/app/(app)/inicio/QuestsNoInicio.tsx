import Link from "next/link";
import type { CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import type { QuestNoInicio } from "@/lib/inicio/quests-e-resumo";

// A cor do placar e da barra, como na tela de Quests: a da mídia, e o creme na quest de qualquer mídia.
const COR_DA_MIDIA = { filme: "var(--color-filme)", serie: "var(--color-serie)", livro: "var(--color-livro)", jogo: "var(--color-jogo)" };

/**
 * As quests e as metas ativas no Início (QL-08), no Início em lista de 14/12/2026: cada uma com o
 * título, o placar, a barra, o prazo e a recompensa. Tocar numa abre a tela de Quests, e o "Ver
 * todas" também. O leitor de tela ouve o mesmo que lá: "Concluir 3 jogos em 30 dias, ativa, 1 de
 * 3, até 8 de janeiro de 2027, recompensa de 3.000 XP".
 */
export function QuestsNoInicio({ quests }: { quests: readonly QuestNoInicio[] }) {
  return (
    <section aria-labelledby="quests-no-inicio" className="secao-do-inicio">
      <div className="cabecalho-do-inicio">
        <h2 id="quests-no-inicio" className="m-0 text-subtitulo font-bold">
          Quests
        </h2>
        {quests.length > 0 && (
          <Link href="/quests" className="link-do-inicio">
            Ver todas
            <Icone nome="avancar" tamanho={14} />
          </Link>
        )}
      </div>
      {quests.length === 0 ? (
        <div className="cartao-do-inicio flex flex-col items-start gap-4">
          <p className="m-0 text-corpo leading-[1.6] text-texto-2">Nenhuma quest ativa</p>
          <Link href="/quests" className="botao botao-secundario no-underline">
            Criar uma quest
          </Link>
        </div>
      ) : (
        <ul className="quests-do-inicio" data-uma={quests.length === 1 || undefined}>
          {quests.map((quest) => (
            <Cartao key={quest.id} quest={quest} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Cartao({ quest }: { quest: QuestNoInicio }) {
  const cor = quest.midia === null ? "var(--color-creme)" : COR_DA_MIDIA[quest.midia];
  return (
    <li className="quest-do-inicio" style={{ "--cor-da-quest": cor } as CSSProperties}>
      {/* O desenho é só visual; o link cobre o cartão e tem o nome com o que se vê. */}
      <Link href="/quests" className="card-do-inicio-link">
        <span className="sr-only">{`${quest.titulo}, ${quest.andamentoFalado}`}</span>
      </Link>
      <span aria-hidden="true" className="quest-do-inicio-topo">
        <span className="font-bold">{quest.titulo}</span>
        <span className="quest-do-inicio-placar">{quest.placar}</span>
      </span>
      <span aria-hidden="true" className="barra-do-inicio">
        <span style={{ width: `${Math.round(quest.fracao * 100)}%` }} />
      </span>
      <span aria-hidden="true" className="quest-do-inicio-prazo">
        <span>{quest.prazo}</span>
        <span className="font-bold text-creme">{quest.recompensa}</span>
        <span className="basis-full">{quest.ate}</span>
      </span>
    </li>
  );
}
