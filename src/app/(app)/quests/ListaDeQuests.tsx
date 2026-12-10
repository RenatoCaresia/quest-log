import type { CSSProperties } from "react";
import { cabecalhoDasQuests, ID_DO_TITULO_DAS_QUESTS, type CartaoDaQuest } from "@/lib/quests/tela";
import { Desistir } from "./Desistir";

// A cor da barra: a da mídia na ativa (creme com qualquer mídia), o verde de Quests na
// completada e o cinza na que falhou.
const COR_DA_MIDIA = { filme: "var(--color-filme)", serie: "var(--color-serie)", livro: "var(--color-livro)", jogo: "var(--color-jogo)" };

function corDaQuest({ estado, midia }: CartaoDaQuest): string {
  if (estado === "completada") return "var(--color-livro)";
  if (estado === "falhou") return "var(--color-texto-2)";
  return midia === null ? "var(--color-creme)" : COR_DA_MIDIA[midia];
}

/**
 * As side quests (docs/features/ql-07-quests-e-metas.feature, "A tela de Quests"): as ativas em
 * cima, do prazo mais perto para o mais longe, e embaixo as que terminaram. O leitor de tela ouve
 * o título e, depois, o andamento numa frase só: "ativa, 1 de 3, até 8 de janeiro de 2027,
 * recompensa de 3.000 XP".
 */
export function ListaDeQuests({ ativas, terminadas }: { ativas: CartaoDaQuest[]; terminadas: CartaoDaQuest[] }) {
  const quests = [...ativas, ...terminadas];
  return (
    <section aria-labelledby={ID_DO_TITULO_DAS_QUESTS} className="lista-de-quests">
      <h2 id={ID_DO_TITULO_DAS_QUESTS} tabIndex={-1} className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
        {cabecalhoDasQuests(ativas.length)}
      </h2>
      {quests.length === 0 ? (
        <p className="m-0 text-corpo leading-[1.6] text-texto-2">
          Nenhuma side quest ainda. Crie a primeira: só contam os itens que você concluir depois de criar.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {quests.map((quest) => (
            <Cartao key={quest.id} quest={quest} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Cartao({ quest }: { quest: CartaoDaQuest }) {
  return (
    <li className="cartao-da-quest" data-estado={quest.estado} style={{ "--cor-da-quest": corDaQuest(quest) } as CSSProperties}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="m-0 text-subtitulo font-bold">{quest.titulo}</h3>
        <span aria-hidden="true" className="selo-da-quest">
          {quest.selo}
        </span>
      </div>
      <p className="sr-only">{quest.andamentoFalado}</p>
      <div aria-hidden="true" className="flex items-center gap-4">
        <div className="barra-da-quest">
          <div style={{ width: `${Math.round(quest.fracao * 100)}%` }} />
        </div>
        <span className="placar-da-quest">{quest.placar}</span>
      </div>
      <div aria-hidden="true" className="flex flex-wrap justify-between gap-3 text-item text-texto-2">
        <span>{quest.prazo}</span>
        <span className="recompensa-da-quest">{quest.recompensa}</span>
      </div>
      {quest.estado === "ativa" && <Desistir id={quest.id} titulo={quest.titulo} />}
    </li>
  );
}
