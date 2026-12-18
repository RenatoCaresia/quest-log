import { useLayoutEffect, useMemo, useRef, type KeyboardEvent } from "react";
import { Icone } from "@/components/Icone";
import type { Relogio } from "@/domain/backlog/texto-do-status";
import { PRAZO_DA_QUEST, ultimoDiaDeUmaNovaQuest } from "@/domain/quests/side-quests";
import { mesesDoPrazo } from "@/lib/quests/calendario";
import { dataDoDia } from "@/lib/quests/tela";
import { vibrar } from "@/lib/vibrar";
import estilos from "./Calendario.module.css";

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const PASSOS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export type Navegacao = { mes: number; foco: number };

type Props = {
  relogio: Relogio;
  prazo: number | null;
  navegacao: Navegacao | null;
  navegar: (destino: Navegacao) => void;
  escolher: (dias: number) => void;
};

/** Só a escolha muda o prazo. As setas e a troca de mês mudam apenas o dia em foco. */
export function Calendario({ relogio, prazo, navegacao, navegar, escolher }: Props) {
  const meses = useMemo(() => mesesDoPrazo(relogio), [relogio]);
  const grade = useRef<HTMLDivElement>(null);
  const moverFoco = useRef(false);
  const foco = navegacao?.foco ?? prazo ?? PRAZO_DA_QUEST.minimo;
  const indice = navegacao?.mes ?? meses.findIndex((mes) => mes.dias.some((dia) => dia.prazo === foco));
  const mes = meses[indice];
  const datas = useMemo(() => mes.dias.map((dia) => dataDoDia(dia.data, relogio)), [mes, relogio]);
  const hoje = dataDoDia(ultimoDiaDeUmaNovaQuest(relogio, 1), relogio);
  const fim = prazo === null ? null : dataDoDia(ultimoDiaDeUmaNovaQuest(relogio, prazo), relogio);
  const contagem = prazo === null ? "" : prazo === 1 ? "1 dia" : `${prazo} dias`;

  // Depois de atravessar o mês, o botão de destino só existe na grade nova.
  useLayoutEffect(() => {
    if (!moverFoco.current) return;
    moverFoco.current = false;
    grade.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
  }, [indice, foco]);

  function mudarMes(destino: number) {
    const pagina = meses[destino];
    if (!pagina) return;
    const escolhido = pagina.dias.find((dia) => dia.prazo !== null && dia.prazo === prazo);
    const primeiro = pagina.dias.find((dia) => dia.prazo !== null && dia.numero === 1);
    const entrada = destino === 0 ? PRAZO_DA_QUEST.minimo : primeiro?.prazo;
    navegar({ mes: destino, foco: escolhido?.prazo ?? entrada ?? PRAZO_DA_QUEST.minimo });
  }

  function andar(evento: KeyboardEvent<HTMLButtonElement>, dias: number) {
    const passo = PASSOS[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const destino = dias + passo;
    if (destino < PRAZO_DA_QUEST.minimo || destino > PRAZO_DA_QUEST.maximo) return;
    const visivel = mes.dias.some((dia) => dia.prazo === destino);
    moverFoco.current = true;
    navegar({ mes: visivel ? indice : indice + Math.sign(passo), foco: destino });
  }

  return (
    <section aria-label="Calendário do prazo" className={estilos.calendario}>
      <div className={estilos.cabecalho}>
        <button type="button" aria-label="Mês anterior" aria-disabled={indice === 0} onClick={() => mudarMes(indice - 1)}>
          <Icone nome="avancar" tamanho={16} className="rotate-180" />
        </button>
        <h3 aria-live="polite" className="m-0 text-item font-bold first-letter:uppercase">{mes.titulo}</h3>
        <button type="button" aria-label="Próximo mês" aria-disabled={indice === meses.length - 1} onClick={() => mudarMes(indice + 1)}>
          <Icone nome="avancar" tamanho={16} />
        </button>
      </div>
      <div className={estilos.grade} ref={grade} role="group" aria-label="Fim do prazo">
        {SEMANA.map((dia) => <span aria-hidden="true" key={dia} className={estilos.semana}>{dia}</span>)}
        {mes.dias.map(({ data, numero, prazo: dias }, posicao) => {
          const inicio = dias === 1;
          const ultimo = dias !== null && dias === prazo;
          const nome = datas[posicao] + (inicio ? ", hoje, começo do prazo" : "") + (ultimo ? `, fim do prazo, ${contagem}` : "");
          return (
            <button
              key={data}
              type="button"
              className={estilos.dia}
              disabled={dias === null}
              tabIndex={dias === foco ? 0 : -1}
              aria-label={nome}
              aria-current={inicio ? "date" : undefined}
              aria-pressed={ultimo}
              data-intervalo={(dias !== null && prazo !== null && dias <= prazo) || undefined}
              onKeyDown={(evento) => { if (dias !== null) andar(evento, dias); }}
              onClick={() => {
                if (dias === null) return;
                navegar({ mes: indice, foco: dias });
                escolher(dias);
                vibrar(8);
              }}
            >
              <span className={ultimo ? "motion-safe:animate-[capa-pulinho_0.2s_ease-out]" : undefined}>
                {/* O mês é só desenho (data-mes, no CSS): abreviado, não é uma palavra do nome do botão. */}
                {numero === 1 ? <small data-mes={datas[posicao].split(" de ")[1].slice(0, 3)}>1º</small> : numero}
              </span>
            </button>
          );
        })}
      </div>
      <div className={estilos.legenda}>
        <span>Hoje, {hoje}</span>
        <strong aria-live="polite" aria-atomic="true">{fim ? `${contagem}, até ${fim}` : "Escolha o fim do prazo"}</strong>
      </div>
    </section>
  );
}
