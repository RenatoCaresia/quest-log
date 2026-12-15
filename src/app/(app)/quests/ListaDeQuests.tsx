import Link from "next/link";
import type { CSSProperties } from "react";
import { cabecalhoDasQuests, escolherParaAQuest, ID_DO_TITULO_DAS_QUESTS, type CartaoDaQuest } from "@/lib/quests/tela";
import { Desistir } from "./Desistir";
import { Historico } from "./Historico";
import { NovaQuest } from "./NovaQuest";

// A cor da barra da ativa: a da mídia, e creme com qualquer mídia.
const COR_DA_MIDIA = { filme: "var(--color-filme)", serie: "var(--color-serie)", livro: "var(--color-livro)", jogo: "var(--color-jogo)" };

function corDaQuest({ midia }: CartaoDaQuest): string {
  return midia === null ? "var(--color-creme)" : COR_DA_MIDIA[midia];
}

type Props = { ativas: CartaoDaQuest[]; terminadas: CartaoDaQuest[]; fuso: string; agora: string };

/**
 * As side quests (docs/features/ql-07-quests-e-metas.feature, "A tela de Quests"): as ativas lado
 * a lado, do prazo mais perto para o mais longe, com a "+ Nova quest" em cima, e embaixo o
 * histórico, recolhido, com as que terminaram. O leitor de tela ouve o título e, depois, o
 * andamento numa frase só: "ativa, 1 de 3, até 8 de janeiro de 2027, recompensa de 3.000 XP".
 */
export function ListaDeQuests({ ativas, terminadas, fuso, agora }: Props) {
  return (
    <section aria-labelledby={ID_DO_TITULO_DAS_QUESTS} className="lista-de-quests">
      <div className="topo-das-quests">
        <h2 id={ID_DO_TITULO_DAS_QUESTS} tabIndex={-1} className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          {cabecalhoDasQuests(ativas.length)}
        </h2>
        <NovaQuest ativas={ativas.length} fuso={fuso} agora={agora} />
      </div>
      {ativas.length === 0 ? (
        <p className="nenhuma-quest">
          {terminadas.length === 0 ? "Nenhuma side quest ainda. Crie a primeira" : "Nenhuma side quest ativa. Crie outra"}: só contam os itens que você
          concluir depois de criar.
        </p>
      ) : (
        <ul className="quests-ativas">
          {ativas.map((quest) => (
            <Ativa key={quest.id} quest={quest} />
          ))}
        </ul>
      )}
      {terminadas.length > 0 && (
        <Historico quantas={terminadas.length}>
          <ul className="quests-encerradas">
            {terminadas.map((quest) => (
              <Encerrada key={quest.id} quest={quest} />
            ))}
          </ul>
        </Historico>
      )}
    </section>
  );
}

/** Uma quest que terminou, sem a barra: o título, o selo, até onde foi e o que deu. */
function Encerrada({ quest }: { quest: CartaoDaQuest }) {
  return (
    <li className="cartao-da-quest" data-estado={quest.estado}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="m-0 text-corpo font-bold">{quest.titulo}</h3>
        <span aria-hidden="true" className="selo-da-quest">
          {quest.selo}
        </span>
      </div>
      <p className="sr-only">{quest.andamentoFalado}</p>
      <div aria-hidden="true" className="flex flex-col gap-1 text-item text-texto-2">
        <span>
          {quest.placar} · {quest.prazo}
        </span>
        <span className="recompensa-da-quest">{quest.recompensa}</span>
      </div>
    </li>
  );
}

/** Uma quest ativa: a barra, o prazo, a recompensa e o próximo passo. */
function Ativa({ quest }: { quest: CartaoDaQuest }) {
  const escolher = escolherParaAQuest(quest.midia);
  return (
    <li className="cartao-da-quest" data-estado={quest.estado} style={{ "--cor-da-quest": corDaQuest(quest) } as CSSProperties}>
      <h3 className="m-0 text-subtitulo font-bold">{quest.titulo}</h3>
      <p className="sr-only">{quest.andamentoFalado}</p>
      <div aria-hidden="true" className="flex items-center gap-4">
        <div className="barra-da-quest">
          <div style={{ width: `${Math.round(quest.fracao * 100)}%` }} />
        </div>
        <span className="placar-da-quest">{quest.placar}</span>
      </div>
      <div aria-hidden="true" className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-item text-texto-2">
        <span>{quest.prazo}</span>
        <span className="recompensa-da-quest">{quest.recompensa}</span>
        <span className="basis-full">{quest.ate}</span>
      </div>
      <div className="acoes-da-quest">
        <Link href={escolher.href} className="botao botao-secundario no-underline">
          {escolher.texto}
        </Link>
        <Desistir id={quest.id} titulo={quest.titulo} />
      </div>
    </li>
  );
}
