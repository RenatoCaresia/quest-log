import Link from "next/link";
import type { CSSProperties } from "react";
import type { QuestNoInicio } from "@/lib/inicio/quests-e-resumo";

// A cor da barra, como na tela de Quests: a da mídia, e o creme na quest de qualquer mídia.
const COR_DA_MIDIA = { filme: "var(--color-filme)", serie: "var(--color-serie)", livro: "var(--color-livro)", jogo: "var(--color-jogo)" };

/**
 * As quests e as metas ativas no Início (QL-08), cada uma com a barra, o placar, o prazo e a
 * recompensa. Tocar numa abre a tela de Quests. O leitor de tela ouve o mesmo que lá:
 * "Concluir 3 jogos em 30 dias, ativa, 1 de 3, até 8 de janeiro de 2027, recompensa de 3.000 XP".
 */
export function QuestsNoInicio({ quests }: { quests: readonly QuestNoInicio[] }) {
  return (
    <section aria-labelledby="quests-no-inicio" className="flex flex-col gap-4">
      <h2 id="quests-no-inicio" className="m-0 text-subtitulo font-bold">
        Quests
      </h2>
      {quests.length === 0 ? (
        <div className="flex max-w-[560px] flex-col items-start gap-4 rounded-2xl bg-superficie p-6">
          <p className="m-0 text-corpo leading-[1.6] text-texto-2">Nenhuma quest ativa</p>
          <Link href="/quests" className="botao botao-secundario no-underline">
            Criar uma quest
          </Link>
        </div>
      ) : (
        <ul className="quests-no-inicio">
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
    <li className="cartao-da-quest quest-no-inicio" data-estado="ativa" style={{ "--cor-da-quest": cor } as CSSProperties}>
      {/* O desenho é só visual; o link cobre o cartão e tem o nome com o que se vê. */}
      <Link href="/quests" className="card-do-inicio-link">
        <span className="sr-only">{`${quest.titulo}, ${quest.andamentoFalado}`}</span>
      </Link>
      <span aria-hidden="true" className="text-corpo font-bold">
        {quest.titulo}
      </span>
      <span aria-hidden="true" className="flex items-center gap-4">
        <span className="barra-da-quest">
          <span className="block" style={{ width: `${Math.round(quest.fracao * 100)}%` }} />
        </span>
        <span className="placar-da-quest">{quest.placar}</span>
      </span>
      <span aria-hidden="true" className="flex flex-wrap justify-between gap-3 text-item text-texto-2">
        <span>{quest.prazo}</span>
        <span className="recompensa-da-quest">{quest.recompensa}</span>
      </span>
    </li>
  );
}
